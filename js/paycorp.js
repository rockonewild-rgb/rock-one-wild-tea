/**
 * Commercial Bank PLC (Bancstac Paycenter Web 4.0 / Paycorp) Frontend Checkout Manager
 * Provides a unified PCI-compliant Card Payment UI across Cart, Quick Checkout,
 * Collector Box Checkout, and Track Order Settlement without ever touching raw card data.
 */
(function(window) {
    'use strict';

    const LKR_RATE = 305;
    const TERMS_VERSION = '2026-12-17';
    const TERMS_LAST_UPDATED = '17 December 2026';
    let configCache = null;
    const consentStateMap = new Map();

    function esc(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function getFullTermsHtml() {
        return `
            <div style="font-size:0.84rem; line-height:1.65; color:#1f2937;">
                <p style="margin:0 0 0.75rem 0;"><strong>TERMS &amp; CONDITIONS</strong><br>
                <strong>Rock One Wild Tea (Pvt) Ltd</strong> &bull; Last Updated: ${TERMS_LAST_UPDATED}</p>
                <p style="margin:0 0 0.85rem 0;">Welcome to Rock One Wild Tea. By purchasing products through our website (<a href="https://www.rockonewild.com/" target="_blank" rel="noopener noreferrer" style="color:#9a7012; font-weight:600;">www.rockonewild.com</a>), you agree to the following Terms &amp; Conditions.</p>

                <h5 style="margin:0.85rem 0 0.25rem 0; font-size:0.9rem; color:#111827;">1. Products</h5>
                <p style="margin:0 0 0.5rem 0;">Rock One Wild Tea specializes in handcrafted premium Ceylon Black Tea produced in Sri Lanka. Our tea is made in small batches using carefully selected tea leaves. As our products are handcrafted, slight natural variations in appearance, aroma, and taste may occur between batches. These variations are part of the unique character of artisan tea production.</p>

                <h5 style="margin:0.85rem 0 0.25rem 0; font-size:0.9rem; color:#111827;">2. Prices &amp; Payments</h5>
                <ul style="margin:0 0 0.5rem 1.15rem; padding:0;">
                    <li>All product prices are displayed on our website in the currency specified at checkout.</li>
                    <li>We accept eligible debit and credit card payments through our authorized payment gateway.</li>
                    <li>By proceeding with payment, you confirm that you are authorized to use the card provided.</li>
                    <li>All payments must be successfully completed before an order is processed.</li>
                    <li>Your bank or card issuer may apply additional currency conversion fees or international transaction charges.</li>
                    <li>Rock One Wild Tea does not collect or store your complete card details. Card transactions are processed securely through the authorized payment gateway.</li>
                </ul>

                <h5 style="margin:0.85rem 0 0.25rem 0; font-size:0.9rem; color:#111827;">3. Order Confirmation</h5>
                <ul style="margin:0 0 0.5rem 1.15rem; padding:0;">
                    <li>An order is considered confirmed once payment has been successfully authorized.</li>
                    <li>Customers will receive an order confirmation through the contact details provided.</li>
                    <li>We reserve the right to cancel an order in cases of suspected fraudulent transactions, incorrect pricing, or product unavailability. Any payment received for a cancelled order will be refunded through the appropriate payment channel.</li>
                </ul>

                <h5 style="margin:0.85rem 0 0.25rem 0; font-size:0.9rem; color:#111827;">4. Shipping &amp; Delivery</h5>
                <ul style="margin:0 0 0.5rem 1.15rem; padding:0;">
                    <li>Orders are prepared and dispatched from Sri Lanka.</li>
                    <li>Delivery times may vary depending on the destination, postal services, customs procedures, and other circumstances beyond our control.</li>
                    <li>International customers are responsible for any applicable customs duties, import taxes, or additional charges imposed by their destination country.</li>
                    <li>Customers must provide accurate shipping addresses and contact information.</li>
                    <li>Rock One Wild Tea cannot be held responsible for delays caused by postal services, customs authorities, or circumstances beyond our reasonable control.</li>
                </ul>

                <h5 style="margin:0.85rem 0 0.25rem 0; font-size:0.9rem; color:#111827;">5. Cancellations, Returns &amp; Refunds</h5>
                <ul style="margin:0 0 0.5rem 1.15rem; padding:0;">
                    <li>Customers should contact us as soon as possible if they wish to cancel an order.</li>
                    <li>Cancellation requests can only be accepted before the order has been dispatched.</li>
                    <li>Due to the nature of food products, we generally cannot accept returns of opened tea products.</li>
                    <li>If a product arrives damaged, incorrect, or defective, customers should contact us with photographs and order details within 48 hours of receiving the package.</li>
                    <li>Each case will be reviewed individually, and an appropriate replacement or refund will be arranged where applicable.</li>
                    <li>Approved refunds will be processed through the original payment method, subject to payment provider procedures.</li>
                </ul>

                <h5 style="margin:0.85rem 0 0.25rem 0; font-size:0.9rem; color:#111827;">6. Customer Responsibilities</h5>
                <p style="margin:0 0 0.25rem 0;">Customers agree to:</p>
                <ul style="margin:0 0 0.5rem 1.15rem; padding:0;">
                    <li>Provide accurate personal and delivery information.</li>
                    <li>Use valid and authorized payment methods.</li>
                    <li>Review their order details before completing payment.</li>
                    <li>Comply with the applicable laws and import regulations of their country.</li>
                </ul>

                <h5 style="margin:0.85rem 0 0.25rem 0; font-size:0.9rem; color:#111827;">7. Product Information</h5>
                <p style="margin:0 0 0.5rem 0;">We make every effort to ensure that product descriptions, images, prices, and other information on our website are accurate. However, slight variations in packaging and the natural characteristics of handcrafted tea may occur.</p>

                <h5 style="margin:0.85rem 0 0.25rem 0; font-size:0.9rem; color:#111827;">8. Privacy &amp; Security</h5>
                <p style="margin:0 0 0.5rem 0;">Customer information is handled responsibly and used for order processing, delivery, customer communication, and other legitimate business purposes. We take reasonable measures to protect customer information and support secure payment processing.</p>

                <h5 style="margin:0.85rem 0 0.25rem 0; font-size:0.9rem; color:#111827;">9. Limitation of Liability</h5>
                <p style="margin:0 0 0.5rem 0;">Rock One Wild Tea shall not be responsible for indirect losses, delivery interruptions, customs delays, or circumstances beyond our reasonable control. Nothing in these Terms &amp; Conditions excludes any rights or protections that customers are entitled to under applicable law.</p>

                <h5 style="margin:0.85rem 0 0.25rem 0; font-size:0.9rem; color:#111827;">10. Changes to Terms</h5>
                <p style="margin:0 0 0.5rem 0;">Rock One Wild Tea reserves the right to update these Terms &amp; Conditions when necessary. Updated terms will be published on our website.</p>

                <h5 style="margin:0.85rem 0 0.25rem 0; font-size:0.9rem; color:#111827;">11. Contact Information</h5>
                <p style="margin:0 0 0.65rem 0;">For questions regarding orders, payments, shipping, or these Terms &amp; Conditions, please contact us:<br>
                <strong>Rock One Wild Tea (Pvt) Ltd</strong> &bull; Sri Lanka &bull; Website: <a href="https://www.rockonewild.com/" target="_blank" rel="noopener noreferrer" style="color:#9a7012;">https://www.rockonewild.com/</a> &bull; Email: <a href="mailto:rockonewildtea@gmail.com" style="color:#9a7012;">rockonewildtea@gmail.com</a></p>

                <div style="background:#fdf8ea; border:1px solid #e5cf94; border-left:3px solid #9a7012; border-radius:8px; padding:0.65rem 0.85rem; font-weight:600; color:#111827;">
                    By selecting the checkbox and clicking &ldquo;Continue to Payment&rdquo;, you confirm that you have read, understood, and agreed to these Terms &amp; Conditions.
                </div>
            </div>
        `;
    }

    const TeaFactoryLegalConsent = {
        TERMS_VERSION,
        TERMS_LAST_UPDATED,

        renderConsentBlock({ prefix = 'cart', dark = false } = {}) {
            const bg = dark ? 'rgba(6, 18, 11, 0.78)' : '#fffdf8';
            const border = dark ? 'rgba(212, 175, 55, 0.4)' : '#e6d3a0';
            const textColor = dark ? '#f8fafc' : '#111827';
            const mutedColor = dark ? '#cbd5e1' : '#4b5563';
            const linkColor = dark ? '#f3d474' : '#8a620b';
            const btnBg = dark ? 'rgba(255,255,255,0.06)' : '#ffffff';
            const btnBorder = dark ? 'rgba(212,175,55,0.4)' : '#d1d5db';

            return `
                <div id="${prefix}-legal-consent-box" class="legal-consent-box" style="background:${bg}; border:1.5px solid ${border}; border-radius:10px; padding:0.95rem 1rem; margin:0.85rem 0;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.55rem; flex-wrap:wrap;">
                        <span style="font-size:0.7rem; font-weight:700; text-transform:uppercase; letter-spacing:1px; color:${linkColor};">
                            Terms &amp; Payment Consent Required
                        </span>
                        <span style="font-size:0.68rem; color:${mutedColor}; font-family:monospace;">
                            v${TERMS_VERSION}
                        </span>
                    </div>

                    <label for="${prefix}-terms-consent-checkbox" style="display:flex; align-items:flex-start; gap:0.65rem; cursor:pointer; margin:0; font-size:0.86rem; line-height:1.5; color:${textColor}; font-weight:500;">
                        <input type="checkbox" id="${prefix}-terms-consent-checkbox" autocomplete="off" required aria-required="true" aria-describedby="${prefix}-terms-consent-error" style="width:18px; height:18px; min-width:18px; margin-top:2px; accent-color:#15803d; cursor:pointer;">
                        <span>
                            I have read and agree to the <a href="/terms-and-conditions" target="_blank" rel="noopener noreferrer" style="color:${linkColor}; font-weight:700; text-decoration:underline;">Terms &amp; Conditions</a> and <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" style="color:${linkColor}; font-weight:700; text-decoration:underline;">Privacy Policy</a>.
                        </span>
                    </label>

                    <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap; margin-top:0.65rem; padding-left:1.75rem;">
                        <button type="button" id="${prefix}-toggle-inline-terms-btn" aria-expanded="false" aria-controls="${prefix}-inline-terms-reader" style="background:${btnBg}; border:1px solid ${btnBorder}; color:${linkColor}; border-radius:6px; padding:0.28rem 0.65rem; font-size:0.74rem; font-weight:600; cursor:pointer;">
                            Review Terms Here &darr;
                        </button>
                        <button type="button" id="${prefix}-open-terms-modal-btn" style="background:${btnBg}; border:1px solid ${btnBorder}; color:${textColor}; border-radius:6px; padding:0.28rem 0.65rem; font-size:0.74rem; font-weight:600; cursor:pointer;">
                            Open Reader Window
                        </button>
                        <a href="/terms-and-conditions" target="_blank" rel="noopener noreferrer" style="color:${linkColor}; font-size:0.74rem; font-weight:600; text-decoration:underline; padding:0.2rem 0.35rem;">
                            Full Page &#8599;
                        </a>
                        <button type="button" onclick="window.openCookiePolicyModal && window.openCookiePolicyModal()" style="background:none; border:none; color:${mutedColor}; font-size:0.72rem; text-decoration:underline; cursor:pointer; padding:0.2rem 0.25rem;">
                            Privacy Preferences
                        </button>
                    </div>

                    <div id="${prefix}-inline-terms-reader" style="display:none; margin-top:0.75rem; background:#ffffff; border:1px solid #dfd5bc; border-radius:8px; padding:0.85rem 1rem; max-height:240px; overflow-y:auto;">
                        ${getFullTermsHtml()}
                    </div>

                    <div id="${prefix}-terms-consent-error" role="alert" aria-live="polite" style="display:none; margin-top:0.6rem; padding:0.5rem 0.75rem; background:#fef2f2; border:1px solid #fca5a5; border-radius:6px; color:#b91c1c; font-size:0.78rem; font-weight:600;">
                        Please read and tick the checkbox above to agree to our Terms &amp; Conditions and Privacy Policy before continuing to payment.
                    </div>
                </div>
            `;
        },

        openTermsModal() {
            const existing = document.getElementById('legal-terms-reader-modal');
            if (existing) existing.remove();

            const modal = document.createElement('div');
            modal.id = 'legal-terms-reader-modal';
            modal.setAttribute('role', 'dialog');
            modal.setAttribute('aria-modal', 'true');
            modal.setAttribute('aria-labelledby', 'legal-terms-modal-title');
            modal.style.cssText = 'position:fixed; inset:0; background:rgba(3,12,7,0.86); backdrop-filter:blur(8px); z-index:100060; display:flex; align-items:center; justify-content:center; padding:1rem;';

            modal.innerHTML = `
                <div style="background:#ffffff; border:2px solid #d4af37; border-radius:14px; width:100%; max-width:720px; max-height:86vh; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 24px 60px rgba(0,0,0,0.45);">
                    <div style="background:linear-gradient(135deg, #0b2416 0%, #143524 100%); color:#ffffff; padding:1rem 1.25rem; display:flex; align-items:center; justify-content:space-between; border-bottom:1.5px solid #d4af37;">
                        <div>
                            <div style="font-size:0.68rem; text-transform:uppercase; letter-spacing:1.3px; color:#f1d279; font-weight:700;">Rock One Wild Tea (Pvt) Ltd</div>
                            <h3 id="legal-terms-modal-title" style="margin:2px 0 0 0; font-size:1.1rem; font-family:Georgia, serif; color:#ffffff;">Terms &amp; Conditions (v${TERMS_VERSION})</h3>
                        </div>
                        <button type="button" id="legal-terms-modal-close" aria-label="Close Terms reader" style="background:rgba(255,255,255,0.14); border:1px solid rgba(255,255,255,0.28); color:#ffffff; width:34px; height:34px; border-radius:50%; cursor:pointer; font-size:1.2rem; display:flex; align-items:center; justify-content:center;">&times;</button>
                    </div>
                    <div style="padding:1.25rem 1.4rem; overflow-y:auto; flex:1;">
                        ${getFullTermsHtml()}
                    </div>
                    <div style="padding:0.85rem 1.25rem; background:#faf8f4; border-top:1px solid #e6dfd1; display:flex; justify-content:space-between; align-items:center; gap:0.75rem; flex-wrap:wrap;">
                        <a href="/terms-and-conditions" target="_blank" rel="noopener noreferrer" style="color:#9a7012; font-size:0.82rem; font-weight:700; text-decoration:underline;">Open Full Standalone Page &#8599;</a>
                        <button type="button" id="legal-terms-modal-done" class="btn btn-primary" style="padding:0.5rem 1.15rem; font-size:0.84rem; font-weight:700;">Close Reader</button>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);
            const close = () => modal.remove();
            document.getElementById('legal-terms-modal-close')?.addEventListener('click', close);
            document.getElementById('legal-terms-modal-done')?.addEventListener('click', close);
            modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
        },

        bindConsentGate({ prefix = 'cart', getButtons = () => [], onChange = null } = {}) {
            const checkbox = document.getElementById(`${prefix}-terms-consent-checkbox`);
            const errBox = document.getElementById(`${prefix}-terms-consent-error`);
            const inlineBtn = document.getElementById(`${prefix}-toggle-inline-terms-btn`);
            const inlineReader = document.getElementById(`${prefix}-inline-terms-reader`);
            const modalBtn = document.getElementById(`${prefix}-open-terms-modal-btn`);

            if (checkbox) {
                checkbox.checked = false;
            }

            const syncButtons = () => {
                const accepted = Boolean(checkbox && checkbox.checked);
                const existing = consentStateMap.get(prefix) || {};
                const nextEntry = {
                    accepted,
                    termsVersion: TERMS_VERSION,
                    acceptedAt: accepted ? (existing.acceptedAt || new Date().toISOString()) : null,
                    getButtons
                };
                consentStateMap.set(prefix, nextEntry);

                if (accepted && errBox) {
                    errBox.style.display = 'none';
                }

                const buttons = typeof getButtons === 'function' ? (getButtons() || []) : [];
                buttons.forEach(btn => {
                    if (!btn) return;
                    btn.disabled = !accepted;
                    btn.setAttribute('aria-disabled', accepted ? 'false' : 'true');
                    btn.style.opacity = accepted ? '1' : '0.52';
                    btn.style.cursor = accepted ? 'pointer' : 'not-allowed';
                });

                if (typeof onChange === 'function') {
                    onChange(accepted, nextEntry);
                }
            };

            if (checkbox) {
                checkbox.addEventListener('change', syncButtons);
            }
            if (inlineBtn && inlineReader) {
                inlineBtn.addEventListener('click', () => {
                    const isOpen = inlineReader.style.display !== 'none';
                    inlineReader.style.display = isOpen ? 'none' : 'block';
                    inlineBtn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
                    inlineBtn.innerHTML = isOpen ? 'Review Terms Here &darr;' : 'Hide Terms &uarr;';
                });
            }
            if (modalBtn) {
                modalBtn.addEventListener('click', () => this.openTermsModal());
            }

            syncButtons();
            return syncButtons;
        },

        syncGate(prefix) {
            const entry = consentStateMap.get(prefix);
            const checkbox = document.getElementById(`${prefix}-terms-consent-checkbox`);
            const accepted = Boolean(checkbox && checkbox.checked);
            if (entry && typeof entry.getButtons === 'function') {
                const buttons = entry.getButtons() || [];
                buttons.forEach(btn => {
                    if (!btn) return;
                    btn.disabled = !accepted;
                    btn.setAttribute('aria-disabled', accepted ? 'false' : 'true');
                    btn.style.opacity = accepted ? '1' : '0.52';
                    btn.style.cursor = accepted ? 'pointer' : 'not-allowed';
                });
            }
        },

        getConsentState(prefix = 'cart') {
            const checkbox = document.getElementById(`${prefix}-terms-consent-checkbox`);
            const stored = consentStateMap.get(prefix);
            const accepted = Boolean(checkbox ? checkbox.checked : (stored && stored.accepted));
            return {
                termsAccepted: accepted,
                termsVersion: TERMS_VERSION,
                termsAcceptedAt: accepted ? ((stored && stored.acceptedAt) || new Date().toISOString()) : null
            };
        },

        validateOrAlert(prefix = 'cart') {
            const state = this.getConsentState(prefix);
            const errBox = document.getElementById(`${prefix}-terms-consent-error`);
            const box = document.getElementById(`${prefix}-legal-consent-box`);
            const checkbox = document.getElementById(`${prefix}-terms-consent-checkbox`);
            if (state.termsAccepted) {
                if (errBox) errBox.style.display = 'none';
                return { valid: true, ...state };
            }
            if (errBox) errBox.style.display = 'block';
            if (box && box.scrollIntoView) {
                box.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            if (checkbox && checkbox.focus) checkbox.focus();
            if (window.showToast) {
                window.showToast('Terms Consent Required', 'Please read and agree to the Terms & Conditions and Privacy Policy before continuing to payment.', 'warning');
            }
            return { valid: false, ...state };
        }
    };
    window.TeaFactoryLegalConsent = TeaFactoryLegalConsent;

    const TeaFactoryPaycorp = {
        async getConfig() {
            if (configCache) return configCache;
            try {
                const res = await fetch('/api/paycorp/config?_t=' + Date.now(), { cache: 'no-store' });
                const json = await res.json();
                configCache = json;
                return json;
            } catch (e) {
                return { success: false, configured: false, exchangeRateLkr: LKR_RATE };
            }
        },

        computeLkrSettlement(totalUsd, totalInCurrency, currencyCode) {
            const code = String(currencyCode || 'USD').toUpperCase();
            if (code === 'LKR' && Number(totalInCurrency) > 0) {
                return Math.round(Number(totalInCurrency));
            }
            return Math.max(2, Math.round((Number(totalUsd) || 0) * LKR_RATE));
        },

        resolveSettlement({ totalUsd = 0, totalInCurrency = 0, currencyCode = 'USD' } = {}) {
            const code = String(currencyCode || 'USD').toUpperCase();
            const isLkr = code === 'LKR';
            const usdVal = Number(totalUsd) > 0
                ? Number((Number(totalUsd)).toFixed(2))
                : (code === 'USD' && Number(totalInCurrency) > 0
                    ? Number((Number(totalInCurrency)).toFixed(2))
                    : Number(((Number(totalInCurrency) || 0) / LKR_RATE).toFixed(2)));
            const lkrVal = this.computeLkrSettlement(usdVal, totalInCurrency, code);

            if (isLkr) {
                return {
                    currency: 'LKR',
                    amountUsd: usdVal,
                    amountLkr: lkrVal,
                    amountMajor: lkrVal,
                    label: 'Bank Terminal Settlement (LKR):',
                    formatted: `Rs ${Math.max(0, Math.round(lkrVal)).toLocaleString()} LKR`
                };
            }
            return {
                currency: 'USD',
                amountUsd: usdVal,
                amountLkr: lkrVal,
                amountMajor: usdVal,
                label: 'Bank Terminal Settlement (USD):',
                formatted: `$${Math.max(0, usdVal).toFixed(2)} USD`
            };
        },

        updateCardPanelDisplay(prefix, { totalUsd = 0, totalInCurrency = 0, currencyCode = 'USD', formattedDisplay = '' } = {}) {
            const settlement = this.resolveSettlement({ totalUsd, totalInCurrency, currencyCode });
            const code = String(currencyCode || 'USD').toUpperCase();
            const orderDisp = formattedDisplay || (code === 'USD' ? `$${settlement.amountUsd.toFixed(2)} USD` : settlement.formatted);

            const amtEl = document.getElementById(`${prefix}-card-amount-display`);
            if (amtEl) {
                amtEl.textContent = (code === 'USD' || code === 'LKR') ? orderDisp : `${orderDisp} ($${settlement.amountUsd.toFixed(2)} USD)`;
            }
            const labelEl = document.getElementById(`${prefix}-card-settlement-label`);
            if (labelEl) {
                labelEl.textContent = settlement.label;
            }
            const settleEl = document.getElementById(`${prefix}-card-lkr-display`);
            if (settleEl) {
                settleEl.textContent = settlement.formatted;
            }
            const btnText = document.getElementById(`${prefix}-pay-card-btn-text`) || document.getElementById(`${prefix}-paycorp-btn-text`);
            if (btnText) {
                btnText.innerHTML = `Continue to Payment &bull; ${esc(orderDisp)}`;
            }
        },

        /**
         * Shared Commercial Bank Card Panel HTML renderer used across all checkout views
         */
        renderCardPanelHtml({
            prefix = 'cart',
            amountDisplay = '$0.00 USD',
            amountLkr = 0,
            amountUsd = 0,
            currencyCode = '',
            dark = false,
            buttonType = 'submit',
            buttonId = ''
        }) {
            const btnId = buttonId || `${prefix}-pay-card-btn`;
            const boxBg = dark ? 'rgba(6, 18, 11, 0.78)' : '#faf8f5';
            const textColor = dark ? '#ffffff' : '#111827';
            const mutedColor = dark ? '#cbd5e1' : '#4b5563';
            const rowBg = dark ? 'rgba(0,0,0,0.35)' : '#ffffff';
            const rowBorder = dark ? 'rgba(212,175,55,0.28)' : '#d1d5db';
            const inferredCode = currencyCode
                ? String(currencyCode).toUpperCase()
                : (/LKR|Rs/i.test(String(amountDisplay || '')) && Number(amountUsd) <= 0 ? 'LKR' : 'USD');
            const settlement = this.resolveSettlement({
                totalUsd: Number(amountUsd) > 0 ? Number(amountUsd) : (Number(amountLkr) > 0 && inferredCode !== 'LKR' ? Number(amountLkr) / LKR_RATE : 0),
                totalInCurrency: inferredCode === 'LKR' ? amountLkr : amountUsd,
                currencyCode: inferredCode
            });

            return `
                <div class="luxury-card-checkout-box" style="background: ${boxBg}; border: 1.5px solid #d4af37; border-radius: 10px; padding: 1.15rem;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; border-bottom: 1px solid rgba(212,175,55,0.2); padding-bottom: 0.6rem; flex-wrap: wrap; gap: 0.45rem;">
                        <div style="display: flex; align-items: center; gap: 0.5rem;">
                            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#16a34a" stroke-width="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>
                            <strong style="color: ${textColor}; font-size: 0.93rem;">Commercial Bank PLC &bull; Credit / Debit Card</strong>
                        </div>
                        <div class="card-brand-chips" style="display: flex; align-items: center; gap: 0.3rem;">
                            <span class="card-chip-badge visa-badge">VISA</span>
                            <span class="card-chip-badge mc-badge">MC</span>
                            <span class="card-chip-badge amex-badge">AMEX</span>
                            <span style="background: #dcfce7; color: #15803d; border: 1px solid #86efac; font-size: 0.62rem; font-weight: 800; padding: 0.12rem 0.45rem; border-radius: 4px; letter-spacing: 0.5px;">LIVE</span>
                        </div>
                    </div>

                    <p style="font-size: 0.8rem; line-height: 1.5; color: ${mutedColor}; margin: 0 0 0.85rem 0;">
                        Pay securely via <strong>Commercial Bank of Ceylon PLC</strong> encrypted card gateway (LKR &amp; USD). Your card details are entered directly inside the bank's PCI-DSS certified window and are never stored on our servers.
                    </p>

                    <div style="background: ${rowBg}; border: 1px solid ${rowBorder}; border-radius: 8px; padding: 0.65rem 0.85rem; margin-bottom: 0.85rem; display: flex; flex-direction: column; gap: 0.32rem;">
                        <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                            <span style="font-size: 0.76rem; color: ${mutedColor};">Order Total:</span>
                            <strong id="${prefix}-card-amount-display" style="font-size: 1.02rem; color: ${dark ? '#60a5fa' : '#1d4ed8'}; font-family: monospace;">${esc(amountDisplay)}</strong>
                        </div>
                        <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; flex-wrap: wrap; border-top: 1px dashed ${rowBorder}; padding-top: 0.3rem;">
                            <span id="${prefix}-card-settlement-label" style="font-size: 0.72rem; color: ${mutedColor};">${esc(settlement.label)}</span>
                            <strong id="${prefix}-card-lkr-display" style="font-size: 0.88rem; color: #16a34a; font-family: monospace;">${esc(settlement.formatted)}</strong>
                        </div>
                    </div>

                    <button type="${buttonType}" id="${btnId}" class="btn btn-primary" disabled aria-disabled="true" style="width: 100%; padding: 0.88rem 1.25rem; font-size: 0.94rem; font-weight: 700; border-radius: 8px; display: flex; align-items: center; justify-content: center; gap: 0.55rem; cursor: not-allowed; opacity: 0.52; box-shadow: 0 4px 14px rgba(20,83,45,0.28); background: linear-gradient(135deg, #14532d 0%, #15803d 100%); border: 1px solid #15803d; color: #ffffff;">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                        <span id="${btnId}-text">Continue to Payment &bull; ${esc(amountDisplay)}</span>
                    </button>

                    <div style="display: flex; align-items: center; justify-content: center; gap: 0.45rem; font-size: 0.7rem; color: ${mutedColor}; margin-top: 0.65rem; text-align: center;">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#16a34a" stroke-width="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                        <span>Commercial Bank PLC &bull; 256-Bit SSL &bull; 3D Secure Ready</span>
                    </div>
                </div>
            `;
        },

        closeModal() {
            const modal = document.getElementById('paycorp-gateway-modal');
            if (modal) modal.remove();
            if (this._activeMsgListener) {
                window.removeEventListener('message', this._activeMsgListener);
                this._activeMsgListener = null;
            }
        },

        /**
         * Initialize Commercial Bank PAYMENT_INIT on server and launch secure Bank Iframe / Redirect Modal
         */
        async startCheckout({
            orderPayload,
            boxNumber = null,
            contextType = 'order',
            consentPrefix = '',
            termsAccepted,
            termsVersion,
            termsAcceptedAt,
            onApproved,
            onDeclined,
            onError
        }) {
            try {
                const resolvedPrefix = consentPrefix || (contextType === 'order' ? 'order-detail' : contextType);
                const liveConsent = TeaFactoryLegalConsent.getConsentState(resolvedPrefix);
                const accepted = termsAccepted === true || (termsAccepted === undefined && liveConsent.termsAccepted === true);
                const version = String(termsVersion || liveConsent.termsVersion || TERMS_VERSION).trim();
                const acceptedAt = termsAcceptedAt || liveConsent.termsAcceptedAt || new Date().toISOString();

                if (!accepted || !version) {
                    TeaFactoryLegalConsent.validateOrAlert(resolvedPrefix);
                    const err = new Error('Please read and agree to the Terms & Conditions and Privacy Policy before continuing to payment.');
                    if (typeof onError === 'function') onError(err);
                    return;
                }

                try {
                    sessionStorage.setItem('paycorp_pending_context', JSON.stringify({
                        orderId: orderPayload && orderPayload.id,
                        contextType,
                        boxNumber
                    }));
                } catch (_) {}

                const res = await fetch('/api/paycorp/init', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    cache: 'no-store',
                    body: JSON.stringify({
                        order: orderPayload,
                        boxNumber,
                        termsAccepted: true,
                        termsVersion: version,
                        termsAcceptedAt: acceptedAt
                    })
                });
                const initData = await res.json();

                if (!res.ok || !initData || !initData.success || !initData.paymentPageUrl) {
                    const errMsg = (initData && initData.error) || 'Could not start Commercial Bank card session.';
                    if (window.showToast) window.showToast('Gateway Error', errMsg, 'error');
                    if (typeof onError === 'function') onError(new Error(errMsg));
                    return;
                }

                try {
                    sessionStorage.setItem('paycorp_pending_context', JSON.stringify({
                        orderId: orderPayload && orderPayload.id,
                        contextType,
                        boxNumber,
                        currency: initData.currency,
                        clientId: initData.clientId
                    }));
                } catch (_) {}

                this.openPaymentModal(initData, {
                    contextType,
                    onApproved,
                    onDeclined
                });
            } catch (err) {
                if (window.showToast) window.showToast('Connection Error', err.message || 'Unable to reach Commercial Bank.', 'error');
                if (typeof onError === 'function') onError(err);
            }
        },

        openPaymentModal(initData, { contextType = 'order', onApproved, onDeclined }) {
            this.closeModal();
            this._lastOnDeclined = typeof onDeclined === 'function' ? onDeclined : null;

            const modal = document.createElement('div');
            modal.id = 'paycorp-gateway-modal';
            modal.style.cssText = 'position:fixed; inset:0; background:rgba(3,12,7,0.88); backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); z-index:100050; display:flex; align-items:center; justify-content:center; padding:1rem;';

            const curr = String(initData.currency || 'LKR').toUpperCase();
            const settledFormatted = curr === 'USD'
                ? `$${Number(initData.amountUsd || initData.amountMajor || (Number(initData.amountCents || 0) / 100)).toFixed(2)} USD`
                : `Rs ${Math.round(Number(initData.amountLkr || initData.amountMajor || (Number(initData.amountCents || 0) / 100))).toLocaleString()} LKR`;

            // Commercial Bank (Paycorp) restricts iframe embedding via CSP frame-ancestors,
            // so we transition cleanly in the top-level browser window to their hosted 3DS page.
            modal.innerHTML = `
                <div style="background:#ffffff; border:2px solid #d4af37; border-radius:16px; width:100%; max-width:460px; overflow:hidden; box-shadow:0 28px 70px rgba(0,0,0,0.45); text-align:center;">
                    <div style="background:linear-gradient(135deg, #0b2416 0%, #143524 100%); color:#ffffff; padding:1rem 1.25rem; display:flex; align-items:center; justify-content:space-between; gap:0.75rem; border-bottom:1.5px solid #d4af37; text-align:left;">
                        <div>
                            <span style="font-size:0.68rem; text-transform:uppercase; letter-spacing:1.4px; color:#f1d279; font-weight:700;">Commercial Bank PLC &bull; Secure Card Checkout (${esc(curr)})</span>
                            <div style="font-size:0.92rem; font-weight:700; margin-top:2px;">
                                Order ${esc(initData.orderId)} &bull; <span style="color:#86efac;">${esc(settledFormatted)}</span>
                            </div>
                        </div>
                        <button type="button" id="paycorp-modal-close" aria-label="Cancel redirect" style="background:rgba(255,255,255,0.12); border:1px solid rgba(255,255,255,0.25); color:#ffffff; width:32px; height:32px; border-radius:50%; cursor:pointer; font-size:1.15rem; display:flex; align-items:center; justify-content:center;">&times;</button>
                    </div>

                    <div style="padding:1.75rem 1.4rem;">
                        <div style="width:52px; height:52px; border-radius:50%; background:#f0fdf4; border:1.5px solid #86efac; display:flex; align-items:center; justify-content:center; margin:0 auto 1rem auto; color:#15803d;">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                        </div>
                        <h3 style="margin:0 0 0.5rem 0; font-size:1.15rem; color:#111827; font-family:Georgia, serif;">Transferring to Commercial Bank</h3>
                        <p style="margin:0 0 1.25rem 0; font-size:0.84rem; color:#4b5563; line-height:1.5;">
                            Opening Commercial Bank of Ceylon PLC&rsquo;s 256-bit SSL &amp; 3D Secure payment page. Please do not refresh until redirected.
                        </p>

                        <a id="paycorp-direct-redirect-link" href="${esc(initData.paymentPageUrl)}" class="btn btn-primary" style="display:inline-flex; align-items:center; justify-content:center; gap:0.5rem; width:100%; padding:0.85rem 1.2rem; background:linear-gradient(135deg, #14532d 0%, #15803d 100%); border:1px solid #15803d; color:#ffffff; font-weight:700; font-size:0.92rem; border-radius:8px; text-decoration:none; box-sizing:border-box;">
                            <span>Proceed to Bank Card Page &rarr;</span>
                        </a>

                        <div style="margin-top:0.85rem; font-size:0.72rem; color:#6b7280;">
                            You will be returned automatically after completing card verification.
                        </div>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);

            let cancelled = false;
            const redirectTimer = setTimeout(() => {
                if (!cancelled) {
                    window.location.assign(initData.paymentPageUrl);
                }
            }, 250);

            document.getElementById('paycorp-modal-close')?.addEventListener('click', () => {
                cancelled = true;
                clearTimeout(redirectTimer);
                this.closeModal();
                if (typeof onDeclined === 'function') {
                    onDeclined({ approved: false, cancelled: true, responseText: 'Payment window closed.' });
                }
            });
        },

        /**
         * Handle return from Top-Level Full-Page Bank Redirect (/?paycorp_reqid=...)
         */
        async handleRedirectReturn() {
            try {
                const params = new URLSearchParams(window.location.search || '');
                const reqid = params.get('paycorp_reqid');
                const statusParam = params.get('paycorp_status');
                const orderParam = params.get('paycorp_order');
                const clientParam = params.get('paycorp_client');
                const currParam = params.get('paycorp_curr');
                if (!reqid && !statusParam) return;

                const cleanUrl = window.location.origin + window.location.pathname + (window.location.hash || '');
                window.history.replaceState({}, document.title, cleanUrl);

                let ctx = {};
                try {
                    ctx = JSON.parse(sessionStorage.getItem('paycorp_pending_context') || '{}') || {};
                    sessionStorage.removeItem('paycorp_pending_context');
                } catch (_) {}

                if (reqid) {
                    const res = await fetch('/api/paycorp/complete', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        cache: 'no-store',
                        body: JSON.stringify({
                            reqid,
                            orderId: orderParam || ctx.orderId,
                            clientId: clientParam || ctx.clientId || '',
                            currency: currParam || ctx.currency || ''
                        })
                    });
                    const result = await res.json();
                    if (result && result.approved) {
                        const targetOrderId = result.orderId || orderParam || ctx.orderId;
                        if (window.TeaFactoryStore && typeof window.TeaFactoryStore.markOrderPaidByCard === 'function') {
                            window.TeaFactoryStore.markOrderPaidByCard(targetOrderId, result, {
                                clearCart: ctx.contextType === 'cart'
                            });
                        }
                        if (typeof window.appUpdateCartBadges === 'function') {
                            window.appUpdateCartBadges();
                        }
                        if (window.TeaFactoryStore && typeof window.TeaFactoryStore.syncWithBackend === 'function') {
                            await window.TeaFactoryStore.syncWithBackend();
                            if (typeof window.TeaFactoryStore.markOrderPaidByCard === 'function') {
                                window.TeaFactoryStore.markOrderPaidByCard(targetOrderId, result, {
                                    clearCart: ctx.contextType === 'cart'
                                });
                            }
                        }
                        if (window.showToast) {
                            window.showToast('Payment Approved!', `Order ${targetOrderId} confirmed via Commercial Bank PLC.`, 'success', 6500);
                        }
                        if (typeof window.appSwitchTab === 'function') {
                            window.appSwitchTab('order');
                            setTimeout(() => {
                                if (typeof window.appOpenOrderById === 'function' && targetOrderId) {
                                    window.appOpenOrderById(targetOrderId);
                                }
                            }, 180);
                        }
                    } else if (window.showToast) {
                        window.showToast('Card Payment Not Approved', (result && result.responseText) || 'Card payment was not completed. Your cart items remain saved.', 'warning', 9000);
                    }
                } else if (statusParam === 'cancelled' && window.showToast) {
                    window.showToast('Payment Cancelled', 'Commercial Bank card payment was cancelled. Your order items remain saved.', 'info');
                }
            } catch (e) {
                console.warn('Paycorp return handling error:', e.message);
            }
        }
    };

    window.addEventListener('pageshow', (event) => {
        if (event.persisted || document.getElementById('paycorp-gateway-modal')) {
            TeaFactoryPaycorp.closeModal();
            if (typeof TeaFactoryPaycorp._lastOnDeclined === 'function') {
                const cb = TeaFactoryPaycorp._lastOnDeclined;
                TeaFactoryPaycorp._lastOnDeclined = null;
                cb({ approved: false, cancelled: true });
            }
        }
    });

    window.TeaFactoryPaycorp = TeaFactoryPaycorp;
})(window);
