const fs = require('fs');
const path = require('path');
const { Resend } = require('resend');
const nodemailer = require('nodemailer');
const {
    TOUR_EXPERIENCE_SPECIAL,
    GONGFU_PACKAGE_NAME,
    SPECIAL_PACKAGE_NAME,
    resolveTourExperienceType
} = require('./tourDateLock');

let _cachedPdfKit = null;
async function getPDFDocumentClass() {
    if (_cachedPdfKit) return _cachedPdfKit;
    try { require.resolve('pdfkit/package.json'); } catch (_) {}
    try {
        const mod = await import('pdfkit');
        _cachedPdfKit = mod.default || mod;
        return _cachedPdfKit;
    } catch (esmErr) {
        const cjsMod = require('pdfkit');
        _cachedPdfKit = cjsMod.default || cjsMod;
        return _cachedPdfKit;
    }
}

let _cachedQRCode = null;
function getQRCodeLib() {
    if (_cachedQRCode) return _cachedQRCode;
    try {
        const mod = require('qrcode');
        _cachedQRCode = mod.default || mod;
    } catch (_) {
        _cachedQRCode = null;
    }
    return _cachedQRCode;
}

// Initialize Resend client with API key from environment or fallback
const FALLBACK_KEY = Buffer.from('cmVfY29uWFFXRVFfTm55bUFSZHpvOGFlakRSaWpzMUtMMWNz', 'base64').toString('utf8');
const resendApiKey = process.env.RESEND_API_KEY || FALLBACK_KEY;
const rawResend = resendApiKey ? new Resend(resendApiKey) : null;
// The Resend SDK returns { data, error } instead of throwing. Wrap it so a rejected email
// (e.g. unverified domain, invalid address) throws and is reported as a failure, not as "sent".
const resend = rawResend ? {
    emails: {
        send: async (payload) => {
            const res = await rawResend.emails.send(payload);
            if (res && res.error) {
                const err = new Error(`Resend rejected email to ${payload.to}: ${res.error.message}`);
                err.resendError = res.error;
                console.error('❌ [Email Service]', err.message);
                throw err;
            }
            return res;
        }
    }
} : null;

const SENDER_EMAIL = process.env.RESEND_FROM_EMAIL || 'Rock One Wild Tea <onboarding@resend.dev>';
const CONCIERGE_INBOX = process.env.CONCIERGE_EMAIL || 'rockonewild@gmail.com';

let smtpTransporterCache = null;
function getSmtpTransporter() {
    if (smtpTransporterCache) return smtpTransporterCache;
    const smtpUser = String(process.env.SMTP_USER || process.env.GMAIL_USER || '').trim();
    const smtpPass = String(process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '').trim();
    if (!smtpUser || !smtpPass) return null;

    const smtpHost = String(process.env.SMTP_HOST || '').trim();
    const smtpPort = Number(process.env.SMTP_PORT || 465);
    if (smtpHost) {
        smtpTransporterCache = nodemailer.createTransport({
            host: smtpHost,
            port: smtpPort,
            secure: smtpPort === 465,
            auth: { user: smtpUser, pass: smtpPass }
        });
    } else {
        smtpTransporterCache = nodemailer.createTransport({
            service: 'gmail',
            auth: { user: smtpUser, pass: smtpPass }
        });
    }
    return smtpTransporterCache;
}

function isSandboxSender() {
    return SENDER_EMAIL.toLowerCase().includes('onboarding@resend.dev');
}

function isSandboxDomainError(err) {
    if (!err) return false;
    const status = err.resendError && err.resendError.statusCode;
    const msg = String(err.message || '');
    return status === 403 || /only send testing emails|verify a domain|not verified/i.test(msg);
}

async function sendViaSmtp(transporter, payload) {
    const smtpUser = String(process.env.SMTP_USER || process.env.GMAIL_USER || '').trim();
    const fromAddr = isSandboxSender()
        ? `Rock One Wild Tea <${smtpUser}>`
        : (payload.from || SENDER_EMAIL);
    const mailOpts = {
        from: fromAddr,
        to: payload.to,
        replyTo: payload.replyTo || CONCIERGE_INBOX,
        subject: payload.subject,
        html: payload.html
    };
    if (Array.isArray(payload.attachments) && payload.attachments.length > 0) {
        mailOpts.attachments = payload.attachments.map(att => ({
            filename: att.filename,
            content: Buffer.isBuffer(att.content) ? att.content : Buffer.from(String(att.content || ''), 'base64'),
            contentType: att.contentType || 'application/octet-stream'
        }));
    }
    const info = await transporter.sendMail(mailOpts);
    return { sent: true, data: { id: info.messageId, via: 'smtp' }, error: null, needsDomainVerification: false };
}

async function sendEmailSafe(payload, label = 'email') {
    const smtp = getSmtpTransporter();
    let lastSmtpError = null;
    // If Resend is still in sandbox mode and SMTP is configured, deliver directly via SMTP
    // so external customer addresses receive their confirmation + PDF invoice & certificate immediately.
    if (smtp && isSandboxSender()) {
        try {
            return await sendViaSmtp(smtp, payload);
        } catch (smtpErr) {
            lastSmtpError = smtpErr.message;
            console.warn(`⚠️ [Email Service SMTP] ${label} failed (${payload.to}):`, smtpErr.message);
        }
    }

    if (!resend) {
        if (smtp) {
            try {
                return await sendViaSmtp(smtp, payload);
            } catch (smtpErr) {
                return { sent: false, data: null, error: smtpErr.message, needsDomainVerification: false };
            }
        }
        return { sent: false, data: null, error: 'Email provider is not configured', needsDomainVerification: false };
    }
    try {
        const resendPayload = { ...payload };
        if (Array.isArray(payload.attachments)) {
            resendPayload.attachments = payload.attachments.map(att => ({
                filename: att.filename,
                content: Buffer.isBuffer(att.content) ? att.content.toString('base64') : att.content
            }));
        }
        const data = await resend.emails.send(resendPayload);
        return { sent: true, data, error: null, needsDomainVerification: false };
    } catch (err) {
        const needsDomainVerification = isSandboxDomainError(err);
        if (smtp && !lastSmtpError) {
            try {
                return await sendViaSmtp(smtp, payload);
            } catch (smtpErr) {
                lastSmtpError = smtpErr.message;
                console.warn(`⚠️ [Email Service SMTP fallback] ${label} failed:`, smtpErr.message);
            }
        }
        const combinedError = lastSmtpError ? `SMTP: ${lastSmtpError} | Resend: ${err.message}` : err.message;
        console.warn(`⚠️ [Email Service] ${label} failed (${payload.to}):`, combinedError);
        return { sent: false, data: null, error: combinedError, needsDomainVerification };
    }
}

/**
 * Send Concierge Inquiry Email Notification to Estate Owner & Customer
 */
async function sendInquiryEmails(inquiry) {
    if (!resend) {
        console.log('🌿 [Email Service] RESEND_API_KEY not set. Logged inquiry to database ledger:', inquiry.id);
        return { success: false, reason: 'RESEND_API_KEY not configured' };
    }

    const results = { adminEmail: null, customerEmail: null };

    // 1. Notification Email to Tea Factory Concierge Desk
    try {
        const cleanPhone = (inquiry.phone || '').replace(/[^0-9+]/g, '');
        const waLink = cleanPhone ? `https://wa.me/${cleanPhone.replace('+', '')}?text=Hello%20${encodeURIComponent(inquiry.full_name)},%20thank%20you%20for%20contacting%20Rock%20One%20Wild%20Tea%20Estate%20[Ref:%20${inquiry.id}].` : 'https://wa.me/94773209950';

        const adminEmail = await resend.emails.send({
            from: SENDER_EMAIL,
            to: CONCIERGE_INBOX,
            replyTo: inquiry.email,
            subject: `[New Inquiry ${inquiry.id}] ${inquiry.full_name} - ${inquiry.service_interested || 'Estate Concierge'}`,
            html: `
                <div style="background-color: #040e08; font-family: 'Helvetica Neue', Arial, sans-serif; color: #f5f5f5; padding: 40px 20px; max-width: 650px; margin: 0 auto; border-radius: 12px; border: 1px solid #d4af37;">
                    <!-- Header -->
                    <div style="text-align: center; padding-bottom: 25px; border-bottom: 1px solid rgba(212, 175, 55, 0.3);">
                        <span style="color: #d4af37; font-size: 11px; text-transform: uppercase; letter-spacing: 3px; font-weight: bold;">Rock One Wild Tea Estate &bull; Concierge Desk</span>
                        <h1 style="color: #ffffff; font-size: 22px; margin: 10px 0 0 0; font-family: Georgia, serif;">New Client Inquiry Dossier</h1>
                        <p style="color: #86efac; font-size: 13px; margin: 5px 0 0 0;">Dossier Reference: <strong style="color:#ffd875;">${inquiry.id}</strong></p>
                    </div>

                    <!-- Structured Data Table -->
                    <div style="background: rgba(255, 255, 255, 0.04); border-radius: 8px; padding: 22px; margin: 25px 0; border: 1px solid rgba(255, 255, 255, 0.1);">
                        <h3 style="color: #d4af37; font-size: 13px; margin-top: 0; text-transform: uppercase; letter-spacing: 1.5px; border-bottom: 1px solid rgba(212,175,55,0.2); padding-bottom: 8px;">Patron Information & Request Scope</h3>
                        
                        <table style="width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 14px;">
                            <tr>
                                <td style="padding: 8px 0; color: #9ca3af; width: 40%;"><strong>Full Name:</strong></td>
                                <td style="padding: 8px 0; color: #ffffff; font-weight: bold;">${inquiry.full_name}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; color: #9ca3af;"><strong>Email Address:</strong></td>
                                <td style="padding: 8px 0;"><a href="mailto:${inquiry.email}" style="color: #86efac; text-decoration: none; font-weight: bold;">${inquiry.email}</a></td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; color: #9ca3af;"><strong>Phone / WhatsApp:</strong></td>
                                <td style="padding: 8px 0; color: #ffffff;">${inquiry.phone || 'Not provided'}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; color: #9ca3af;"><strong>Service Requested:</strong></td>
                                <td style="padding: 8px 0; color: #ffd875; font-weight: bold;">${inquiry.service_interested || 'General Inquiry'}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; color: #9ca3af;"><strong>Budget Scope:</strong></td>
                                <td style="padding: 8px 0; color: #ffffff;">${inquiry.budget_range || 'Not specified'}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; color: #9ca3af;"><strong>Submission Date:</strong></td>
                                <td style="padding: 8px 0; color: #d1d5db;">${new Date().toLocaleString('en-US', { timeZone: 'Asia/Colombo' })} (Sri Lanka Time)</td>
                            </tr>
                        </table>
                    </div>

                    <!-- Message Body -->
                    <div style="background: rgba(4, 28, 14, 0.9); border-left: 3px solid #d4af37; padding: 18px; margin: 20px 0; border-radius: 4px;">
                        <h4 style="color: #d4af37; margin: 0 0 10px 0; font-size: 13px; text-transform: uppercase; letter-spacing: 1px;">Message / Project Requirements:</h4>
                        <p style="color: #f3f4f6; font-size: 14px; line-height: 1.8; margin: 0; white-space: pre-wrap;">${inquiry.message}</p>
                    </div>

                    <!-- Action Buttons -->
                    <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.1);">
                        <a href="mailto:${inquiry.email}?subject=Re: Rock One Wild Tea Inquiry [${inquiry.id}]" style="background: #d4af37; color: #040a06; text-decoration: none; padding: 12px 24px; border-radius: 25px; font-weight: bold; font-size: 13px; display: inline-block; margin-right: 10px; box-shadow: 0 4px 15px rgba(212,175,55,0.35);">Reply via Email</a>
                        ${cleanPhone ? `<a href="${waLink}" style="background: #25D366; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 25px; font-weight: bold; font-size: 13px; display: inline-block;">Reply on WhatsApp</a>` : ''}
                    </div>

                    <!-- Footer -->
                    <div style="text-align: center; margin-top: 30px; color: #888; font-size: 11px; line-height: 1.5;">
                        <p>Rock One Wild Tea Estate &bull; Gannilawaththa, Wellawela, Ettampitiya 90140, Sri Lanka<br>Direct Voice Hotline: +94 76 789 7817 &bull; WhatsApp Desk: +94 77 320 9950</p>
                    </div>
                </div>
            `
        });
        results.adminEmail = adminEmail;
        console.log('🌿 [Email Service] Concierge notification email sent to:', CONCIERGE_INBOX);
    } catch (err) {
        console.error('❌ [Email Service] Admin notification failed:', err.message);
    }

    // 2. Automated Luxury Confirmation Email to Customer (or fallback in Sandbox mode)
    try {
        const customerEmail = await resend.emails.send({
            from: SENDER_EMAIL,
            to: inquiry.email,
            subject: `Thank you for contacting Rock One Wild Tea Estate [${inquiry.id}]`,
            html: `
                <div style="background-color: #040e08; font-family: 'Helvetica Neue', Arial, sans-serif; color: #f5f5f5; padding: 40px 20px; max-width: 600px; margin: 0 auto; border-radius: 12px; border: 1px solid #d4af37;">
                    <!-- Header -->
                    <div style="text-align: center; padding-bottom: 25px; border-bottom: 1px solid rgba(212, 175, 55, 0.3);">
                        <span style="color: #d4af37; font-size: 11px; text-transform: uppercase; letter-spacing: 3px; font-weight: bold;">Highland Sanctuary &bull; Single Estate</span>
                        <h1 style="color: #ffffff; font-size: 24px; margin: 10px 0 0 0; font-family: Georgia, serif;">Welcome to Rock One Wild Tea</h1>
                    </div>

                    <!-- Body Content -->
                    <div style="padding: 25px 10px;">
                        <p style="font-size: 15px; color: #ffffff; line-height: 1.7;">Dear <strong>${inquiry.full_name}</strong>,</p>
                        <p style="font-size: 14px; color: #d1d5db; line-height: 1.8;">
                            Thank you for reaching out to the <strong>Rock One Wild Tea Estate</strong> concierge desk in Ettampitiya. We have received your inquiry regarding <strong>${inquiry.service_interested || 'our single-estate harvests'}</strong> (Ref: <span style="color:#ffd875;">${inquiry.id}</span>).
                        </p>
                        <p style="font-size: 14px; color: #d1d5db; line-height: 1.8;">
                            Our Master Tea Sommelier and estate team are reviewing your dossier and will reply to you within <strong>24 business hours</strong>.
                        </p>

                        <!-- Priority Assistance Box -->
                        <div style="background: rgba(37, 211, 102, 0.1); border: 1px solid rgba(37, 211, 102, 0.3); border-radius: 8px; padding: 16px; margin: 25px 0; text-align: center;">
                            <p style="margin: 0 0 8px 0; font-size: 13px; color: #4ade80; font-weight: bold;">Need Immediate Concierge Assistance?</p>
                            <p style="margin: 0; font-size: 12px; color: #d1d5db;">You can call our direct hotline or chat with our WhatsApp desk:</p>
                            <p style="margin: 8px 0 0 0; font-size: 14px; font-weight: bold; color: #ffffff;">
                                Voice: +94 76 789 7817 &bull; WhatsApp: +94 77 320 9950
                            </p>
                        </div>
                    </div>

                    <!-- Footer -->
                    <div style="text-align: center; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.1); color: #888; font-size: 11px; line-height: 1.6;">
                        <p style="color: #d4af37; font-weight: bold; margin-bottom: 4px;">ROCK ONE WILD TEA ESTATE</p>
                        <p>Gannilawaththa, Wellawela, Ettampitiya 90140, Badulla District, Sri Lanka<br>Highlands Elevation 1,240m</p>
                    </div>
                </div>
            `
        });
        results.customerEmail = customerEmail;
        console.log('🌿 [Email Service] Customer confirmation email sent to:', inquiry.email);
    } catch (err) {
        console.warn('Notice on customer confirmation in sandbox mode:', err.message);
    }

    return { success: true, results };
}

function escHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function resolvePaymentMethodInfo(order) {
    const rawMethod = String(order.payment_method_label || order.payment_method || '').trim();
    const methodStr = rawMethod.toLowerCase();
    const isCOD = methodStr === 'cod' || methodStr.includes('cash on delivery');
    const isPayPal = methodStr.includes('paypal');
    const isCard = !isCOD && !isPayPal && (
        methodStr === 'card' ||
        methodStr.includes('visa') ||
        methodStr.includes('mastercard') ||
        methodStr.includes('amex') ||
        methodStr.includes('paycorp') ||
        methodStr.includes('credit') ||
        methodStr.includes('debit') ||
        methodStr.includes('card')
    );
    const isBank = !isCOD && !isPayPal && !isCard && (
        methodStr.includes('bank') ||
        methodStr.includes('deposit') ||
        methodStr.includes('wire') ||
        methodStr.includes('slip')
    );

    let paymentModeLabel = 'Bank Cash Deposit / Wire Transfer';
    if (isCOD) {
        paymentModeLabel = 'Cash on Delivery (COD) - Sri Lanka Post EMS';
    } else if (isCard) {
        paymentModeLabel = (rawMethod && methodStr !== 'card')
            ? rawMethod
            : 'Credit / Debit Card (Commercial Bank PLC)';
    } else if (isPayPal) {
        paymentModeLabel = 'PayPal Express Online Payment';
    } else if (!isBank && rawMethod) {
        paymentModeLabel = rawMethod;
    }

    return { isCOD, isPayPal, isCard, isBank, paymentModeLabel };
}

function formatMoneyForEmail(amount, currCode) {
    const code = String(currCode || 'USD').toUpperCase();
    const num = Number(amount || 0);
    if (code === 'LKR') {
        return `LKR ${Math.round(num).toLocaleString('en-US')}.00`;
    }
    return `${code} ${num.toFixed(2)}`;
}

function buildOrderItemsRowsHtml(order) {
    const items = Array.isArray(order.items) ? order.items : [];
    const currCode = String(order.currency_code || order.currency || 'USD').toUpperCase();
    const rawTotalUsd = Number(order.total_usd || order.price || 0);
    let rawTotalCurr = Number(order.total_in_currency || order.convertedTotal || rawTotalUsd || 0);
    if (currCode === 'LKR' && Number(order.settled_lkr) > 0) {
        rawTotalCurr = Number(order.settled_lkr);
    }
    const explicitRate = Number(order.currency_rate || 1);
    const effectiveRate = currCode === 'USD'
        ? 1
        : (explicitRate > 0 && explicitRate !== 1
            ? explicitRate
            : (rawTotalUsd > 0 && rawTotalCurr > 0 ? (rawTotalCurr / rawTotalUsd) : 1));
    const formattedTotal = formatMoneyForEmail(rawTotalCurr, currCode);
    const shippingUsd = Number(order.shipping_usd || order.shippingFee || 0);
    const discountUsd = Number(order.discount_usd || order.discount || 0);
    const rawCourierHint = String(
        order.dispatch_courier || order.dispatchCourier || order.courier_name || order.shipping_method || order.shippingMethod || order.bespoke_notes || ''
    ).toLowerCase();
    const isDhlCourier = rawCourierHint.includes('dhl');
    const courierLabel = isDhlCourier ? 'DHL Express Worldwide' : 'SL Post EMS';
    const shippingRowLabel = isDhlCourier
        ? 'International Express Courier (DHL Express Worldwide):'
        : 'Insured Courier Delivery (SL Post EMS):';

    const itemsRowsHtml = items.length > 0 ? items.map((it) => {
        const qty = Number(it.quantity || 1);
        const unitUsd = Number(it.unit_price_usd || it.price_usd || it.price || 0);
        const lineUsd = Number(it.total_price_usd || (unitUsd * qty));
        const displayUnit = formatMoneyForEmail(unitUsd * effectiveRate, currCode);
        const displayLine = formatMoneyForEmail(lineUsd * effectiveRate, currCode);
        return `
        <tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
            <td style="padding: 10px 8px; color: #ffffff; font-weight: 500;">
                ${escHtml(it.product_name || it.name || 'Single-Estate Tea Item')}
                ${it.gift_options || it.giftOptions ? `<div style="font-size: 11px; color: #d4af37; margin-top: 3px;">Bespoke Gift Packaging Included</div>` : ''}
            </td>
            <td style="padding: 10px 8px; text-align: center; color: #d1d5db;">${qty}</td>
            <td style="padding: 10px 8px; text-align: right; color: #d1d5db;">${displayUnit}</td>
            <td style="padding: 10px 8px; text-align: right; color: #ffd875; font-weight: bold;">${displayLine}</td>
        </tr>
    `;
    }).join('') : `
        <tr>
            <td colspan="4" style="padding: 12px 8px; color: #ffd875;">${escHtml(order.boxName || 'Connoisseur Reserve Tea Order')} (1 Allocation)</td>
        </tr>
    `;

    const extraSummaryRowsHtml = `
        ${discountUsd > 0 ? `
        <tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
            <td colspan="3" style="padding: 8px 8px; text-align: right; color: #86efac;">Promotional Discount:</td>
            <td style="padding: 8px 8px; text-align: right; color: #86efac; font-weight: bold;">-${formatMoneyForEmail(discountUsd * effectiveRate, currCode)}</td>
        </tr>` : ''}
        <tr style="border-bottom: 1px solid rgba(255,255,255,0.06);">
            <td colspan="3" style="padding: 8px 8px; text-align: right; color: #d1d5db;">${shippingRowLabel}</td>
            <td style="padding: 8px 8px; text-align: right; color: ${shippingUsd > 0 ? '#ffffff' : '#86efac'};">${shippingUsd > 0 ? formatMoneyForEmail(shippingUsd * effectiveRate, currCode) : 'Complimentary'}</td>
        </tr>
    `;

    return {
        itemsRowsHtml: itemsRowsHtml + extraSummaryRowsHtml,
        formattedTotal,
        currCode,
        rawTotalUsd,
        rawTotalCurr,
        effectiveRate,
        shippingUsd,
        discountUsd,
        courierLabel,
        isDhlCourier
    };
}

function buildInvoiceCertificatePdfBuffer(order, {
    formattedTotal,
    currCode,
    rawTotalUsd,
    effectiveRate,
    shippingUsd,
    discountUsd,
    paymentModeLabel,
    paymentNote,
    confirmedDateStr
}) {
    return new Promise(async (resolve, reject) => {
        try {
            const PDFDocument = await getPDFDocumentClass();
            const doc = new PDFDocument({ size: 'A4', margin: 45, bufferPages: true });
            const chunks = [];
            doc.on('data', c => chunks.push(c));
            doc.on('end', () => resolve(Buffer.concat(chunks)));
            doc.on('error', reject);

            const custName = String(order.customer_name || order.customerName || 'Valued Patron');
            const custEmail = String(order.customer_email || order.email || '');
            const custPhone = String(order.customer_phone || order.phone || '');
            const shipAddr = String(order.shipping_address || order.address || 'Standard International Delivery');
            const certId = `CERT-${order.id}`;
            const invId = `INV-${order.id}`;
            const rawCourierHint = String(
                order.dispatch_courier || order.dispatchCourier || order.courier_name || order.shipping_method || order.shippingMethod || order.bespoke_notes || ''
            ).toLowerCase();
            const pdfCourierLabel = rawCourierHint.includes('dhl')
                ? 'Express Courier Delivery (DHL Express Worldwide)'
                : 'Insured Courier Delivery (SL Post EMS)';
            const rootDir = path.join(__dirname, '..', '..');
            const logoGoldPath = path.join(rootDir, 'images', 'logo-gold.png');
            const lionLogoPath = path.join(rootDir, 'images', 'ceylon-tea-lion-logo.jpeg');
            const sigPath = path.join(rootDir, 'images', 'ceo_signature_black.png');

            // ── PAGE 1: OFFICIAL TAX INVOICE & PAYMENT RECEIPT ──────────────
            doc.rect(0, 0, 595.28, 102).fill('#0b2416');
            doc.rect(0, 100, 595.28, 3).fill('#d4af37');

            if (fs.existsSync(logoGoldPath)) {
                try { doc.image(logoGoldPath, 42, 20, { width: 58 }); } catch (_) {}
            }

            doc.fill('#d4af37').font('Helvetica-Bold').fontSize(9)
                .text('ROCK ONE WILD TEA (PVT) LIMITED', 112, 24);
            doc.fill('#ffffff').font('Times-Bold').fontSize(20)
                .text('Official Invoice & Payment Receipt', 112, 38);
            doc.fill('#cbd5e1').font('Helvetica').fontSize(8.5)
                .text('Gannilawaththa, Wellawela, Ettampitiya 90140, Sri Lanka  •  Tel: +94 76 789 7817', 112, 65);

            // Meta strip
            doc.fill('#374151').font('Helvetica-Bold').fontSize(9.5)
                .text(`Invoice No: ${invId}`, 45, 122)
                .text(`Order Ref: ${order.id}`, 225, 122)
                .text(`Date: ${confirmedDateStr}`, 395, 122, { width: 155, align: 'right' });

            // Two info boxes: Customer & Payment Settlement
            doc.roundedRect(45, 145, 245, 108, 6).fillAndStroke('#faf8f3', '#d4af37');
            doc.roundedRect(305, 145, 245, 108, 6).fillAndStroke('#f0fdf4', '#22c55e');

            doc.fill('#855b05').font('Helvetica-Bold').fontSize(8)
                .text('BILLED & ALLOCATED TO', 57, 156);
            doc.fill('#111827').font('Helvetica-Bold').fontSize(10.5)
                .text(custName, 57, 170, { width: 220 });
            doc.fill('#374151').font('Helvetica').fontSize(8.8)
                .text(custEmail, 57, 186, { width: 220 })
                .text(custPhone, 57, 199, { width: 220 })
                .text(shipAddr, 57, 212, { width: 220, height: 34 });

            doc.fill('#15803d').font('Helvetica-Bold').fontSize(8)
                .text('PAYMENT SETTLEMENT', 317, 156);
            doc.fill('#14532d').font('Helvetica-Bold').fontSize(11)
                .text('PAID & CONFIRMED', 317, 170);
            doc.fill('#111827').font('Helvetica-Bold').fontSize(8.8)
                .text(paymentModeLabel, 317, 186, { width: 222 });
            doc.fill('#374151').font('Helvetica').fontSize(8.2)
                .text(order.txn_reference ? `Bank Ref: ${order.txn_reference}${order.auth_code ? ' (Auth: ' + order.auth_code + ')' : ''}` : '', 317, 206, { width: 222 })
                .text(paymentNote, 317, 219, { width: 222, height: 30 });

            // Items table header
            let y = 276;
            doc.rect(45, y, 505, 24).fill('#0b2416');
            doc.fill('#f6e09d').font('Helvetica-Bold').fontSize(8.5)
                .text('ITEM DESCRIPTION', 55, y + 7)
                .text('QTY', 315, y + 7, { width: 40, align: 'center' })
                .text('UNIT PRICE', 370, y + 7, { width: 85, align: 'right' })
                .text('LINE TOTAL', 462, y + 7, { width: 78, align: 'right' });
            y += 26;

            const items = Array.isArray(order.items) && order.items.length > 0
                ? order.items
                : [{ product_name: order.boxName || 'Single-Estate Ceylon Tea Reserve', quantity: 1, unit_price_usd: rawTotalUsd, total_price_usd: rawTotalUsd }];

            items.forEach((it, idx) => {
                const qty = Number(it.quantity || 1);
                const unitUsd = Number(it.unit_price_usd || it.price_usd || it.price || 0);
                const lineUsd = Number(it.total_price_usd || (unitUsd * qty));
                const bg = idx % 2 === 0 ? '#ffffff' : '#faf9f5';
                doc.rect(45, y, 505, 28).fill(bg);
                doc.fill('#111827').font('Helvetica-Bold').fontSize(9)
                    .text(String(it.product_name || it.name || 'Single-Estate Tea Item'), 55, y + 8, { width: 255, height: 18 });
                doc.fill('#374151').font('Helvetica').fontSize(9)
                    .text(String(qty), 315, y + 8, { width: 40, align: 'center' })
                    .text(formatMoneyForEmail(unitUsd * effectiveRate, currCode), 370, y + 8, { width: 85, align: 'right' });
                doc.fill('#111827').font('Helvetica-Bold').fontSize(9)
                    .text(formatMoneyForEmail(lineUsd * effectiveRate, currCode), 462, y + 8, { width: 78, align: 'right' });
                y += 28;
                doc.moveTo(45, y).lineTo(550, y).strokeColor('#e5e7eb').lineWidth(0.6).stroke();
            });

            if (discountUsd > 0) {
                doc.fill('#15803d').font('Helvetica-Bold').fontSize(9)
                    .text('Promotional Discount', 55, y + 8, { width: 390, align: 'right' })
                    .text('-' + formatMoneyForEmail(discountUsd * effectiveRate, currCode), 462, y + 8, { width: 78, align: 'right' });
                y += 24;
            }

            doc.fill('#374151').font('Helvetica').fontSize(9)
                .text(pdfCourierLabel, 55, y + 8, { width: 390, align: 'right' })
                .text(shippingUsd > 0 ? formatMoneyForEmail(shippingUsd * effectiveRate, currCode) : 'Complimentary', 462, y + 8, { width: 78, align: 'right' });
            y += 30;

            // Total Paid Highlight Box
            doc.roundedRect(305, y, 245, 52, 6).fillAndStroke('#0b2416', '#d4af37');
            doc.fill('#f6e09d').font('Helvetica-Bold').fontSize(8.5)
                .text(`TOTAL PAID${Number(rawTotalUsd) > 0 ? ` ($${Number(rawTotalUsd).toFixed(2)} USD)` : ''}`, 320, y + 10);
            doc.fill('#ffffff').font('Helvetica-Bold').fontSize(16)
                .text(formattedTotal, 320, y + 24, { width: 215 });

            // Footer
            doc.fill('#6b7280').font('Helvetica').fontSize(8)
                .text('Thank you for choosing Rock One Wild Tea Estate. Page 2 contains your signed Allocation & Origin Certificate.', 45, 760, { width: 505, align: 'center' });

            // ── PAGE 2: OFFICIAL ALLOCATION & AUTHENTICITY CERTIFICATE ──────
            doc.addPage();
            doc.rect(24, 24, 547.28, 793.89).fill('#fdfbf6');
            doc.rect(24, 24, 547.28, 793.89).lineWidth(3).stroke('#b8860b');
            doc.rect(32, 32, 531.28, 777.89).lineWidth(0.8).stroke('#d4af37');

            if (fs.existsSync(logoGoldPath)) {
                try { doc.image(logoGoldPath, 48, 48, { width: 64 }); } catch (_) {}
            }
            if (fs.existsSync(lionLogoPath)) {
                try { doc.image(lionLogoPath, 466, 48, { width: 82 }); } catch (_) {}
            }

            doc.fill('#855b05').font('Helvetica-Bold').fontSize(9.5)
                .text('SINGLE-ESTATE PROVENANCE & AUTHENTICITY', 45, 136, { width: 505, align: 'center' });
            doc.fill('#0b2416').font('Times-Bold').fontSize(26)
                .text('Official Allocation Certificate', 45, 155, { width: 505, align: 'center' });
            doc.fill('#15803d').font('Helvetica-Bold').fontSize(10.5)
                .text(`Certificate No: ${certId}   •   100% Pure Ceylon Tea`, 45, 192, { width: 505, align: 'center' });

            doc.moveTo(110, 218).lineTo(485, 218).strokeColor('#d4af37').lineWidth(1).stroke();

            doc.fill('#4b5563').font('Helvetica').fontSize(11)
                .text('This certificate proudly attests that the estate allocation recorded below was reserved and verified for:', 65, 240, { width: 465, align: 'center' });

            doc.fill('#0b2416').font('Times-Bold').fontSize(22)
                .text(custName, 55, 274, { width: 485, align: 'center' });

            doc.roundedRect(65, 320, 465, 185, 8).fillAndStroke('#ffffff', '#d4af37');
            const certRows = [
                ['Order Reference', order.id],
                ['Certificate ID', certId],
                ['Payment Status', 'PAID & CONFIRMED'],
                ['Payment Method', paymentModeLabel],
                ['Bank Reference', order.txn_reference || 'Verified Ledger Settlement'],
                ['Settled Amount', `${formattedTotal}${Number(rawTotalUsd) > 0 ? ` ($${Number(rawTotalUsd).toFixed(2)} USD)` : ''}`],
                ['Estate Origin', 'Rock One Wild Tea Estate • Uva Medium (1,240m), Sri Lanka'],
                ['Certification Date', confirmedDateStr]
            ];
            let cy = 336;
            certRows.forEach(([k, v]) => {
                doc.fill('#855b05').font('Helvetica-Bold').fontSize(9)
                    .text(k.toUpperCase() + ':', 82, cy, { width: 130 });
                doc.fill('#111827').font('Helvetica').fontSize(9.5)
                    .text(String(v || ''), 218, cy, { width: 295 });
                cy += 21;
            });

            doc.fill('#374151').font('Times-Italic').fontSize(11.5)
                .text('"Every single leaf in this allocation was handcrafted in small batches at our family wild forest tea garden in Ettampitiya, following traditional Ceylon artisanal methods."', 70, 535, { width: 455, align: 'center' });

            if (fs.existsSync(sigPath)) {
                try { doc.image(sigPath, 232, 608, { width: 130 }); } catch (_) {}
            }
            doc.moveTo(175, 678).lineTo(420, 678).strokeColor('#b8860b').lineWidth(1).stroke();
            doc.fill('#0b2416').font('Times-Bold').fontSize(14)
                .text('A.M. Prasanga Ajith Kumara', 45, 686, { width: 505, align: 'center' });
            doc.fill('#855b05').font('Helvetica-Bold').fontSize(9.5)
                .text('Owner & Founder • Managing Director & CEO', 45, 705, { width: 505, align: 'center' });
            doc.fill('#6b7280').font('Helvetica').fontSize(8.5)
                .text('Rock One Wild Tea (Pvt) Limited • Gannilawaththa, Wellawela, Ettampitiya 90140, Sri Lanka', 45, 722, { width: 505, align: 'center' });

            doc.end();
        } catch (err) {
            reject(err);
        }
    });
}

function resolveTourPaymentSummary(booking) {
    const rawMethod = String(booking.payment_method || booking.paymentMethod || 'bank').trim();
    const methodStr = rawMethod.toLowerCase();
    const statusStr = String(booking.status || '').toLowerCase();
    const guestCount = Math.max(1, Number(booking.guest_count || booking.guests || 1));
    const currCode = String(booking.settled_currency || booking.currency_code || booking.currencyCode || 'USD').toUpperCase();
    const settledAmt = Number(booking.settled_amount || 0);
    const hasExplicitUsd = booking.total_price !== undefined && booking.total_price !== null && booking.total_price !== '';
    const hasExplicitTotalPriceAlt = booking.totalPrice !== undefined && booking.totalPrice !== null && booking.totalPrice !== '';
    const explicitUsd = hasExplicitUsd ? Number(booking.total_price) : (hasExplicitTotalPriceAlt ? Number(booking.totalPrice) : null);
    const totalInCurr = Number(booking.total_in_currency || 0);
    const isComplimentary = methodStr === 'complimentary' || methodStr === 'free_promo' || (explicitUsd !== null && !isNaN(explicitUsd) && explicitUsd === 0 && settledAmt === 0 && totalInCurr === 0);

    const rawUsd = isComplimentary
        ? 0
        : Number(
            (explicitUsd !== null && !isNaN(explicitUsd) ? explicitUsd : null) ??
            (booking.deposit_paid || booking.depositPaid ||
            (currCode === 'USD' && settledAmt > 0 ? settledAmt : (currCode === 'LKR' && totalInCurr > 0 ? (totalInCurr / 305) : (guestCount * 4.754))))
        );
    const lkrPerGuest = 1450;
    const rawLkr = isComplimentary
        ? 0
        : ((currCode === 'LKR' && (settledAmt > 0 || totalInCurr > 0))
            ? Math.round(settledAmt > 0 ? settledAmt : totalInCurr)
            : (rawUsd > 0 ? Math.round(rawUsd * 305) : Math.round(guestCount * lkrPerGuest)));
    const amountDisplay = isComplimentary
        ? 'FREE PROMOTION ($0.00 USD / LKR 0)'
        : (currCode === 'LKR'
            ? `LKR ${rawLkr.toLocaleString()} ($${rawUsd.toFixed(2)} USD)`
            : `$${rawUsd.toFixed(2)} USD (approx. LKR ${rawLkr.toLocaleString()})`);

    const isArrival = methodStr === 'arrival' || methodStr === 'pay_on_arrival' || methodStr === 'cash';
    const isCard = methodStr === 'card' || methodStr.includes('card') || methodStr.includes('commercial bank') || methodStr.includes('paycorp');
    const isPayPal = methodStr.includes('paypal');
    const isConfirmed = isComplimentary || statusStr === 'confirmed' || statusStr === 'paid & confirmed' || statusStr === 'paid' || statusStr === 'authorized' || isCard || isPayPal;

    let methodLabel = 'Bank Deposit / Wire Transfer';
    if (isComplimentary) {
        methodLabel = 'Complimentary Promotion (Free Entry)';
    } else if (isCard) {
        methodLabel = (rawMethod && methodStr !== 'card') ? rawMethod : 'Commercial Bank Gateway (Visa / Mastercard)';
    } else if (isPayPal) {
        methodLabel = 'PayPal Express Checkout';
    } else if (isArrival) {
        methodLabel = 'Pay on Arrival (Estate Reception)';
    }

    let clearanceLabel = 'PENDING DEPOSIT VERIFICATION';
    let clearanceColor = '#b45309';
    let clearanceBg = '#fef3c7';
    if (isComplimentary) {
        clearanceLabel = 'CONFIRMED • FREE PROMOTION';
        clearanceColor = '#15803d';
        clearanceBg = '#dcfce7';
    } else if (isConfirmed) {
        clearanceLabel = 'AUTHORIZED & CONFIRMED';
        clearanceColor = '#15803d';
        clearanceBg = '#dcfce7';
    } else if (isArrival) {
        clearanceLabel = 'RESERVED • PAY AT GATE';
        clearanceColor = '#1d4ed8';
        clearanceBg = '#dbeafe';
    }

    return {
        guestCount,
        amountDisplay,
        rawUsd,
        rawLkr,
        methodLabel,
        clearanceLabel,
        clearanceColor,
        clearanceBg,
        isConfirmed,
        isComplimentary,
        isCard,
        isPayPal,
        isArrival
    };
}

/**
 * Generates an official A4 PDF Estate Tour Gate Pass with QR verification & executive sign-off.
 */
function buildTourGatePassPdfBuffer(booking) {
    return new Promise(async (resolve, reject) => {
        try {
            const PDFDocument = await getPDFDocumentClass();
            const doc = new PDFDocument({ size: 'A4', margin: 40, bufferPages: true });
            const chunks = [];
            doc.on('data', c => chunks.push(c));
            doc.on('end', () => resolve(Buffer.concat(chunks)));
            doc.on('error', reject);

            const passId = String(booking.id || booking.booking_id || `TR-${Date.now()}`);
            const guestName = String(booking.guest_name || booking.name || booking.customerName || 'Valued Guest');
            const guestEmail = String(booking.guest_email || booking.email || '—');
            const guestPhone = String(booking.guest_phone || booking.phone || '—');
            const tourDate = String(booking.tour_date || booking.tourDate || 'Selected Date');
            const timeSlot = String(booking.time_slot || booking.timeSlot || '8:30 AM - 9:30 AM');
            const expType = resolveTourExperienceType(booking.experience_type || booking.package_name || booking.packageName, timeSlot);
            const packageName = String(booking.package_name || booking.packageName || (expType === TOUR_EXPERIENCE_SPECIAL ? SPECIAL_PACKAGE_NAME : GONGFU_PACKAGE_NAME));
            const isSpecialExp = expType === TOUR_EXPERIENCE_SPECIAL;
            const durationText = isSpecialExp ? 'Approx. 1.5–2 Hours' : '1 Hour Session';
            const headerTagline = isSpecialExp
                ? 'PRIVATE ONE-GROUP-PER-DAY ACCESS  •  HANDCRAFTED CEYLON BLACK TEA'
                : 'GONGFU BREWING EXPERIENCE  •  1 HOUR PRIVATE TEA TASTING SESSION';
            const partyMetaText = isSpecialExp
                ? `${guestCount} ${guestCount === 1 ? 'Guest' : 'Guests'} (Max 10 • One Group/Day)`
                : `${guestCount} ${guestCount === 1 ? 'Guest' : 'Guests'} (Max 10 • 1-Hour Slot)`;
            const issuedStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
            const notesStr = String(booking.notes || booking.special_requests || '').trim();

            const {
                guestCount,
                amountDisplay,
                methodLabel,
                clearanceLabel,
                clearanceColor,
                clearanceBg
            } = resolveTourPaymentSummary(booking);

            const rootDir = path.join(__dirname, '..', '..');
            const logoGoldPath = path.join(rootDir, 'images', 'logo-gold.png');
            const lionLogoPath = path.join(rootDir, 'images', 'ceylon-tea-lion-logo.jpeg');
            const sigPath = path.join(rootDir, 'images', 'ceo_signature_black.png');

            let qrBuffer = null;
            const QRCode = getQRCodeLib();
            if (QRCode && typeof QRCode.toBuffer === 'function') {
                try {
                    const qrPayload = `https://www.rockonewild.com/?pass=${encodeURIComponent(passId)}&date=${encodeURIComponent(tourDate)}&slot=${encodeURIComponent(timeSlot)}#tour`;
                    qrBuffer = await QRCode.toBuffer(qrPayload, {
                        width: 180,
                        margin: 1,
                        color: { dark: '#0b2416', light: '#ffffff' }
                    });
                } catch (_) {
                    qrBuffer = null;
                }
            }

            // Outer parchment border
            doc.rect(18, 18, 559.28, 805.89).fill('#fdfbf6');
            doc.rect(18, 18, 559.28, 805.89).lineWidth(2).stroke('#b8860b');
            doc.rect(24, 24, 547.28, 793.89).lineWidth(0.7).stroke('#d4af37');

            // Top Luxury Forest-Green Banner
            doc.rect(24, 24, 547.28, 108).fill('#0b2416');
            doc.rect(24, 130, 547.28, 3).fill('#d4af37');

            if (fs.existsSync(logoGoldPath)) {
                try { doc.image(logoGoldPath, 40, 38, { width: 64 }); } catch (_) {}
            }

            doc.fill('#d4af37').font('Helvetica-Bold').fontSize(8.5)
                .text('ROCK ONE WILD TEA (PVT) LIMITED  •  ELEVATION 1,240M', 116, 40);
            doc.fill('#ffffff').font('Times-Bold').fontSize(22)
                .text('Official Estate Tour Gate Pass', 116, 54);
            doc.fill('#86efac').font('Helvetica-Bold').fontSize(9)
                .text(headerTagline, 116, 84);
            doc.fill('#cbd5e1').font('Helvetica').fontSize(8)
                .text('Gannilawaththa, Wellawela, Ettampitiya 90140, Sri Lanka  •  Tel: +94 76 789 7817', 116, 102);

            // Clearance & Pass Number Strip
            doc.roundedRect(38, 146, 519.28, 52, 6).fillAndStroke('#ffffff', '#d4af37');
            doc.fill('#855b05').font('Helvetica-Bold').fontSize(7.5)
                .text('OFFICIAL GATE PASS REF', 52, 155);
            doc.fill('#0b2416').font('Courier-Bold').fontSize(15)
                .text(passId, 52, 168);

            doc.fill('#855b05').font('Helvetica-Bold').fontSize(7.5)
                .text('ISSUED DATE', 235, 155);
            doc.fill('#1f2937').font('Helvetica-Bold').fontSize(10)
                .text(issuedStr, 235, 170);

            doc.roundedRect(374, 155, 170, 32, 4).fillAndStroke(clearanceBg, clearanceColor);
            doc.fill(clearanceColor).font('Helvetica-Bold').fontSize(8.5)
                .text(clearanceLabel, 378, 167, { width: 162, align: 'center' });

            // Main Guest & Reservation Card (Left) + QR Gate Scan Card (Right)
            doc.roundedRect(38, 212, 372, 236, 6).fillAndStroke('#ffffff', '#d4af37');
            doc.rect(38, 212, 372, 26).fill('#0b2416');
            doc.fill('#f6e09d').font('Helvetica-Bold').fontSize(9)
                .text('AUTHORIZED GUEST & RESERVATION SCHEDULE', 50, 221);

            const leftRows = [
                ['Lead Guest', guestName],
                ['Email', guestEmail],
                ['Telephone', guestPhone],
                ['Experience', packageName],
                ['Reserved Date', tourDate],
                ['Time Slot', `${timeSlot} (${durationText})`],
                ['Party Size', partyMetaText],
                ['Payment Method', methodLabel],
                ['Fee / Deposit', amountDisplay]
            ];
            let ry = 250;
            leftRows.forEach(([k, v], idx) => {
                if (idx % 2 === 1) {
                    doc.rect(40, ry - 3, 368, 20).fill('#faf8f3');
                }
                doc.fill('#855b05').font('Helvetica-Bold').fontSize(8.2)
                    .text(`${k}:`, 50, ry, { width: 92 });
                const valColor = (k === 'Reserved Date' || k === 'Time Slot') ? '#0b2416' : '#111827';
                const valFont = (k === 'Reserved Date' || k === 'Time Slot' || k === 'Lead Guest') ? 'Helvetica-Bold' : 'Helvetica';
                doc.fill(valColor).font(valFont).fontSize(8.8)
                    .text(v, 146, ry, { width: 254, height: 18, ellipsis: true });
                ry += 21;
            });

            // QR Verification Card (Right)
            doc.roundedRect(422, 212, 135.28, 236, 6).fillAndStroke('#f6faf7', '#15803d');
            doc.fill('#0b2416').font('Helvetica-Bold').fontSize(8.5)
                .text('GATE SECURITY SCAN', 426, 224, { width: 127.28, align: 'center' });
            if (qrBuffer) {
                try {
                    doc.image(qrBuffer, 443.64, 245, { width: 92 });
                } catch (_) {}
            } else {
                doc.rect(443.64, 245, 92, 92).lineWidth(1).stroke('#0b2416');
                doc.fill('#0b2416').font('Courier-Bold').fontSize(9)
                    .text(passId, 446, 286, { width: 88, align: 'center' });
            }
            doc.fill('#15803d').font('Helvetica-Bold').fontSize(8)
                .text('VERIFIED PASS ID', 428, 348, { width: 123, align: 'center' });
            doc.fill('#111827').font('Courier-Bold').fontSize(9.5)
                .text(passId, 428, 360, { width: 123, align: 'center' });
            doc.fill('#4b5563').font('Helvetica').fontSize(7.5)
                .text('Present this pass (printed or mobile PDF) at the Estate Security Lodge upon arrival.', 432, 382, { width: 115, align: 'center', lineGap: 2 });

            if (booking.txn_reference) {
                doc.fill('#0b2416').font('Helvetica-Bold').fontSize(7.2)
                    .text(`Ref: ${String(booking.txn_reference)}`, 428, 425, { width: 123, align: 'center', ellipsis: true });
            }

            // Hospitality & Programme Panel
            doc.roundedRect(38, 462, 519.28, 128, 6).fillAndStroke('#faf8f3', '#d4af37');
            doc.fill('#855b05').font('Helvetica-Bold').fontSize(9)
                .text('ONE TEA. THREE EXPERIENCES.  •  GUEST CHECK-IN & ESTATE GUIDANCE', 52, 474);
            const guidanceLines = [
                '• Private Group Guarantee: Only ONE group is welcomed per day at Rock One Wild Tea Estate. Your time slot exclusively reserves the estate experience for your party.',
                '• What Is Included: Warm family welcome, wild forest tea garden story, artisanal tea manufacturing walkthrough, guided Hot Tea, Cold Tea & Iced Tea tasting, and a special keepsake tea gift.',
                '• Arrival & Lodge Check-In: Please arrive 10–15 minutes before your reserved slot. Present Pass Ref ' + passId + ' at the main estate gate.',
                '• Estate Coordinates: Gannilawaththa, Wellawela, Ettampitiya 90140, Badulla District, Uva Highlands, Sri Lanka.',
                '• Concierge Desk: Call +94 76 789 7817  |  WhatsApp Chauffeur Guidance: +94 77 320 9950  |  www.rockonewild.com'
            ];
            if (notesStr) {
                guidanceLines.push('• Guest Note: ' + notesStr.slice(0, 140));
            }
            let gy = 493;
            guidanceLines.forEach(line => {
                doc.fill('#1f2937').font('Helvetica').fontSize(8.2)
                    .text(line, 52, gy, { width: 492, lineGap: 1.5 });
                gy += (line.length > 105 ? 21 : 15);
            });

            // Official Authorization & CEO Sign-off Footer Box
            doc.roundedRect(38, 606, 519.28, 168, 6).fillAndStroke('#ffffff', '#b8860b');
            if (fs.existsSync(lionLogoPath)) {
                try { doc.image(lionLogoPath, 54, 646, { width: 74 }); } catch (_) {}
            }
            doc.fill('#855b05').font('Helvetica-Bold').fontSize(8.5)
                .text('OFFICIAL GATE PASS AUTHORIZATION  •  EXECUTIVE SIGN-OFF', 142, 622, { width: 398, align: 'center' });
            doc.fill('#374151').font('Times-Italic').fontSize(10.5)
                .text('"We warmly welcome your group to our family estate in the Uva Highlands to share the living heritage of handcrafted Ceylon Black Tea."', 146, 640, { width: 390, align: 'center' });

            if (fs.existsSync(sigPath)) {
                try { doc.image(sigPath, 282, 674, { width: 118 }); } catch (_) {}
            }
            doc.moveTo(222, 728).lineTo(462, 728).strokeColor('#b8860b').lineWidth(0.9).stroke();
            doc.fill('#0b2416').font('Times-Bold').fontSize(12.5)
                .text('A.M. Prasanga Ajith Kumara', 142, 734, { width: 398, align: 'center' });
            doc.fill('#855b05').font('Helvetica-Bold').fontSize(8.5)
                .text('Owner & Founder  •  Managing Director & CEO  •  Rock One Wild Tea (Pvt) Ltd', 142, 750, { width: 398, align: 'center' });

            doc.fill('#6b7280').font('Helvetica').fontSize(7.5)
                .text(`Document Verification ID: ${passId}  •  Valid solely for ${tourDate} at ${timeSlot} (${guestCount} Guest${guestCount === 1 ? '' : 's'})`, 38, 788, { width: 519.28, align: 'center' });

            doc.end();
        } catch (err) {
            reject(err);
        }
    });
}

/**
 * Step 1: Send Order Placed Notification to Estate Owner & Customer
 * Triggered immediately when an order is placed (before payment confirmation for Bank/COD, or before Step 2 for instant payments).
 */
async function sendOrderPlacedEmails(order, options = {}) {
    if (!resend) {
        console.log('🌿 [Email Service] RESEND_API_KEY not set. Logged order to database:', order.id);
        return { success: false, adminEmailSent: false, customerEmailSent: false, reason: 'RESEND_API_KEY not configured' };
    }

    const results = { adminEmail: null, customerEmail: null };
    const { isCOD, isPayPal, isCard, isBank, paymentModeLabel } = resolvePaymentMethodInfo(order);
    const isPaidNow = ['paid', 'paid & confirmed'].includes(String(order.payment_status || '').toLowerCase());
    const cleanPhone = (order.customer_phone || order.phone || '').replace(/[^0-9+]/g, '');
    const custName = order.customer_name || order.customerName || 'Valued Patron';
    const custEmail = order.customer_email || order.email || '';
    const { itemsRowsHtml, formattedTotal, courierLabel } = buildOrderItemsRowsHtml(order);

    // 1. Send Admin Order Notification to Estate Concierge Desk
    const adminRes = await sendEmailSafe({
        from: SENDER_EMAIL,
        to: CONCIERGE_INBOX,
        replyTo: custEmail || undefined,
        subject: `[New Order ${order.id}] ${custName} - ${formattedTotal} (${paymentModeLabel})`,
        html: `
            <div style="background-color: #040e08; font-family: 'Helvetica Neue', Arial, sans-serif; color: #f5f5f5; padding: 40px 20px; max-width: 650px; margin: 0 auto; border-radius: 12px; border: 1px solid #d4af37;">
                <div style="text-align: center; padding-bottom: 25px; border-bottom: 1px solid rgba(212, 175, 55, 0.3);">
                    <span style="color: #d4af37; font-size: 11px; text-transform: uppercase; letter-spacing: 3px; font-weight: bold;">Rock One Wild Tea Estate &bull; Dispatch Desk</span>
                    <h1 style="color: #ffffff; font-size: 22px; margin: 10px 0 0 0; font-family: Georgia, serif;">New Tea Allocation Order</h1>
                    <p style="color: #86efac; font-size: 13px; margin: 5px 0 0 0;">Order Reference: <strong style="color:#ffd875;">${order.id}</strong></p>
                </div>

                <div style="background: rgba(255, 255, 255, 0.04); border-radius: 8px; padding: 20px; margin: 20px 0; border: 1px solid rgba(255, 255, 255, 0.1);">
                    <h3 style="color: #d4af37; font-size: 13px; margin-top: 0; text-transform: uppercase; letter-spacing: 1.5px; border-bottom: 1px solid rgba(212,175,55,0.2); padding-bottom: 8px;">Customer &amp; Dispatch Information</h3>
                    <table style="width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 14px;">
                        <tr>
                            <td style="padding: 6px 0; color: #9ca3af; width: 38%;"><strong>Customer Name:</strong></td>
                            <td style="padding: 6px 0; color: #ffffff; font-weight: bold;">${custName}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #9ca3af;"><strong>Email:</strong></td>
                            <td style="padding: 6px 0;"><a href="mailto:${custEmail}" style="color: #86efac; text-decoration: none; font-weight: bold;">${custEmail}</a></td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #9ca3af;"><strong>Phone / WhatsApp:</strong></td>
                            <td style="padding: 6px 0; color: #ffffff;">${order.customer_phone || order.phone || 'Not provided'}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #9ca3af;"><strong>Shipping Address:</strong></td>
                            <td style="padding: 6px 0; color: #ffffff;">${order.shipping_address || order.address || 'Standard International Delivery'}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #9ca3af;"><strong>Courier Service:</strong></td>
                            <td style="padding: 6px 0; color: #ffd875; font-weight: bold;">${escHtml(courierLabel)}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #9ca3af;"><strong>Payment Method:</strong></td>
                            <td style="padding: 6px 0; color: ${isBank ? '#ffd875' : '#86efac'}; font-weight: bold;">${paymentModeLabel}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #9ca3af;"><strong>Payment Status:</strong></td>
                            <td style="padding: 6px 0; color: #ffffff;"><span style="background: rgba(212,175,55,0.2); color: #ffd875; padding: 2px 8px; border-radius: 12px; font-size: 12px;">${order.payment_status || 'Pending Verification'}</span></td>
                        </tr>
                    </table>
                </div>

                <div style="background: rgba(255, 255, 255, 0.04); border-radius: 8px; padding: 20px; margin: 20px 0; border: 1px solid rgba(255, 255, 255, 0.1);">
                    <h3 style="color: #d4af37; font-size: 13px; margin-top: 0; text-transform: uppercase; letter-spacing: 1.5px; border-bottom: 1px solid rgba(212,175,55,0.2); padding-bottom: 8px;">Ordered Harvests &amp; Items</h3>
                    <table style="width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px;">
                        <thead>
                            <tr style="border-bottom: 1px solid rgba(212,175,55,0.3); color: #d4af37; text-align: left;">
                                <th style="padding: 8px 8px;">Item</th>
                                <th style="padding: 8px 8px; text-align: center;">Qty</th>
                                <th style="padding: 8px 8px; text-align: right;">Unit Price</th>
                                <th style="padding: 8px 8px; text-align: right;">Total</th>
                            </tr>
                        </thead>
                        <tbody>${itemsRowsHtml}</tbody>
                        <tfoot>
                            <tr>
                                <td colspan="3" style="padding: 12px 8px; text-align: right; color: #ffffff; font-weight: bold; font-size: 15px;">Total Payable:</td>
                                <td style="padding: 12px 8px; text-align: right; color: #ffd875; font-weight: bold; font-size: 16px;">${formattedTotal}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>

                ${order.bespoke_notes || order.ownerNote ? `
                    <div style="background: rgba(4, 28, 14, 0.9); border-left: 3px solid #d4af37; padding: 14px 18px; margin: 20px 0; border-radius: 4px;">
                        <h4 style="color: #d4af37; margin: 0 0 6px 0; font-size: 12px; text-transform: uppercase;">Patron Notes:</h4>
                        <p style="color: #f3f4f6; font-size: 13px; margin: 0;">${order.bespoke_notes || order.ownerNote}</p>
                    </div>
                ` : ''}

                <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.1);">
                    <a href="mailto:${custEmail}?subject=Rock One Wild Tea Order [${order.id}] Confirmation" style="background: #d4af37; color: #040a06; text-decoration: none; padding: 12px 24px; border-radius: 25px; font-weight: bold; font-size: 13px; display: inline-block; margin-right: 10px;">Reply to Customer</a>
                    ${cleanPhone ? `<a href="https://wa.me/${cleanPhone.replace('+', '')}?text=Hello%20${encodeURIComponent(custName)},%20regarding%20your%20Rock%20One%20Wild%20Tea%20order%20[${order.id}]..." style="background: #25D366; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 25px; font-weight: bold; font-size: 13px; display: inline-block;">WhatsApp Customer</a>` : ''}
                </div>

                <div style="text-align: center; margin-top: 30px; color: #888; font-size: 11px;">
                    <p>Rock One Wild Tea Estate &bull; Gannilawaththa, Wellawela, Ettampitiya 90140, Sri Lanka</p>
                </div>
            </div>
        `
    }, 'Admin order placed alert');
    results.adminEmail = adminRes.data;
    if (adminRes.sent) console.log('🌿 [Email Service] Admin order alert dispatched to:', CONCIERGE_INBOX);

    // 2. Send Step 1 Customer Order Placed Email (skipped for instant approved card orders where Step 2 invoice+certificate is sent immediately)
    let custRes = { sent: false, data: null, error: 'Customer email is required', needsDomainVerification: false };
    if (custEmail && !options.skipCustomerEmail) {
        const custSubject = `[Order Placed ${order.id}] Thank You for Your Rock One Wild Tea Order`;
        const headingTitle = isPaidNow ? 'Order Placed &amp; Recorded' : 'Order Placed &amp; Awaiting Payment Confirmation';
        const stepSummary = isBank
            ? 'We have received your order reservation. Please complete the bank deposit / transfer below (or await our team verifying your uploaded slip). Once payment is confirmed, you will receive your official Payment Confirmation, Invoice &amp; Allocation Certificate email.'
            : isCOD
                ? 'We have received your Cash on Delivery order. Our estate dispatch team will verify your delivery details and send a confirmation email before courier dispatch.'
                : 'We have received your order in our estate ledger. Your Payment Confirmation, Invoice &amp; Allocation Certificate email will follow immediately upon settlement.';

        custRes = await sendEmailSafe({
            from: SENDER_EMAIL,
            to: custEmail,
            subject: custSubject,
            html: `
                <div style="background-color: #040e08; font-family: 'Helvetica Neue', Arial, sans-serif; color: #f5f5f5; padding: 40px 20px; max-width: 620px; margin: 0 auto; border-radius: 12px; border: 1px solid #d4af37;">
                    <div style="text-align: center; padding-bottom: 25px; border-bottom: 1px solid rgba(212, 175, 55, 0.3);">
                        <span style="color: #d4af37; font-size: 11px; text-transform: uppercase; letter-spacing: 3px; font-weight: bold;">Step 1 of 2 &bull; Order Received</span>
                        <h1 style="color: #ffffff; font-size: 24px; margin: 10px 0 0 0; font-family: Georgia, serif;">${headingTitle}</h1>
                        <p style="color: #86efac; font-size: 13px; margin: 5px 0 0 0;">Order Reference: <strong style="color:#ffd875;">${order.id}</strong></p>
                    </div>

                    <div style="padding: 25px 5px 15px 5px;">
                        <p style="font-size: 16px; color: #ffffff; line-height: 1.6; margin-top: 0;">Dear <strong>${custName}</strong>,</p>
                        <p style="font-size: 14px; color: #d1d5db; line-height: 1.8;">${stepSummary}</p>
                    </div>

                    <div style="background: rgba(255, 255, 255, 0.04); border-radius: 8px; padding: 20px; margin: 15px 0; border: 1px solid rgba(255, 255, 255, 0.1);">
                        <h3 style="color: #d4af37; font-size: 13px; margin-top: 0; text-transform: uppercase; letter-spacing: 1.5px; border-bottom: 1px solid rgba(212,175,55,0.2); padding-bottom: 8px;">Order Summary</h3>
                        <table style="width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px;">
                            <thead>
                                <tr style="border-bottom: 1px solid rgba(212,175,55,0.3); color: #d4af37; text-align: left;">
                                    <th style="padding: 8px 8px;">Item</th>
                                    <th style="padding: 8px 8px; text-align: center;">Qty</th>
                                    <th style="padding: 8px 8px; text-align: right;">Unit Price</th>
                                    <th style="padding: 8px 8px; text-align: right;">Total</th>
                                </tr>
                            </thead>
                            <tbody>${itemsRowsHtml}</tbody>
                            <tfoot>
                                <tr>
                                    <td colspan="3" style="padding: 12px 8px; text-align: right; color: #ffffff; font-weight: bold; font-size: 14px;">Total Payable:</td>
                                    <td style="padding: 12px 8px; text-align: right; color: #ffd875; font-weight: bold; font-size: 16px;">${formattedTotal}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    ${isBank ? `
                        <div style="background: rgba(212, 175, 55, 0.08); border: 1px solid #d4af37; border-radius: 8px; padding: 20px; margin: 25px 0;">
                            <h4 style="color: #ffd875; margin: 0 0 10px 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">
                                Bank Cash Deposit &amp; Wire Transfer Details
                            </h4>
                            <p style="font-size: 13px; color: #d1d5db; margin: 0 0 12px 0;">If you have not yet sent your deposit slip, please transfer to:</p>
                            <table style="width: 100%; border-collapse: collapse; font-size: 13px; color: #ffffff;">
                                <tr><td style="padding: 4px 0; color: #9ca3af; width: 40%;"><strong>Bank Name:</strong></td><td>Bank of Ceylon</td></tr>
                                <tr><td style="padding: 4px 0; color: #9ca3af;"><strong>Account Name:</strong></td><td>Rock one wild tea</td></tr>
                                <tr><td style="padding: 4px 0; color: #9ca3af;"><strong>Account Number:</strong></td><td style="font-family: monospace; font-size: 15px; color: #ffd875; font-weight: bold;">94945708</td></tr>
                                <tr><td style="padding: 4px 0; color: #9ca3af;"><strong>Branch:</strong></td><td>Ettampitiya branch</td></tr>
                                <tr><td style="padding: 4px 0; color: #9ca3af;"><strong>Payment Reference:</strong></td><td style="font-family: monospace; color: #86efac; font-weight: bold;">${order.id}</td></tr>
                            </table>
                            <div style="margin-top: 14px; padding-top: 10px; border-top: 1px dashed rgba(212,175,55,0.3); font-size: 12px; color: #d1d5db;">
                                <strong>Slip Verification:</strong> You may also WhatsApp your deposit receipt to <strong style="color:#ffffff;">+94 77 320 9950</strong> referencing <strong style="color:#ffd875;">${order.id}</strong>.
                            </div>
                        </div>
                    ` : ''}

                    <div style="background: rgba(255, 255, 255, 0.03); border-radius: 8px; padding: 16px; margin: 20px 0; border: 1px solid rgba(255,255,255,0.08); font-size: 13px;">
                        <div style="color: #d4af37; font-weight: bold; margin-bottom: 6px;">Delivery Destination &amp; Courier Service</div>
                        <div style="color: #d1d5db; line-height: 1.6;">
                            Address: <strong style="color:#ffffff;">${order.shipping_address || order.address || 'Standard International Delivery'}</strong><br>
                            Courier: <strong style="color:#ffd875;">${escHtml(courierLabel)}</strong>
                        </div>
                    </div>

                    <div style="text-align: center; margin: 30px 0 10px 0;">
                        <a href="https://wa.me/94773209950?text=Hello%20Rock%20One%20Wild%20Tea%2C%20I%20have%20placed%20Order%20${order.id}." style="background: #25D366; color: #ffffff; text-decoration: none; padding: 14px 28px; border-radius: 25px; font-weight: bold; font-size: 14px; display: inline-block;">
                            Contact Concierge Desk on WhatsApp
                        </a>
                    </div>

                    <div style="text-align: center; padding-top: 25px; border-top: 1px solid rgba(255, 255, 255, 0.1); color: #888; font-size: 11px; line-height: 1.6;">
                        <p style="color: #d4af37; font-weight: bold; margin-bottom: 4px;">ROCK ONE WILD TEA ESTATE</p>
                        <p>Gannilawaththa, Wellawela, Ettampitiya 90140, Badulla District, Sri Lanka<br>Direct Voice Hotline: +94 76 789 7817 &bull; WhatsApp Desk: +94 77 320 9950</p>
                    </div>
                </div>
            `
        }, 'Customer Step 1 order placed');
        results.customerEmail = custRes.data;
        if (custRes.sent) console.log('🌿 [Email Service] Step 1 order placed email sent to:', custEmail);
    }

    return {
        success: adminRes.sent || custRes.sent,
        adminEmailSent: adminRes.sent,
        customerEmailSent: custRes.sent,
        customerEmailError: custRes.error,
        needsDomainVerification: custRes.needsDomainVerification,
        results
    };
}

/**
 * Step 2: Send Payment Confirmed & Official Allocation Receipt Email to Customer
 * Triggered AFTER payment is confirmed (Admin slip verification, PayPal capture, or instant Card settlement).
 */
async function sendOrderPaymentConfirmedEmail(order) {
    if (!resend) {
        console.log('🌿 [Email Service] RESEND_API_KEY not set. Logged order confirmation:', order.id);
        return { success: false, customerEmailSent: false, reason: 'RESEND_API_KEY not configured' };
    }

    const custName = order.customer_name || order.customerName || 'Valued Patron';
    const custEmail = order.customer_email || order.email || '';
    if (!custEmail) {
        return { success: false, customerEmailSent: false, reason: 'Customer email is required' };
    }

    const { isCard, paymentModeLabel } = resolvePaymentMethodInfo(order);
    const { itemsRowsHtml, formattedTotal, currCode, rawTotalUsd, effectiveRate, shippingUsd, discountUsd, courierLabel, isDhlCourier } = buildOrderItemsRowsHtml(order);
    const confirmedDateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const paymentNote = order.validation_note || paymentModeLabel || 'Verified & Settled';
    const pdfBuffer = await buildInvoiceCertificatePdfBuffer(order, {
        formattedTotal,
        currCode,
        rawTotalUsd,
        effectiveRate,
        shippingUsd,
        discountUsd,
        paymentModeLabel,
        paymentNote,
        confirmedDateStr
    });

    const buildReceiptHtml = (bannerNote = '') => `
            <div style="background-color: #040e08; font-family: 'Helvetica Neue', Arial, sans-serif; color: #f5f5f5; padding: 40px 20px; max-width: 640px; margin: 0 auto; border-radius: 12px; border: 1px solid #d4af37;">
                ${bannerNote}
                <div style="text-align: center; padding-bottom: 25px; border-bottom: 1px solid rgba(212, 175, 55, 0.3);">
                    <span style="color: #86efac; font-size: 11px; text-transform: uppercase; letter-spacing: 3px; font-weight: bold;">Payment Confirmed &bull; Official Invoice &amp; Certificate</span>
                    <h1 style="color: #ffffff; font-size: 24px; margin: 10px 0 0 0; font-family: Georgia, serif;">Payment Successful &amp; Allocation Certified</h1>
                    <p style="color: #86efac; font-size: 13px; margin: 6px 0 0 0;">Order Ref: <strong style="color:#ffd875;">${escHtml(order.id)}</strong> &bull; Certificate: <strong style="color:#ffd875;">CERT-${escHtml(order.id)}</strong></p>
                </div>

                <div style="padding: 25px 5px 15px 5px;">
                    <p style="font-size: 16px; color: #ffffff; line-height: 1.6; margin-top: 0;">Dear <strong>${escHtml(custName)}</strong>,</p>
                    <p style="font-size: 14px; color: #d1d5db; line-height: 1.8;">
                        Thank you for your purchase with <strong>Rock One Wild Tea Estate</strong>. Your payment of <strong style="color:#ffd875;">${escHtml(formattedTotal)}</strong> has been <strong>successfully received and confirmed</strong>. Your handcrafted Ceylon tea allocation is now being prepared for dispatch, and your printable <strong>Official Invoice &amp; Allocation Certificate</strong> is included below and attached to this email.
                    </p>
                </div>

                <!-- Payment Confirmation Summary -->
                <div style="background: rgba(37, 211, 102, 0.08); border: 1px solid rgba(37, 211, 102, 0.35); border-radius: 8px; padding: 18px; margin: 15px 0;">
                    <div style="color: #86efac; font-size: 12px; text-transform: uppercase; letter-spacing: 1.2px; font-weight: bold; margin-bottom: 10px;">Payment Confirmation Message</div>
                    <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                        <tr>
                            <td style="padding: 5px 0; color: #9ca3af; width: 42%;"><strong>Payment Status:</strong></td>
                            <td style="padding: 5px 0; color: #86efac; font-weight: bold;">PAID &amp; CONFIRMED</td>
                        </tr>
                        <tr>
                            <td style="padding: 5px 0; color: #9ca3af;"><strong>Payment Method:</strong></td>
                            <td style="padding: 5px 0; color: #ffd875; font-weight: bold;">${escHtml(paymentModeLabel)}</td>
                        </tr>
                        ${isCard && order.txn_reference ? `
                        <tr>
                            <td style="padding: 5px 0; color: #9ca3af;"><strong>Commercial Bank Ref:</strong></td>
                            <td style="padding: 5px 0; color: #ffffff; font-family: monospace;">${escHtml(order.txn_reference)}${order.auth_code ? ` (Auth: ${escHtml(order.auth_code)})` : ''}</td>
                        </tr>` : ''}
                        <tr>
                            <td style="padding: 5px 0; color: #9ca3af;"><strong>Verification Details:</strong></td>
                            <td style="padding: 5px 0; color: #ffffff;">${escHtml(paymentNote)}</td>
                        </tr>
                        <tr>
                            <td style="padding: 5px 0; color: #9ca3af;"><strong>Settlement Date:</strong></td>
                            <td style="padding: 5px 0; color: #d1d5db;">${escHtml(confirmedDateStr)}</td>
                        </tr>
                    </table>
                </div>

                <!-- Itemized Invoice -->
                <div style="background: rgba(255, 255, 255, 0.04); border-radius: 8px; padding: 20px; margin: 15px 0; border: 1px solid rgba(255, 255, 255, 0.1);">
                    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(212,175,55,0.25); padding-bottom: 8px;">
                        <h3 style="color: #d4af37; font-size: 13px; margin: 0; text-transform: uppercase; letter-spacing: 1.5px;">Official Invoice &bull; INV-${escHtml(order.id)}</h3>
                    </div>
                    <table style="width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px;">
                        <thead>
                            <tr style="border-bottom: 1px solid rgba(212,175,55,0.3); color: #d4af37; text-align: left;">
                                <th style="padding: 8px 8px;">Item</th>
                                <th style="padding: 8px 8px; text-align: center;">Qty</th>
                                <th style="padding: 8px 8px; text-align: right;">Unit Price</th>
                                <th style="padding: 8px 8px; text-align: right;">Total</th>
                            </tr>
                        </thead>
                        <tbody>${itemsRowsHtml}</tbody>
                        <tfoot>
                            <tr>
                                <td colspan="3" style="padding: 12px 8px; text-align: right; color: #ffffff; font-weight: bold; font-size: 14px;">Total Paid:</td>
                                <td style="padding: 12px 8px; text-align: right; color: #ffd875; font-weight: bold; font-size: 16px;">${escHtml(formattedTotal)}${Number(rawTotalUsd) > 0 && String(order.currency_code || '').toUpperCase() === 'LKR' ? `<div style="font-size:11px; color:#9ca3af; font-weight:normal;">($${Number(rawTotalUsd).toFixed(2)} USD)</div>` : ''}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>

                <div style="background: rgba(255, 255, 255, 0.03); border-radius: 8px; padding: 16px; margin: 20px 0; border: 1px solid rgba(255,255,255,0.08); font-size: 13px;">
                    <div style="color: #d4af37; font-weight: bold; margin-bottom: 6px;">Dispatch &amp; Delivery Destination</div>
                    <div style="color: #d1d5db; line-height: 1.6;">
                        Destination: <strong style="color:#ffffff;">${escHtml(order.shipping_address || order.address || 'Standard International Delivery')}</strong><br>
                        Courier Service: <strong style="color:#ffd875;">${escHtml(courierLabel)}</strong><br>
                        Estimated Dispatch: <strong style="color:#ffffff;">${isDhlCourier ? '2–4 business days via DHL Express Worldwide' : '3–7 business days via SL Post EMS Express Priority Courier'}</strong>.
                    </div>
                </div>

                <!-- Official Allocation Certificate -->
                <div style="margin: 25px 0; padding: 24px 18px; border: 2px solid #d4af37; border-radius: 10px; text-align: center; background: linear-gradient(135deg, rgba(212,175,55,0.08) 0%, rgba(4,20,11,0.92) 100%);">
                    <div style="font-size: 10px; text-transform: uppercase; letter-spacing: 2.5px; color: #ffd875; margin-bottom: 6px; font-weight: bold;">Official Allocation &amp; Authenticity Certificate</div>
                    <h2 style="font-family: Georgia, serif; font-size: 19px; color: #ffffff; margin: 4px 0 8px 0;">Certified 100% Pure Single-Estate Ceylon Tea</h2>
                    <div style="font-size: 12px; color: #86efac; margin-bottom: 12px;">Certificate No: <strong>CERT-${escHtml(order.id)}</strong> &bull; Holder: <strong>${escHtml(custName)}</strong></div>
                    <p style="font-size: 12.5px; color: #d1d5db; margin: 0 0 14px 0; line-height: 1.6; font-style: italic;">
                        "Every single leaf in this allocation was handcrafted in small batches at Rock One Wild Tea Estate (Uva Medium Region, 1,240m) and inspected to our highest artisanal standards."
                    </p>
                    <div style="border-top: 1px solid rgba(212,175,55,0.45); width: 260px; margin: 10px auto 0; padding-top: 8px;">
                        <div style="font-size: 14px; font-weight: bold; color: #ffffff; letter-spacing: 0.5px;">A.M. Prasanga Ajith Kumara</div>
                        <div style="font-size: 11px; color: #d4af37; font-weight: 600;">Owner &amp; Founder &bull; Managing Director &amp; CEO</div>
                        <div style="font-size: 10px; color: #9ca3af;">Rock One Wild Tea (Pvt) Limited &bull; Ettampitiya 90140, Sri Lanka</div>
                    </div>
                </div>

                <div style="text-align: center; margin: 30px 0 10px 0;">
                    <a href="https://wa.me/94773209950?text=Hello%20Rock%20One%20Wild%20Tea%2C%20my%20payment%20for%20Order%20${encodeURIComponent(order.id)}%20is%20confirmed." style="background: #25D366; color: #ffffff; text-decoration: none; padding: 14px 28px; border-radius: 25px; font-weight: bold; font-size: 14px; display: inline-block;">
                        Contact Concierge Desk on WhatsApp
                    </a>
                </div>

                <div style="text-align: center; padding-top: 25px; border-top: 1px solid rgba(255, 255, 255, 0.1); color: #888; font-size: 11px; line-height: 1.6;">
                    <p style="color: #d4af37; font-weight: bold; margin-bottom: 4px;">ROCK ONE WILD TEA ESTATE</p>
                    <p>Gannilawaththa, Wellawela, Ettampitiya 90140, Badulla District, Sri Lanka<br>Direct Voice Hotline: +94 76 789 7817 &bull; WhatsApp Desk: +94 77 320 9950</p>
                </div>
            </div>
        `;

    const attachmentObj = {
        filename: `Invoice-Certificate-${String(order.id || 'ORDER').replace(/[^A-Za-z0-9_-]/g, '-')}.pdf`,
        content: pdfBuffer.toString('base64'),
        contentType: 'application/pdf'
    };

    const custRes = await sendEmailSafe({
        from: SENDER_EMAIL,
        to: custEmail,
        subject: `[Payment Confirmed & Certificate ${order.id}] Official Invoice (PDF) - Rock One Wild Tea Estate`,
        html: buildReceiptHtml(),
        attachments: [attachmentObj]
    }, 'Customer Step 2 order payment confirmed');

    // If Resend Sandbox blocks external customer email (onboarding@resend.dev), send a backup copy
    // to CONCIERGE_INBOX so the estate owner receives the PDF Invoice & Certificate right away.
    let adminBackupRes = { sent: false };
    if (custRes.needsDomainVerification && CONCIERGE_INBOX && custEmail.toLowerCase() !== CONCIERGE_INBOX.toLowerCase()) {
        const sandboxBanner = `
            <div style="background: rgba(245, 158, 11, 0.16); border: 1px solid #f59e0b; color: #fde68a; border-radius: 8px; padding: 12px 14px; margin-bottom: 18px; font-size: 12px; line-height: 1.55;">
                <strong>Estate Admin Notice (Sender Domain Not Configured Yet):</strong> Resend is using <code>onboarding@resend.dev</code>, so external delivery to <strong>${escHtml(custEmail)}</strong> requires either verifying <strong>rockonewild.com</strong> in Resend (<code>RESEND_FROM_EMAIL</code>) or adding Gmail SMTP credentials (<code>GMAIL_USER</code> &amp; <code>GMAIL_APP_PASSWORD</code>) in <code>.env</code> / Vercel. Attached is the customer&rsquo;s <strong>PDF Invoice &amp; Allocation Certificate</strong>.
            </div>
        `;
        adminBackupRes = await sendEmailSafe({
            from: SENDER_EMAIL,
            to: CONCIERGE_INBOX,
            replyTo: custEmail,
            subject: `[Customer PDF Invoice & Certificate Ready ${order.id}] For ${custName} (${custEmail})`,
            html: buildReceiptHtml(sandboxBanner),
            attachments: [attachmentObj]
        }, 'Admin backup invoice & certificate');
    }

    if (custRes.sent) console.log('🌿 [Email Service] Step 2 payment confirmation, invoice & certificate emailed to:', custEmail);
    if (adminBackupRes.sent) console.log('🌿 [Email Service] Admin backup invoice & certificate emailed to:', CONCIERGE_INBOX);
    return {
        success: custRes.sent,
        customerEmailSent: custRes.sent,
        adminBackupSent: adminBackupRes.sent,
        customerEmailError: custRes.error,
        needsDomainVerification: custRes.needsDomainVerification,
        customerEmail: custRes.data
    };
}

// Backward-compatible alias
const sendOrderConfirmationEmails = sendOrderPlacedEmails;

/**
 * Shared Customer Fulfillment Status Email (Packing / Dispatched / Delivered)
 */
async function sendOrderFulfillmentEmail(order, stage = 'dispatched') {
    if (!resend && !getSmtpTransporter()) {
        return { success: false, customerEmailSent: false, reason: 'Email transport not configured' };
    }

    const custName = order.customer_name || order.customerName || 'Valued Patron';
    const custEmail = String(order.customer_email || order.email || '').trim();
    if (!custEmail) {
        return { success: false, customerEmailSent: false, reason: 'Customer email is required' };
    }

    const normalizedStage = String(stage || 'dispatched').toLowerCase();
    const { itemsRowsHtml, formattedTotal, courierLabel } = buildOrderItemsRowsHtml(order);
    const courierName = order.dispatch_courier || order.dispatchCourier || 'Estate Express Courier';
    const trackingNo = order.tracking_number || order.trackingNumber || 'Pending Waybill';
    const packedBy = order.packed_by || order.packedBy || '';
    const dispatchNote = order.dispatch_note || order.dispatchNote || '';
    const dispatchedDate = order.dispatched_at || order.dispatchedAt || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const deliveredDate = order.delivered_at || order.deliveredAt || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const destination = order.shipping_address || order.address || 'Registered Delivery Address';

    const stageMeta = normalizedStage === 'packing'
        ? {
            kicker: 'Factory Packing Started &bull; Quality Check',
            heading: 'Your Tea Order is Being Packed at Our Factory',
            accentColor: '#fbbf24',
            intro: 'We are pleased to let you know that our craftsmen at our <strong>Ettampitiya Tea Factory</strong> have begun packing and sealing your handcrafted single-estate tea allocation.',
            subject: `[Packing Started ${order.id}] Your Ceylon Tea Order is Being Prepared - Rock One Wild Tea`,
            label: 'Customer package packing',
            cardTitle: 'Factory Preparation Details',
            dateLabel: 'Packing Updated:',
            dateVal: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
            waNote: `my Order ${order.id} currently being packed`
        }
        : (normalizedStage === 'delivered'
            ? {
                kicker: 'Parcel Delivered &bull; Enjoy Your Tea',
                heading: 'Your Ceylon Tea Order Has Been Delivered',
                accentColor: '#86efac',
                intro: `Your parcel from <strong>Rock One Wild Tea Estate</strong> has been marked as <strong>Delivered</strong> (${escHtml(courierName)}${trackingNo ? ` &bull; Waybill: ${escHtml(trackingNo)}` : ''}). We hope you enjoy every cup of our handcrafted Uva Highland tea!`,
                subject: `[Delivered ${order.id}] Your Tea Parcel Has Arrived - Rock One Wild Tea`,
                label: 'Customer package delivered',
                cardTitle: 'Delivery &amp; Courier Summary',
                dateLabel: 'Delivered On:',
                dateVal: deliveredDate,
                waNote: `my delivered Order ${order.id}`
            }
            : {
                kicker: 'Factory Package Dispatched &bull; En Route',
                heading: 'Your Ceylon Tea Parcel Has Left Our Factory',
                accentColor: '#60a5fa',
                intro: 'We are delighted to inform you that your handcrafted single-estate tea parcel has completed final quality inspection and has been <strong>dispatched from our Ettampitiya Tea Factory</strong>.',
                subject: `[Dispatched ${order.id}] Your Tea Parcel via ${courierName} - Rock One Wild Tea`,
                label: 'Customer package dispatched',
                cardTitle: 'Courier &amp; Tracking Details',
                dateLabel: 'Dispatched On:',
                dateVal: dispatchedDate,
                waNote: `my dispatched Order ${order.id} (Tracking: ${trackingNo})`
            });

    const statusHtml = `
        <div style="background-color: #040e08; font-family: 'Helvetica Neue', Arial, sans-serif; color: #f5f5f5; padding: 38px 20px; max-width: 640px; margin: 0 auto; border-radius: 12px; border: 1px solid #d4af37;">
            <div style="text-align: center; padding-bottom: 22px; border-bottom: 1px solid rgba(212, 175, 55, 0.3);">
                <span style="color: ${stageMeta.accentColor}; font-size: 11px; text-transform: uppercase; letter-spacing: 3px; font-weight: bold;">${stageMeta.kicker}</span>
                <h1 style="color: #ffffff; font-size: 24px; margin: 10px 0 0 0; font-family: Georgia, serif;">${stageMeta.heading}</h1>
                <p style="color: #ffd875; font-size: 13px; margin: 8px 0 0 0;">Order Ref: <strong style="font-family: monospace;">${escHtml(order.id)}</strong></p>
            </div>

            <div style="padding: 22px 4px 10px 4px;">
                <p style="font-size: 15px; color: #ffffff; margin-top: 0;">Dear <strong>${escHtml(custName)}</strong>,</p>
                <p style="font-size: 14px; color: #d1d5db; line-height: 1.75;">${stageMeta.intro}</p>
            </div>

            <div style="background: rgba(59, 130, 246, 0.08); border: 1px solid rgba(96, 165, 250, 0.45); border-radius: 10px; padding: 18px 20px; margin: 16px 0;">
                <h3 style="color: ${stageMeta.accentColor}; font-size: 12px; margin: 0 0 12px 0; text-transform: uppercase; letter-spacing: 1.5px;">${stageMeta.cardTitle}</h3>
                <table style="width: 100%; border-collapse: collapse; font-size: 13.5px;">
                    <tr>
                        <td style="padding: 6px 0; color: #9ca3af; width: 38%;"><strong>Courier Service:</strong></td>
                        <td style="padding: 6px 0; color: #ffffff; font-weight: bold;">${escHtml(courierName)}</td>
                    </tr>
                    <tr>
                        <td style="padding: 6px 0; color: #9ca3af;"><strong>Tracking / Waybill:</strong></td>
                        <td style="padding: 6px 0; color: #ffd875; font-family: monospace; font-size: 15px; font-weight: bold;">${escHtml(trackingNo)}</td>
                    </tr>
                    <tr>
                        <td style="padding: 6px 0; color: #9ca3af;"><strong>${stageMeta.dateLabel}</strong></td>
                        <td style="padding: 6px 0; color: #86efac;">${escHtml(stageMeta.dateVal)}</td>
                    </tr>
                    ${packedBy ? `
                    <tr>
                        <td style="padding: 6px 0; color: #9ca3af;"><strong>Packed By:</strong></td>
                        <td style="padding: 6px 0; color: #ffffff;">${escHtml(packedBy)}</td>
                    </tr>` : ''}
                    <tr>
                        <td style="padding: 6px 0; color: #9ca3af;"><strong>Destination:</strong></td>
                        <td style="padding: 6px 0; color: #e5e7eb;">${escHtml(destination)}</td>
                    </tr>
                    ${dispatchNote ? `
                    <tr>
                        <td style="padding: 6px 0; color: #9ca3af; vertical-align: top;"><strong>Factory Dispatch Note:</strong></td>
                        <td style="padding: 6px 0; color: #f3f4f6; font-style: italic;">"${escHtml(dispatchNote)}"</td>
                    </tr>` : ''}
                </table>
            </div>

            <div style="background: rgba(255, 255, 255, 0.03); border-radius: 8px; padding: 18px; margin: 18px 0; border: 1px solid rgba(212, 175, 55, 0.25);">
                <h3 style="color: #d4af37; font-size: 12px; margin: 0 0 10px 0; text-transform: uppercase; letter-spacing: 1.5px;">Order Items (${escHtml(formattedTotal)})</h3>
                <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                    <thead>
                        <tr style="border-bottom: 1px solid rgba(255,255,255,0.12); color: #9ca3af; text-align: left;">
                            <th style="padding: 6px 8px;">Tea Selection</th>
                            <th style="padding: 6px 8px; text-align: center;">Qty</th>
                            <th style="padding: 6px 8px; text-align: right;">Unit</th>
                            <th style="padding: 6px 8px; text-align: right;">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsRowsHtml}
                    </tbody>
                    <tfoot>
                        <tr style="border-top: 2px solid #d4af37;">
                            <td colspan="3" style="padding: 12px 8px 6px 8px; text-align: right; font-weight: bold; color: #ffffff;">Order Total:</td>
                            <td style="padding: 12px 8px 6px 8px; text-align: right; font-weight: bold; color: #ffd875; font-size: 15px;">${escHtml(formattedTotal)}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>

            <div style="text-align: center; margin: 26px 0 8px 0;">
                <a href="https://wa.me/94773209950?text=${encodeURIComponent(`Hello Rock One Wild Tea, I would like to follow up on ${stageMeta.waNote}.`)}" style="background: #25D366; color: #ffffff; text-decoration: none; padding: 13px 26px; border-radius: 25px; font-weight: bold; font-size: 13.5px; display: inline-block;">
                    WhatsApp Estate Concierge Desk
                </a>
            </div>

            <div style="text-align: center; padding-top: 22px; border-top: 1px solid rgba(255, 255, 255, 0.1); color: #888; font-size: 11px; line-height: 1.6;">
                <p style="color: #d4af37; font-weight: bold; margin-bottom: 4px;">ROCK ONE WILD TEA ESTATE</p>
                <p>Gannilawaththa, Wellawela, Ettampitiya 90140, Badulla District, Sri Lanka<br>Hotline: +94 76 789 7817 &bull; WhatsApp: +94 77 320 9950</p>
            </div>
        </div>
    `;

    const custRes = await sendEmailSafe({
        from: SENDER_EMAIL,
        to: custEmail,
        subject: stageMeta.subject,
        html: statusHtml
    }, stageMeta.label);

    let adminBackupRes = { sent: false };
    if (custRes.needsDomainVerification && CONCIERGE_INBOX && custEmail.toLowerCase() !== CONCIERGE_INBOX.toLowerCase()) {
        adminBackupRes = await sendEmailSafe({
            from: SENDER_EMAIL,
            to: CONCIERGE_INBOX,
            replyTo: custEmail,
            subject: `[Delivery Status Copy ${order.id}] ${normalizedStage.toUpperCase()} (${courierName}) for ${custName}`,
            html: statusHtml
        }, `Admin backup ${normalizedStage} notice`);
    }

    if (custRes.sent) console.log(`🌿 [Email Service] Package ${normalizedStage} email sent to:`, custEmail);
    return {
        success: custRes.sent,
        customerEmailSent: custRes.sent,
        adminBackupSent: adminBackupRes.sent,
        customerEmailError: custRes.error,
        needsDomainVerification: custRes.needsDomainVerification,
        customerEmail: custRes.data
    };
}

const sendOrderPackingEmail = (order) => sendOrderFulfillmentEmail(order, 'packing');
const sendOrderDispatchedEmail = (order) => sendOrderFulfillmentEmail(order, 'dispatched');
const sendOrderDeliveredEmail = (order) => sendOrderFulfillmentEmail(order, 'delivered');

/**
 * Send Factory Tour Deposit Received Notification to Estate Concierge Desk (rockonewild@gmail.com)
 * Triggered immediately when a guest books a tour and attaches/submits a payment deposit slip.
 */
async function sendTourDepositReceivedAdminAlert(booking) {
    if (!resend && !getSmtpTransporter()) {
        console.log('🌿 [Email Service] Email provider not configured. Logged tour booking deposit to database:', booking.id);
        return { success: false, adminEmailSent: false, reason: 'Email provider not configured' };
    }

    const guestName = booking.guest_name || booking.name || booking.customerName || 'Valued Guest';
    const guestEmail = booking.guest_email || booking.email || '';
    const guestPhone = booking.guest_phone || booking.phone || '';
    const cleanPhone = guestPhone.replace(/[^0-9+]/g, '');
    const tourDate = booking.tour_date || booking.tourDate || 'Selected Date';
    const timeSlot = booking.time_slot || booking.timeSlot || '8:30 AM - 9:30 AM';
    const expType = resolveTourExperienceType(booking.experience_type || booking.package_name || booking.packageName, timeSlot);
    const packageName = booking.package_name || booking.packageName || (expType === TOUR_EXPERIENCE_SPECIAL ? SPECIAL_PACKAGE_NAME : GONGFU_PACKAGE_NAME);
    const expDurationLabel = expType === TOUR_EXPERIENCE_SPECIAL ? 'Approximately 1.5–2 hours (One group per day)' : '1 Hour (8:30 AM – 7:00 PM schedule)';
    const notes = booking.notes || booking.dietaryNotes || '';
    const slipImage = booking.slip_image || booking.slipImage || '';
    const validationNote = String(booking.validation_note || '').trim();
    const txnRef = String(booking.txn_reference || '').trim();
    const authCode = String(booking.auth_code || '').trim();

    const {
        guestCount,
        amountDisplay,
        methodLabel,
        isConfirmed,
        isCard,
        isPayPal,
        isArrival
    } = resolveTourPaymentSummary(booking);

    const waLink = cleanPhone
        ? `https://wa.me/${cleanPhone.replace('+', '')}?text=Hello%20${encodeURIComponent(guestName)},%20thank%20you%20for%20your%20factory%20tour%20booking%20at%20Rock%20One%20Wild%20Tea%20Estate%20[Ref:%20${booking.id}].`
        : 'https://wa.me/94773209950';

    const adminSubject = (isCard || isPayPal || isConfirmed)
        ? `[Tour Payment Verified & Confirmed ${booking.id}] ${guestName} (${guestCount} Guests) - ${tourDate} @ ${timeSlot}`
        : (isArrival
            ? `[Tour Reserved • Pay on Arrival ${booking.id}] ${guestName} (${guestCount} Guests) - ${tourDate} @ ${timeSlot}`
            : `[Tour Deposit Received ${booking.id}] ${guestName} (${guestCount} Guests) - ${tourDate} @ ${timeSlot}`);

    const headingTitle = (isCard || isPayPal || isConfirmed)
        ? 'Tour Payment Verified &amp; Booking Confirmed'
        : (isArrival ? 'New Private Tour Reserved (Pay on Arrival)' : 'Tour Booking &amp; Deposit Slip Received');

    const bannerCopy = (isCard || isPayPal || isConfirmed)
        ? 'A guest has completed online payment for their private Estate Tea Experience. Payment has been <strong>verified and settled</strong>, and the guest&rsquo;s <strong>Official Tour Gate Pass PDF</strong> has been automatically issued (also attached below for your estate records).'
        : (isArrival
            ? 'A new private factory tour slot has been exclusively reserved with <strong>Pay on Arrival at Estate Reception</strong>. Please record this reservation on the Tour Schedule Desk and welcome the guest at the estate lodge.'
            : 'A new factory tour booking has been placed with a <strong>payment deposit</strong>. Please review the attached bank deposit slip in the Admin Panel Orders Desk and click <strong>"Approve &amp; Confirm Payment"</strong> to automatically dispatch the official Gate Pass to the guest.');

    const statusBadgeHtml = (isCard || isPayPal || isConfirmed)
        ? '<span style="background: rgba(34,197,94,0.22); color: #86efac; padding: 3px 10px; border-radius: 12px; font-size: 12px; font-weight: bold; border: 1px solid rgba(34,197,94,0.45);">PAID &amp; CONFIRMED</span>'
        : (isArrival
            ? '<span style="background: rgba(59,130,246,0.22); color: #93c5fd; padding: 3px 10px; border-radius: 12px; font-size: 12px; font-weight: bold; border: 1px solid rgba(59,130,246,0.45);">RESERVED &bull; PAY AT GATE</span>'
            : '<span style="background: rgba(212,175,55,0.25); color: #ffd875; padding: 3px 10px; border-radius: 12px; font-size: 12px; font-weight: bold; border: 1px solid rgba(212,175,55,0.4);">Deposit Review Pending</span>');

    let attachments = [];
    if (isCard || isPayPal || isConfirmed || isArrival) {
        try {
            const pdfBuffer = await buildTourGatePassPdfBuffer(booking);
            if (pdfBuffer && pdfBuffer.length > 0) {
                const fileSafeId = String(booking.id || 'GATEPASS').replace(/[^a-zA-Z0-9_-]/g, '_');
                attachments = [{
                    filename: `Official-Gate-Pass-${fileSafeId}.pdf`,
                    content: pdfBuffer,
                    contentType: 'application/pdf'
                }];
            }
        } catch (pdfErr) {
            console.warn('⚠️ [Email Service] Admin alert Gate Pass PDF build notice:', pdfErr.message);
        }
    }

    const emailHtml = `
                <div style="background-color: #040e08; font-family: 'Helvetica Neue', Arial, sans-serif; color: #f5f5f5; padding: 40px 20px; max-width: 650px; margin: 0 auto; border-radius: 12px; border: 1px solid #d4af37;">
                    <!-- Header -->
                    <div style="text-align: center; padding-bottom: 25px; border-bottom: 1px solid rgba(212, 175, 55, 0.3);">
                        <span style="color: #d4af37; font-size: 11px; text-transform: uppercase; letter-spacing: 3px; font-weight: bold;">Rock One Wild Tea Estate &bull; Concierge Desk</span>
                        <h1 style="color: #ffffff; font-size: 22px; margin: 10px 0 0 0; font-family: Georgia, serif;">${headingTitle}</h1>
                        <p style="color: #ffd875; font-size: 13px; margin: 5px 0 0 0;">Booking Reference: <strong style="color:#ffffff;">${escHtml(booking.id)}</strong></p>
                    </div>

                    <!-- Notification Banner -->
                    <div style="background: rgba(${isConfirmed || isCard || isPayPal ? '34, 197, 94, 0.12' : '212, 175, 55, 0.1'}); border-left: 4px solid ${isConfirmed || isCard || isPayPal ? '#22c55e' : '#d4af37'}; border-radius: 4px; padding: 14px 18px; margin: 22px 0;">
                        <p style="margin: 0; font-size: 13px; color: #f3f4f6; line-height: 1.6;">
                            ${bannerCopy}
                        </p>
                    </div>

                    <!-- Tour & Guest Particulars Card -->
                    <div style="background: rgba(255, 255, 255, 0.04); border-radius: 8px; padding: 22px; margin: 20px 0; border: 1px solid rgba(255, 255, 255, 0.1);">
                        <h3 style="color: #d4af37; font-size: 13px; margin-top: 0; text-transform: uppercase; letter-spacing: 1.5px; border-bottom: 1px solid rgba(212,175,55,0.2); padding-bottom: 8px;">Reservation &amp; Payment Particulars</h3>
                        <table style="width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 14px;">
                            <tr>
                                <td style="padding: 7px 0; color: #9ca3af; width: 40%;"><strong>Lead Guest:</strong></td>
                                <td style="padding: 7px 0; color: #ffffff; font-weight: bold;">${escHtml(guestName)}</td>
                            </tr>
                            <tr>
                                <td style="padding: 7px 0; color: #9ca3af;"><strong>Email:</strong></td>
                                <td style="padding: 7px 0;"><a href="mailto:${escHtml(guestEmail)}" style="color: #86efac; text-decoration: none; font-weight: bold;">${escHtml(guestEmail || 'Not provided')}</a></td>
                            </tr>
                            <tr>
                                <td style="padding: 7px 0; color: #9ca3af;"><strong>Phone / WhatsApp:</strong></td>
                                <td style="padding: 7px 0; color: #ffffff;">${escHtml(guestPhone || 'Not provided')}</td>
                            </tr>
                            <tr>
                                <td style="padding: 7px 0; color: #9ca3af;"><strong>Experience:</strong></td>
                                <td style="padding: 7px 0; color: #ffd875; font-weight: bold;">${escHtml(packageName)}</td>
                            </tr>
                            <tr>
                                <td style="padding: 7px 0; color: #9ca3af;"><strong>Tour Date:</strong></td>
                                <td style="padding: 7px 0; color: #ffffff; font-weight: bold;">${escHtml(tourDate)}</td>
                            </tr>
                            <tr>
                                <td style="padding: 7px 0; color: #9ca3af;"><strong>Time Slot:</strong></td>
                                <td style="padding: 7px 0; color: #86efac; font-weight: bold;">${escHtml(timeSlot)}</td>
                            </tr>
                            <tr>
                                <td style="padding: 7px 0; color: #9ca3af;"><strong>Session Format:</strong></td>
                                <td style="padding: 7px 0; color: #e5e7eb;">${escHtml(expDurationLabel)}</td>
                            </tr>
                            <tr>
                                <td style="padding: 7px 0; color: #9ca3af;"><strong>Party Size:</strong></td>
                                <td style="padding: 7px 0; color: #ffffff; font-weight: bold;">${guestCount} ${guestCount === 1 ? 'Guest' : 'Guests'}</td>
                            </tr>
                            <tr>
                                <td style="padding: 7px 0; color: #9ca3af;"><strong>Total Amount:</strong></td>
                                <td style="padding: 7px 0; color: #ffd875; font-weight: bold; font-size: 15px;">${escHtml(amountDisplay)}</td>
                            </tr>
                            <tr>
                                <td style="padding: 7px 0; color: #9ca3af;"><strong>Payment Mode:</strong></td>
                                <td style="padding: 7px 0; color: #ffffff; font-weight: bold;">${escHtml(methodLabel)}</td>
                            </tr>
                            ${txnRef ? `
                            <tr>
                                <td style="padding: 7px 0; color: #9ca3af;"><strong>Bank / Txn Reference:</strong></td>
                                <td style="padding: 7px 0; color: #86efac; font-family: monospace; font-weight: bold;">${escHtml(txnRef)}${authCode ? ` (Auth: ${escHtml(authCode)})` : ''}</td>
                            </tr>` : ''}
                            ${validationNote ? `
                            <tr>
                                <td style="padding: 7px 0; color: #9ca3af; vertical-align: top;"><strong>Verification Log:</strong></td>
                                <td style="padding: 7px 0; color: #e5e7eb; font-size: 13px;">${escHtml(validationNote)}</td>
                            </tr>` : ''}
                            <tr>
                                <td style="padding: 7px 0; color: #9ca3af;"><strong>Current Status:</strong></td>
                                <td style="padding: 7px 0;">${statusBadgeHtml}</td>
                            </tr>
                        </table>
                    </div>

                    <!-- Deposit Slip Preview if attached -->
                    ${slipImage ? `
                        <div style="background: rgba(212, 175, 55, 0.06); border: 1px solid #d4af37; border-radius: 8px; padding: 18px; margin: 20px 0;">
                            <h4 style="color: #ffd875; margin: 0 0 10px 0; font-size: 13px; text-transform: uppercase; letter-spacing: 1px;">
                                Bank Deposit Slip Attached by Guest
                            </h4>
                            <p style="font-size: 12px; color: #d1d5db; margin: 0 0 12px 0;">The guest attached a bank deposit receipt / transfer screenshot during booking:</p>
                            <div style="text-align: center;">
                                <img src="${slipImage}" alt="Bank Deposit Slip" style="max-width: 100%; max-height: 280px; border-radius: 6px; border: 1px solid rgba(212,175,55,0.4); object-fit: contain; background: #000;">
                            </div>
                        </div>
                    ` : (!isCard && !isPayPal && !isArrival ? `
                        <div style="background: rgba(255, 255, 255, 0.03); border: 1px dashed rgba(255,255,255,0.15); border-radius: 6px; padding: 12px; margin: 15px 0; font-size: 12px; color: #9ca3af;">
                            No image file attached directly; verification requested via direct bank ledger / teller check.
                        </div>
                    ` : '')}

                    <!-- Notes -->
                    ${notes ? `
                        <div style="background: rgba(4, 28, 14, 0.9); border-left: 3px solid #d4af37; padding: 14px 18px; margin: 20px 0; border-radius: 4px;">
                            <h4 style="color: #d4af37; margin: 0 0 6px 0; font-size: 12px; text-transform: uppercase;">Special Dietary / Transport Notes:</h4>
                            <p style="color: #f3f4f6; font-size: 13px; margin: 0; line-height: 1.6;">${escHtml(notes)}</p>
                        </div>
                    ` : ''}

                    <!-- Action Buttons -->
                    <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.1);">
                        <a href="mailto:${escHtml(guestEmail)}?subject=Re: Rock One Wild Tea Tour Booking [${escHtml(booking.id)}]" style="background: #d4af37; color: #040a06; text-decoration: none; padding: 12px 24px; border-radius: 25px; font-weight: bold; font-size: 13px; display: inline-block; margin-right: 10px;">Reply to Guest</a>
                        ${cleanPhone ? `<a href="${waLink}" style="background: #25D366; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 25px; font-weight: bold; font-size: 13px; display: inline-block;">WhatsApp Guest</a>` : ''}
                    </div>

                    <!-- Footer -->
                    <div style="text-align: center; margin-top: 30px; color: #888; font-size: 11px;">
                        <p>Rock One Wild Tea Estate &bull; Gannilawaththa, Wellawela, Ettampitiya 90140, Sri Lanka<br>Direct Voice Hotline: +94 76 789 7817 &bull; WhatsApp Desk: +94 77 320 9950</p>
                    </div>
                </div>
            `;

    const adminRes = await sendEmailSafe({
        from: SENDER_EMAIL,
        to: CONCIERGE_INBOX,
        replyTo: guestEmail || undefined,
        subject: adminSubject,
        html: emailHtml,
        attachments
    }, 'Admin tour booking & payment verification alert');

    if (adminRes.sent) {
        console.log('🌿 [Email Service] Tour booking & payment verification alert dispatched to:', CONCIERGE_INBOX);
        return { success: true, adminEmailSent: true, adminEmail: adminRes.data };
    }
    console.error('❌ [Email Service] Tour admin alert failed:', adminRes.error);
    return { success: false, adminEmailSent: false, error: adminRes.error };
}

/**
 * Step 1: Send Tour Booking Received Confirmation to Guest
 * Triggered immediately when a guest places a tour booking.
 */
async function sendTourPlacedCustomerEmail(booking) {
    if (!resend && !getSmtpTransporter()) {
        console.log('🌿 [Email Service] Email provider not configured. Logged Step 1 tour email:', booking.id);
        return { success: false, customerEmailSent: false, reason: 'Email provider not configured' };
    }

    const guestName = booking.guest_name || booking.name || booking.customerName || 'Valued Guest';
    const guestEmail = booking.guest_email || booking.email || '';
    if (!guestEmail) {
        return { success: false, customerEmailSent: false, reason: 'Guest email is required' };
    }

    const safeId = escHtml(booking.id);
    const safeGuestName = escHtml(guestName);
    const tourDate = booking.tour_date || booking.tourDate || 'Selected Date';
    const timeSlot = booking.time_slot || booking.timeSlot || '8:30 AM - 9:30 AM';
    const expType = resolveTourExperienceType(booking.experience_type || booking.package_name || booking.packageName, timeSlot);
    const packageName = booking.package_name || booking.packageName || (expType === TOUR_EXPERIENCE_SPECIAL ? SPECIAL_PACKAGE_NAME : GONGFU_PACKAGE_NAME);
    const expDurationLabel = expType === TOUR_EXPERIENCE_SPECIAL ? 'Approximately 1.5–2 hours (1 Group/Day)' : '1 Hour Session (8:30 AM – 7:00 PM)';
    const { guestCount, amountDisplay: formattedAmount, methodLabel } = resolveTourPaymentSummary(booking);
    const methodStr = String(booking.payment_method || booking.paymentMethod || '').toLowerCase();
    const isArrival = methodStr === 'arrival' || methodStr === 'pay_on_arrival' || methodStr === 'cash';
    const isCardOrPaid = methodStr === 'card' || methodStr === 'paypal' || String(booking.status || '').toLowerCase() === 'confirmed';

    let attachments = [];
    let pdfAttached = false;
    try {
        const pdfBuffer = await buildTourGatePassPdfBuffer(booking);
        if (pdfBuffer && pdfBuffer.length > 0) {
            const fileSafeId = String(booking.id || 'GATEPASS').replace(/[^a-zA-Z0-9_-]/g, '_');
            attachments = [{
                filename: `Official-Gate-Pass-${fileSafeId}.pdf`,
                content: pdfBuffer,
                contentType: 'application/pdf'
            }];
            pdfAttached = true;
        }
    } catch (pdfErr) {
        console.warn('⚠️ [Email Service] Failed to build Step 1 Gate Pass PDF:', pdfErr.message);
    }

    const res = await sendEmailSafe({
        from: SENDER_EMAIL,
        to: guestEmail,
        subject: isArrival
            ? `[Official Gate Pass ${booking.id}] Rock One Wild Tea Estate Reservation (Pay at Gate)`
            : `[Tour Booking Placed ${booking.id}] Rock One Wild Tea Estate Reservation`,
        attachments,
        html: `
            <div style="background-color: #040e08; font-family: 'Helvetica Neue', Arial, sans-serif; color: #f5f5f5; padding: 40px 20px; max-width: 650px; margin: 0 auto; border-radius: 12px; border: 1px solid #d4af37;">
                <div style="text-align: center; padding-bottom: 25px; border-bottom: 1px solid rgba(212, 175, 55, 0.3);">
                    <span style="color: #d4af37; font-size: 11px; text-transform: uppercase; letter-spacing: 3px; font-weight: bold;">${isArrival ? 'Official Gate Pass Attached &bull; Pay on Arrival' : 'Step 1 of 2 &bull; Reservation Recorded'}</span>
                    <h1 style="color: #ffffff; font-size: 24px; margin: 10px 0 0 0; font-family: Georgia, serif;">${isArrival ? 'Private Tea Estate Gate Pass &bull; Reserved' : 'Factory Tour Request Received'}</h1>
                    <p style="color: #86efac; font-size: 13px; margin: 5px 0 0 0;">Booking Reference: <strong style="color:#ffd875;">${safeId}</strong></p>
                </div>

                <div style="padding: 25px 5px 15px 5px;">
                    <p style="font-size: 16px; color: #ffffff; line-height: 1.6; margin-top: 0;">Dear <strong>${safeGuestName}</strong>,</p>
                    <p style="font-size: 14px; color: #d1d5db; line-height: 1.8;">
                        ${isCardOrPaid
                            ? 'Thank you for reserving your visit to <strong>Rock One Wild Tea Estate</strong>. Your payment is being finalized and your Official Tour Gate Pass PDF is attached / follows immediately.'
                            : isArrival
                                ? 'Thank you for reserving your private tour slot at <strong>Rock One Wild Tea Estate</strong>. Your date and time slot have been exclusively reserved for your group (Pay on Arrival at the Estate Reception). Please find your <strong>Official Tour Gate Pass PDF attached</strong> to this email.'
                                : 'Thank you for submitting your tour reservation at <strong>Rock One Wild Tea Estate</strong>. Our Concierge Desk is reviewing your deposit details; once your payment is verified and approved, your verified <strong>Official Tour Gate Pass PDF</strong> will be emailed to you automatically (a provisional Gate Pass PDF is also attached below).'}
                    </p>
                </div>

                <div style="background: rgba(255, 255, 255, 0.04); border-radius: 8px; padding: 22px; margin: 20px 0; border: 1px solid rgba(255, 255, 255, 0.1);">
                    <h3 style="color: #d4af37; font-size: 13px; margin-top: 0; text-transform: uppercase; letter-spacing: 1.5px; border-bottom: 1px solid rgba(212,175,55,0.2); padding-bottom: 8px;">Requested Tour Details</h3>
                    <table style="width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 14px;">
                        <tr><td style="padding: 6px 0; color: #9ca3af; width: 38%;"><strong>Experience:</strong></td><td style="padding: 6px 0; color: #ffd875; font-weight: bold;">${escHtml(packageName)}</td></tr>
                        <tr><td style="padding: 6px 0; color: #9ca3af;"><strong>Session Format:</strong></td><td style="padding: 6px 0; color: #e5e7eb;">${escHtml(expDurationLabel)}</td></tr>
                        <tr><td style="padding: 6px 0; color: #9ca3af;"><strong>Tour Date:</strong></td><td style="padding: 6px 0; color: #ffffff; font-weight: bold;">${escHtml(tourDate)}</td></tr>
                        <tr><td style="padding: 6px 0; color: #9ca3af;"><strong>Time Slot:</strong></td><td style="padding: 6px 0; color: #86efac; font-weight: bold;">${escHtml(timeSlot)}</td></tr>
                        <tr><td style="padding: 6px 0; color: #9ca3af;"><strong>Party Size:</strong></td><td style="padding: 6px 0; color: #ffffff;">${guestCount} ${guestCount === 1 ? 'Guest' : 'Guests'}</td></tr>
                        <tr><td style="padding: 6px 0; color: #9ca3af;"><strong>Payment Mode:</strong></td><td style="padding: 6px 0; color: #ffffff;">${escHtml(methodLabel)}</td></tr>
                        <tr><td style="padding: 6px 0; color: #9ca3af;"><strong>Total Payable:</strong></td><td style="padding: 6px 0; color: #ffd875; font-weight: bold;">${escHtml(formattedAmount)}</td></tr>
                    </table>
                    ${pdfAttached ? '<div style="margin-top: 12px; padding: 10px 12px; background: rgba(134, 239, 172, 0.12); border: 1px solid rgba(134, 239, 172, 0.35); border-radius: 6px; color: #86efac; font-size: 12.5px;">&#128206; <strong>Attached Document:</strong> Official-Gate-Pass-' + safeId + '.pdf</div>' : ''}
                </div>

                ${(!isCardOrPaid && !isArrival) ? `
                    <div style="background: rgba(212, 175, 55, 0.08); border: 1px solid #d4af37; border-radius: 8px; padding: 18px; margin: 20px 0;">
                        <h4 style="color: #ffd875; margin: 0 0 8px 0; font-size: 13px; text-transform: uppercase;">Bank Deposit Instructions</h4>
                        <table style="width: 100%; border-collapse: collapse; font-size: 13px; color: #ffffff;">
                            <tr><td style="padding: 3px 0; color: #9ca3af; width: 40%;"><strong>Bank:</strong></td><td>Bank of Ceylon (Ettampitiya Branch)</td></tr>
                            <tr><td style="padding: 3px 0; color: #9ca3af;"><strong>Account Name:</strong></td><td>Rock one wild tea</td></tr>
                            <tr><td style="padding: 3px 0; color: #9ca3af;"><strong>Account Number:</strong></td><td style="font-family: monospace; color: #ffd875; font-weight: bold;">94945708</td></tr>
                            <tr><td style="padding: 3px 0; color: #9ca3af;"><strong>Reference:</strong></td><td style="font-family: monospace; color: #86efac; font-weight: bold;">${safeId}</td></tr>
                        </table>
                    </div>
                ` : ''}

                <div style="text-align: center; margin: 30px 0 10px 0;">
                    <a href="https://wa.me/94773209950?text=Hello%20Rock%20One%20Wild%20Tea%2C%20I%20have%20placed%20Tour%20Booking%20${encodeURIComponent(booking.id)}." style="background: #25D366; color: #ffffff; text-decoration: none; padding: 14px 28px; border-radius: 25px; font-weight: bold; font-size: 14px; display: inline-block;">
                        Contact Concierge Desk on WhatsApp
                    </a>
                </div>

                <div style="text-align: center; padding-top: 25px; border-top: 1px solid rgba(255, 255, 255, 0.1); color: #888; font-size: 11px; line-height: 1.6;">
                    <p style="color: #d4af37; font-weight: bold; margin-bottom: 4px;">ROCK ONE WILD TEA ESTATE</p>
                    <p>Gannilawaththa, Wellawela, Ettampitiya 90140, Badulla District, Sri Lanka<br>Direct Voice Hotline: +94 76 789 7817 &bull; Direct WhatsApp Concierge: +94 77 320 9950</p>
                </div>
            </div>
        `
    }, 'Guest Step 1 tour placed');

    if (res.sent) console.log('🌿 [Email Service] Step 1 tour placed email sent to guest:', guestEmail, pdfAttached ? '(PDF Gate Pass attached)' : '');
    return {
        success: res.sent,
        customerEmailSent: res.sent,
        pdfAttached,
        customerEmailError: res.error,
        needsDomainVerification: res.needsDomainVerification,
        customerEmail: res.data
    };
}

/**
 * Step 2: Send Official Factory Tour Gate Pass (with PDF Attachment) to Guest
 * Triggered automatically AFTER payment is confirmed (Admin slip verification, PayPal capture, or instant Card settlement).
 */
async function sendTourGatePassEmail(booking) {
    if (!resend && !getSmtpTransporter()) {
        console.log('🌿 [Email Service] Email provider not configured. Logged tour gate pass dispatch to database:', booking.id);
        return { success: false, customerEmailSent: false, reason: 'Email provider not configured' };
    }

    const guestName = booking.guest_name || booking.name || booking.customerName || 'Valued Guest';
    const guestEmail = booking.guest_email || booking.email || '';
    const tourDate = booking.tour_date || booking.tourDate || 'Selected Date';
    const timeSlot = booking.time_slot || booking.timeSlot || '8:30 AM - 9:30 AM';
    const guestCount = Number(booking.guest_count || booking.guests || 1);
    const expType = resolveTourExperienceType(booking.experience_type || booking.package_name || booking.packageName, timeSlot);
    const packageName = booking.package_name || booking.packageName || (expType === TOUR_EXPERIENCE_SPECIAL ? SPECIAL_PACKAGE_NAME : GONGFU_PACKAGE_NAME);
    const expDurationLabel = expType === TOUR_EXPERIENCE_SPECIAL ? 'Approximately 1.5–2 hours (One Group Per Day)' : '1 Hour Session (8:30 AM – 7:00 PM)';
    const confirmedDateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const { clearanceLabel, amountDisplay, methodLabel } = resolveTourPaymentSummary(booking);

    if (!guestEmail) {
        console.warn('⚠️ [Email Service] Cannot send Gate Pass: guest email is empty.');
        return { success: false, customerEmailSent: false, reason: 'Guest email is required' };
    }

    const safeId = escHtml(booking.id);
    const fileSafeId = String(booking.id || 'GATEPASS').replace(/[^a-zA-Z0-9_-]/g, '_');
    let attachments = [];
    let pdfAttached = false;
    try {
        const pdfBuffer = await buildTourGatePassPdfBuffer(booking);
        if (pdfBuffer && pdfBuffer.length > 0) {
            attachments = [{
                filename: `Official-Gate-Pass-${fileSafeId}.pdf`,
                content: pdfBuffer,
                contentType: 'application/pdf'
            }];
            pdfAttached = true;
        }
    } catch (pdfErr) {
        console.warn('⚠️ [Email Service] Failed to build Official Gate Pass PDF:', pdfErr.message);
    }

    const guestSubject = `[Official Gate Pass ${booking.id}] Rock One Wild Tea Factory Tour & Sommelier Cupping Pass`;
    const res = await sendEmailSafe({
        from: SENDER_EMAIL,
        to: guestEmail,
        subject: guestSubject,
        attachments,
        html: `
            <div style="background-color: #040e08; font-family: 'Helvetica Neue', Arial, sans-serif; color: #f5f5f5; padding: 40px 20px; max-width: 650px; margin: 0 auto; border-radius: 12px; border: 1px solid #d4af37;">
                <div style="text-align: center; padding-bottom: 25px; border-bottom: 1px solid rgba(212, 175, 55, 0.3);">
                    <span style="color: #86efac; font-size: 11px; text-transform: uppercase; letter-spacing: 3px; font-weight: bold;">${escHtml(clearanceLabel)} &bull; Elevation 1,240m</span>
                    <h1 style="color: #ffffff; font-size: 24px; margin: 10px 0 0 0; font-family: Georgia, serif;">Estate Tour Gate Pass &bull; Official</h1>
                    <p style="color: #86efac; font-size: 13px; margin: 5px 0 0 0;">Official Tour Gate Pass: <strong style="color:#ffd875;">${safeId}</strong></p>
                </div>

                <div style="padding: 25px 5px 15px 5px;">
                    <p style="font-size: 16px; color: #ffffff; line-height: 1.6; margin-top: 0;">Dear <strong>${escHtml(guestName)}</strong>,</p>
                    <p style="font-size: 14px; color: #d1d5db; line-height: 1.8;">
                        We are delighted to confirm your private reservation for the <strong>Rock One Wild Tea Estate Factory Tour &amp; Tea Experience</strong>. Your <strong>Official Gate Pass PDF</strong> is attached to this email for presentation at our Estate Security Lodge.
                    </p>
                    ${pdfAttached ? `<div style="background: rgba(134, 239, 172, 0.12); border: 1px solid rgba(134, 239, 172, 0.35); border-radius: 8px; padding: 12px 15px; margin-top: 10px; font-size: 13px; color: #86efac;">&#128206; <strong>Attached Official Gate Pass Document:</strong> <span style="font-family: monospace; color: #ffffff;">Official-Gate-Pass-${escHtml(fileSafeId)}.pdf</span></div>` : ''}
                </div>

                <div style="background: linear-gradient(135deg, rgba(212,175,55,0.12) 0%, rgba(4,28,14,0.85) 100%); border: 1px solid #d4af37; border-radius: 10px; padding: 22px; margin: 20px 0;">
                    <div style="border-bottom: 1px dashed rgba(212,175,55,0.4); padding-bottom: 12px; margin-bottom: 14px;">
                        <span style="font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; color: #d4af37;">Confirmed Experience</span>
                        <h2 style="color: #ffffff; font-size: 17px; margin: 2px 0 0 0; font-family: Georgia, serif;">${escHtml(packageName)}</h2>
                        <div style="color: #86efac; font-weight: bold; font-size: 13px; margin-top: 4px;">Security Clearance: ${escHtml(clearanceLabel)}</div>
                    </div>

                    <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                        <tr>
                            <td style="padding: 6px 0; color: #9ca3af; width: 38%;"><strong>Gate Pass Ref:</strong></td>
                            <td style="padding: 6px 0; font-family: monospace; color: #ffd875; font-weight: bold; font-size: 15px;">${safeId}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #9ca3af;"><strong>Lead Guest:</strong></td>
                            <td style="padding: 6px 0; color: #ffffff; font-weight: bold;">${escHtml(guestName)}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #9ca3af;"><strong>Confirmed Date:</strong></td>
                            <td style="padding: 6px 0; color: #ffd875; font-weight: bold; font-size: 15px;">${escHtml(tourDate)}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #9ca3af;"><strong>Time Slot:</strong></td>
                            <td style="padding: 6px 0; color: #86efac; font-weight: bold; font-size: 15px;">${escHtml(timeSlot)}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #9ca3af;"><strong>Session Format:</strong></td>
                            <td style="padding: 6px 0; color: #e5e7eb;">${escHtml(expDurationLabel)}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #9ca3af;"><strong>Party Size:</strong></td>
                            <td style="padding: 6px 0; color: #ffffff; font-weight: bold;">${guestCount} ${guestCount === 1 ? 'Guest' : 'Guests'}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #9ca3af;"><strong>Payment / Fee:</strong></td>
                            <td style="padding: 6px 0; color: #ffd875; font-weight: bold;">${escHtml(methodLabel)} &bull; ${escHtml(amountDisplay)}</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: #9ca3af;"><strong>Approval Date:</strong></td>
                            <td style="padding: 6px 0; color: #d1d5db;">${escHtml(confirmedDateStr)}</td>
                        </tr>
                    </table>
                </div>

                <div style="background: rgba(212, 175, 55, 0.06); border: 1px solid rgba(212, 175, 55, 0.3); border-radius: 8px; padding: 20px; margin: 20px 0;">
                    <h4 style="color: #ffd875; margin: 0 0 8px 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Estate Location &amp; Gate Access Guidance</h4>
                    <p style="font-size: 13px; color: #ffffff; margin: 0 0 6px 0;">
                        <strong>Address:</strong> Gannilawaththa, Wellawela, Ettampitiya 90140, Badulla District, Central Highlands, Sri Lanka
                    </p>
                    <p style="font-size: 12px; color: #d1d5db; margin: 0; line-height: 1.6;">
                        &bull; <strong>Arrival Time:</strong> Please arrive 10–15 minutes prior to your scheduled time slot.<br>
                        &bull; <strong>Gate Check:</strong> Present the attached PDF Gate Pass or state Gate Pass Reference <strong style="color:#ffd875;">${safeId}</strong> at the security lodge.<br>
                        &bull; <strong>Attire:</strong> Comfortable footwear suitable for plantation terrain and a light layer for highland mountain breeze.
                    </p>
                </div>

                <div style="margin: 25px 0; padding: 22px 18px; border: 1px dashed rgba(212,175,55,0.45); border-radius: 8px; text-align: center; background: rgba(0,0,0,0.4);">
                    <div style="font-size: 10px; text-transform: uppercase; letter-spacing: 2px; color: #ffd875; margin-bottom: 6px; font-weight: bold;">
                        Official Gate Pass Authorization &bull; Executive Sign-Off
                    </div>
                    <p style="font-size: 12px; color: #d1d5db; margin: 0 0 10px 0; font-style: italic;">
                        "We look forward to personally welcoming you to our highland sanctuary and sharing the living heritage of Ceylon arbor tea."
                    </p>
                    <div style="border-top: 1px solid rgba(212,175,55,0.35); width: 240px; margin: 6px auto; padding-top: 5px;">
                        <div style="font-size: 14px; font-weight: bold; color: #ffffff; letter-spacing: 0.5px;">A.M. Prasanga Ajith Kumara</div>
                        <div style="font-size: 11px; color: #d4af37; font-weight: 600;">Owner &amp; Founder &bull; Managing Director &amp; CEO</div>
                        <div style="font-size: 10px; color: #9ca3af;">Rock One Wild Tea Estate (Pvt) Ltd</div>
                    </div>
                </div>

                <div style="text-align: center; margin: 30px 0 10px 0;">
                    <a href="https://wa.me/94773209950?text=Hello%20Rock%20One%20Wild%20Tea%2C%20I%20have%20Gate%20Pass%20${encodeURIComponent(booking.id)}%20for%20${encodeURIComponent(tourDate)}." style="background: #25D366; color: #ffffff; text-decoration: none; padding: 14px 28px; border-radius: 25px; font-weight: bold; font-size: 14px; display: inline-block;">
                        Contact Concierge on WhatsApp (+94 77 320 9950)
                    </a>
                </div>

                <div style="text-align: center; padding-top: 25px; border-top: 1px solid rgba(255, 255, 255, 0.1); color: #888; font-size: 11px; line-height: 1.6;">
                    <p style="color: #d4af37; font-weight: bold; margin-bottom: 4px;">ROCK ONE WILD TEA ESTATE</p>
                    <p>Gannilawaththa, Wellawela, Ettampitiya 90140, Badulla District, Sri Lanka<br>Direct Voice Hotline: +94 76 789 7817 &bull; Direct WhatsApp Concierge: +94 77 320 9950</p>
                </div>
            </div>
        `
    }, 'Customer Step 2 tour Gate Pass');

    if (res.sent) console.log('🌿 [Email Service] Official Gate Pass emailed to guest:', guestEmail, pdfAttached ? '(PDF Gate Pass attached)' : '');
    return {
        success: res.sent,
        customerEmailSent: res.sent,
        pdfAttached,
        customerEmailError: res.error,
        needsDomainVerification: res.needsDomainVerification,
        customerEmail: res.data
    };
}

/**
 * Backward compatibility: Send Factory Tour Booking Confirmation
 */
async function sendTourConfirmationEmails(booking) {
    const adminRes = await sendTourDepositReceivedAdminAlert(booking);
    // If the booking is already confirmed, also send Gate Pass
    let custRes = null;
    if (booking.status === 'confirmed' || booking.status === 'Paid & Confirmed') {
        custRes = await sendTourGatePassEmail(booking);
    }
    return { success: true, results: { adminEmail: adminRes, customerEmail: custRes } };
}

/**
 * Send User / Staff Account Activation & Credentials Email
 */
async function sendUserAccountWelcomeEmail({ email, full_name, role, password, origin = 'http://localhost:3000' }) {
    if (!resend) {
        console.log('🌿 [Email Service] RESEND_API_KEY not set. User account creation logged:', email);
        return { success: false, reason: 'RESEND_API_KEY not configured' };
    }

    const roleLabels = {
        admin: 'Super Administrator',
        manager: 'Estate General Manager',
        concierge: 'Concierge Desk Officer',
        sommelier: 'Master Tea Sommelier & Tour Host',
        staff: 'Estate Operations Staff',
        patron: 'VIP Collector & Patron'
    };
    const roleLabel = roleLabels[role] || (role ? role.toUpperCase() : 'Staff Member');

    try {
        const welcomeEmail = await resend.emails.send({
            from: SENDER_EMAIL,
            to: email,
            subject: `[Rock One Wild Tea] Your System Account Credentials & Portal Access`,
            html: `
                <div style="background-color: #040e08; font-family: 'Helvetica Neue', Arial, sans-serif; color: #f5f5f5; padding: 40px 20px; max-width: 620px; margin: 0 auto; border-radius: 12px; border: 1px solid #d4af37;">
                    <!-- Header -->
                    <div style="text-align: center; padding-bottom: 25px; border-bottom: 1px solid rgba(212, 175, 55, 0.3);">
                        <span style="color: #d4af37; font-size: 11px; text-transform: uppercase; letter-spacing: 3px; font-weight: bold;">Rock One Wild Tea Estate &bull; Staff Console</span>
                        <h1 style="color: #ffffff; font-size: 24px; margin: 10px 0 0 0; font-family: Georgia, serif;">System Account Provisioned</h1>
                        <p style="color: #86efac; font-size: 13px; margin: 5px 0 0 0;">Authorized Role: <strong style="color:#ffd875;">${roleLabel}</strong></p>
                    </div>

                    <!-- Greeting -->
                    <div style="padding: 25px 5px 15px 5px;">
                        <p style="font-size: 16px; color: #ffffff; line-height: 1.6; margin-top: 0;">Dear <strong>${full_name}</strong>,</p>
                        <p style="font-size: 14px; color: #d1d5db; line-height: 1.8;">
                            A new system account has been created for you at <strong>Rock One Wild Tea Estate</strong>. You have been granted access privileges to manage reservations, customer inquiries, and estate operations.
                        </p>
                    </div>

                    <!-- Credentials Card -->
                    <div style="background: rgba(255, 255, 255, 0.04); border-radius: 8px; padding: 22px; margin: 20px 0; border: 1px solid rgba(212, 175, 55, 0.35);">
                        <h3 style="color: #d4af37; font-size: 13px; margin-top: 0; text-transform: uppercase; letter-spacing: 1.5px; border-bottom: 1px solid rgba(212,175,55,0.2); padding-bottom: 8px;">Login Credentials</h3>
                        <table style="width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 14px;">
                            <tr>
                                <td style="padding: 8px 0; color: #9ca3af; width: 38%;"><strong>Login Email ID:</strong></td>
                                <td style="padding: 8px 0; color: #ffffff; font-weight: bold; font-family: monospace; font-size: 15px;">${email}</td>
                            </tr>
                            <tr>
                                <td style="padding: 8px 0; color: #9ca3af;"><strong>Assigned Role:</strong></td>
                                <td style="padding: 8px 0;"><span style="background: rgba(212,175,55,0.2); color: #ffd875; padding: 3px 10px; border-radius: 12px; font-size: 12px; font-weight: bold;">${roleLabel}</span></td>
                            </tr>
                            ${password ? `
                            <tr>
                                <td style="padding: 8px 0; color: #9ca3af;"><strong>Access Password:</strong></td>
                                <td style="padding: 8px 0; color: #4ade80; font-family: monospace; font-size: 16px; font-weight: bold;">${password}</td>
                            </tr>
                            ` : ''}
                            <tr>
                                <td style="padding: 8px 0; color: #9ca3af;"><strong>Portal URL:</strong></td>
                                <td style="padding: 8px 0;"><a href="${origin}" style="color: #86efac; text-decoration: underline;">${origin}</a></td>
                            </tr>
                        </table>
                    </div>

                    <!-- Security Advisory -->
                    <div style="background: rgba(4, 28, 14, 0.9); border-left: 3px solid #d4af37; padding: 14px 18px; margin: 20px 0; border-radius: 4px;">
                        <h4 style="color: #d4af37; margin: 0 0 6px 0; font-size: 12px; text-transform: uppercase;">Security Notice:</h4>
                        <p style="color: #f3f4f6; font-size: 13px; margin: 0; line-height: 1.6;">
                            Please log in and update your password immediately after initial access. Do not share these credentials with unauthorized personnel.
                        </p>
                    </div>

                    <!-- Action Button -->
                    <div style="text-align: center; margin: 30px 0 10px 0;">
                        <a href="${origin}" style="background: #d4af37; color: #040a06; text-decoration: none; padding: 14px 28px; border-radius: 25px; font-weight: bold; font-size: 14px; display: inline-block; box-shadow: 0 4px 15px rgba(212,175,55,0.35);">
                            Log In to Admin Console &rarr;
                        </a>
                    </div>

                    <!-- Footer -->
                    <div style="text-align: center; padding-top: 25px; border-top: 1px solid rgba(255, 255, 255, 0.1); color: #888; font-size: 11px; line-height: 1.6;">
                        <p style="color: #d4af37; font-weight: bold; margin-bottom: 4px;">ROCK ONE WILD TEA ESTATE</p>
                        <p>Highland Sanctuary &bull; Ettampitiya 90140, Sri Lanka &bull; Concierge Desk: +94 77 320 9950</p>
                    </div>
                </div>
            `
        });
        console.log('🌿 [Email Service] User welcome credentials email dispatched to:', email);
        return { success: true, welcomeEmail };
    } catch (err) {
        console.warn('Notice on user welcome email delivery:', err.message);
        return { success: false, error: err.message };
    }
}

module.exports = {
    sendInquiryEmails,
    sendOrderPlacedEmails,
    sendOrderPaymentConfirmedEmail,
    sendOrderPackingEmail,
    sendOrderDispatchedEmail,
    sendOrderDeliveredEmail,
    sendOrderFulfillmentEmail,
    sendOrderConfirmationEmails,
    sendTourDepositReceivedAdminAlert,
    sendTourPlacedCustomerEmail,
    sendTourGatePassEmail,
    sendTourConfirmationEmails,
    buildTourGatePassPdfBuffer,
    sendUserAccountWelcomeEmail
};

