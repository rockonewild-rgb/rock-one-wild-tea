const express = require('express');
const router = express.Router();
const { TERMS_VERSION, TERMS_LAST_UPDATED } = require('../services/consent');

function renderLegalShell({ title, eyebrow, heading, subtitle, bodyHtml }) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title} | Rock One Wild Tea (Pvt) Ltd</title>
    <link rel="icon" type="image/png" sizes="32x32" href="/images/favicon-32x32.png">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap">
    <style>
        :root {
            --bg-dark: #07130c;
            --surface-card: #ffffff;
            --ink-dark: #18201b;
            --ink-muted: #4b5563;
            --gold: #9a7012;
            --gold-bright: #d4af37;
            --border-soft: #e6dfd1;
        }
        * { box-sizing: border-box; }
        body {
            margin: 0;
            font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
            background: #f8f5ef;
            color: var(--ink-dark);
            line-height: 1.72;
        }
        .legal-topbar {
            background: linear-gradient(135deg, #07170e 0%, #102a1a 100%);
            color: #ffffff;
            border-bottom: 2px solid var(--gold-bright);
            padding: 1rem 1.5rem;
        }
        .legal-topbar-inner {
            max-width: 920px;
            margin: 0 auto;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 1rem;
            flex-wrap: wrap;
        }
        .legal-brand {
            display: inline-flex;
            align-items: center;
            gap: 0.75rem;
            color: #ffffff;
            text-decoration: none;
        }
        .legal-brand img {
            height: 38px;
            width: auto;
            object-fit: contain;
        }
        .legal-brand-title {
            font-family: 'Playfair Display', Georgia, serif;
            font-size: 1.05rem;
            font-weight: 700;
            letter-spacing: 0.8px;
            color: #f4df9a;
            display: block;
        }
        .legal-brand-sub {
            font-size: 0.72rem;
            color: #cbd5e1;
            display: block;
        }
        .legal-nav-links {
            display: flex;
            align-items: center;
            gap: 0.65rem;
            flex-wrap: wrap;
        }
        .legal-nav-btn {
            display: inline-flex;
            align-items: center;
            gap: 0.4rem;
            padding: 0.5rem 0.9rem;
            border-radius: 8px;
            font-size: 0.8rem;
            font-weight: 600;
            text-decoration: none;
            border: 1px solid rgba(212, 175, 55, 0.4);
            color: #f4df9a;
            background: rgba(255, 255, 255, 0.05);
            cursor: pointer;
        }
        .legal-nav-btn.primary {
            background: linear-gradient(135deg, #c69a24 0%, #9a7012 100%);
            color: #ffffff;
            border-color: transparent;
        }
        .legal-container {
            max-width: 920px;
            margin: 2rem auto 3.5rem auto;
            padding: 0 1.25rem;
        }
        .legal-card {
            background: var(--surface-card);
            border: 1px solid var(--border-soft);
            border-top: 4px solid var(--gold-bright);
            border-radius: 16px;
            padding: 2.25rem 2.25rem;
            box-shadow: 0 12px 32px rgba(24, 32, 27, 0.06);
        }
        .legal-eyebrow {
            font-size: 0.72rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 1.5px;
            color: var(--gold);
            margin-bottom: 0.4rem;
        }
        .legal-heading {
            font-family: 'Playfair Display', Georgia, serif;
            font-size: clamp(1.65rem, 3vw, 2.25rem);
            color: #111827;
            margin: 0 0 0.5rem 0;
            line-height: 1.2;
        }
        .legal-meta {
            display: flex;
            flex-wrap: wrap;
            gap: 0.75rem 1.5rem;
            font-size: 0.85rem;
            color: var(--ink-muted);
            padding-bottom: 1.25rem;
            margin-bottom: 1.5rem;
            border-bottom: 1px solid var(--border-soft);
        }
        .legal-meta strong { color: #111827; }
        .legal-section {
            margin-bottom: 1.5rem;
        }
        .legal-section h2 {
            font-family: 'Playfair Display', Georgia, serif;
            font-size: 1.18rem;
            color: #111827;
            margin: 0 0 0.45rem 0;
        }
        .legal-section p {
            margin: 0 0 0.65rem 0;
            color: #374151;
            font-size: 0.94rem;
        }
        .legal-section ul {
            margin: 0.35rem 0 0.65rem 1.25rem;
            padding: 0;
            color: #374151;
            font-size: 0.94rem;
        }
        .legal-section li {
            margin-bottom: 0.4rem;
        }
        .legal-consent-note {
            margin-top: 1.75rem;
            padding: 1rem 1.25rem;
            background: #fbf8ef;
            border: 1px solid #e6d3a0;
            border-left: 4px solid var(--gold);
            border-radius: 10px;
            font-size: 0.92rem;
            font-weight: 600;
            color: #18201b;
        }
        .legal-contact-card {
            background: #fafaf8;
            border: 1px solid var(--border-soft);
            border-radius: 10px;
            padding: 1rem 1.25rem;
            margin-top: 0.65rem;
            font-size: 0.92rem;
        }
        .legal-footer {
            max-width: 920px;
            margin: 0 auto 2.5rem auto;
            padding: 0 1.25rem;
            text-align: center;
            font-size: 0.8rem;
            color: var(--ink-muted);
        }
        @media (max-width: 640px) {
            .legal-card { padding: 1.5rem 1.2rem; }
        }
        @media print {
            .legal-nav-links { display: none; }
            body { background: #ffffff; }
            .legal-card { box-shadow: none; border-color: #d1d5db; }
        }
    </style>
</head>
<body>
    <header class="legal-topbar">
        <div class="legal-topbar-inner">
            <a href="/" class="legal-brand">
                <img src="/images/logo-gold.png" alt="Rock One Wild Tea Logo">
                <div>
                    <span class="legal-brand-title">ROCK ONE WILD TEA</span>
                    <span class="legal-brand-sub">Rock One Wild Tea (Pvt) Ltd &bull; Uva Highlands, Sri Lanka</span>
                </div>
            </a>
            <nav class="legal-nav-links" aria-label="Legal navigation">
                <a href="/terms-and-conditions" class="legal-nav-btn">Terms &amp; Conditions</a>
                <a href="/privacy-policy" class="legal-nav-btn">Privacy Policy</a>
                <a href="/" class="legal-nav-btn primary">&larr; Return to Storefront</a>
            </nav>
        </div>
    </header>

    <main class="legal-container">
        <article class="legal-card">
            <div class="legal-eyebrow">${eyebrow}</div>
            <h1 class="legal-heading">${heading}</h1>
            <div class="legal-meta">${subtitle}</div>
            ${bodyHtml}
        </article>
    </main>

    <footer class="legal-footer">
        &copy; 2026 Rock One Wild Tea (Pvt) Ltd &bull; Sri Lanka &bull; <a href="https://www.rockonewild.com/" style="color:#9a7012;">www.rockonewild.com</a> &bull; Document Version: ${TERMS_VERSION}
    </footer>
</body>
</html>`;
}

router.get('/terms-and-conditions', (req, res) => {
    const html = renderLegalShell({
        title: 'Terms & Conditions',
        eyebrow: 'Legal & Payment Compliance',
        heading: 'TERMS &amp; CONDITIONS',
        subtitle: `
            <span><strong>Rock One Wild Tea (Pvt) Ltd</strong></span>
            <span><strong>Last Updated:</strong> ${TERMS_LAST_UPDATED}</span>
            <span><strong>Version:</strong> ${TERMS_VERSION}</span>
        `,
        bodyHtml: `
            <p style="font-size: 0.96rem; color: #1f2937; margin-bottom: 1.5rem;">
                Welcome to Rock One Wild Tea. By purchasing products through our website (<a href="https://www.rockonewild.com/" style="color:#9a7012; font-weight:600;">www.rockonewild.com</a>), you agree to the following Terms &amp; Conditions.
            </p>

            <section class="legal-section">
                <h2>1. Products</h2>
                <p>Rock One Wild Tea specializes in handcrafted premium Ceylon Black Tea produced in Sri Lanka.</p>
                <p>Our tea is made in small batches using carefully selected tea leaves. As our products are handcrafted, slight natural variations in appearance, aroma, and taste may occur between batches. These variations are part of the unique character of artisan tea production.</p>
            </section>

            <section class="legal-section">
                <h2>2. Prices &amp; Payments</h2>
                <ul>
                    <li>All product prices are displayed on our website in the currency specified at checkout.</li>
                    <li>We accept eligible debit and credit card payments through our authorized payment gateway.</li>
                    <li>By proceeding with payment, you confirm that you are authorized to use the card provided.</li>
                    <li>All payments must be successfully completed before an order is processed.</li>
                    <li>Your bank or card issuer may apply additional currency conversion fees or international transaction charges.</li>
                    <li>Rock One Wild Tea does not collect or store your complete card details. Card transactions are processed securely through the authorized payment gateway.</li>
                </ul>
            </section>

            <section class="legal-section">
                <h2>3. Order Confirmation</h2>
                <ul>
                    <li>An order is considered confirmed once payment has been successfully authorized.</li>
                    <li>Customers will receive an order confirmation through the contact details provided.</li>
                    <li>We reserve the right to cancel an order in cases of suspected fraudulent transactions, incorrect pricing, or product unavailability. Any payment received for a cancelled order will be refunded through the appropriate payment channel.</li>
                </ul>
            </section>

            <section class="legal-section">
                <h2>4. Shipping &amp; Delivery</h2>
                <ul>
                    <li>Orders are prepared and dispatched from Sri Lanka.</li>
                    <li>Delivery times may vary depending on the destination, postal services, customs procedures, and other circumstances beyond our control.</li>
                    <li>International customers are responsible for any applicable customs duties, import taxes, or additional charges imposed by their destination country.</li>
                    <li>Customers must provide accurate shipping addresses and contact information.</li>
                    <li>Rock One Wild Tea cannot be held responsible for delays caused by postal services, customs authorities, or circumstances beyond our reasonable control.</li>
                </ul>
            </section>

            <section class="legal-section">
                <h2>5. Cancellations, Returns &amp; Refunds</h2>
                <ul>
                    <li>Customers should contact us as soon as possible if they wish to cancel an order.</li>
                    <li>Cancellation requests can only be accepted before the order has been dispatched.</li>
                    <li>Due to the nature of food products, we generally cannot accept returns of opened tea products.</li>
                    <li>If a product arrives damaged, incorrect, or defective, customers should contact us with photographs and order details within 48 hours of receiving the package.</li>
                    <li>Each case will be reviewed individually, and an appropriate replacement or refund will be arranged where applicable.</li>
                    <li>Approved refunds will be processed through the original payment method, subject to payment provider procedures.</li>
                </ul>
            </section>

            <section class="legal-section">
                <h2>6. Customer Responsibilities</h2>
                <p>Customers agree to:</p>
                <ul>
                    <li>Provide accurate personal and delivery information.</li>
                    <li>Use valid and authorized payment methods.</li>
                    <li>Review their order details before completing payment.</li>
                    <li>Comply with the applicable laws and import regulations of their country.</li>
                </ul>
            </section>

            <section class="legal-section">
                <h2>7. Product Information</h2>
                <p>We make every effort to ensure that product descriptions, images, prices, and other information on our website are accurate.</p>
                <p>However, slight variations in packaging and the natural characteristics of handcrafted tea may occur.</p>
            </section>

            <section class="legal-section">
                <h2>8. Privacy &amp; Security</h2>
                <p>Customer information is handled responsibly and used for order processing, delivery, customer communication, and other legitimate business purposes.</p>
                <p>We take reasonable measures to protect customer information and support secure payment processing. Please also review our <a href="/privacy-policy" style="color:#9a7012; font-weight:600;">Privacy Policy</a>.</p>
            </section>

            <section class="legal-section">
                <h2>9. Limitation of Liability</h2>
                <p>Rock One Wild Tea shall not be responsible for indirect losses, delivery interruptions, customs delays, or circumstances beyond our reasonable control.</p>
                <p>Nothing in these Terms &amp; Conditions excludes any rights or protections that customers are entitled to under applicable law.</p>
            </section>

            <section class="legal-section">
                <h2>10. Changes to Terms</h2>
                <p>Rock One Wild Tea reserves the right to update these Terms &amp; Conditions when necessary. Updated terms will be published on our website.</p>
            </section>

            <section class="legal-section">
                <h2>11. Contact Information</h2>
                <p>For questions regarding orders, payments, shipping, or these Terms &amp; Conditions, please contact us.</p>
                <div class="legal-contact-card">
                    <div><strong>Rock One Wild Tea (Pvt) Ltd</strong></div>
                    <div>Sri Lanka</div>
                    <div>Website: <a href="https://www.rockonewild.com/" style="color:#9a7012;">https://www.rockonewild.com/</a></div>
                    <div>Email: <a href="mailto:rockonewildtea@gmail.com" style="color:#9a7012;">rockonewildtea@gmail.com</a></div>
                </div>
            </section>

            <div class="legal-consent-note">
                By selecting the checkbox and clicking &ldquo;Continue to Payment&rdquo;, you confirm that you have read, understood, and agreed to these Terms &amp; Conditions.
            </div>
        `
    });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
});

router.get('/privacy-policy', (req, res) => {
    const html = renderLegalShell({
        title: 'Privacy Policy',
        eyebrow: 'Data Protection & Payment Security',
        heading: 'PRIVACY POLICY',
        subtitle: `
            <span><strong>Rock One Wild Tea (Pvt) Ltd</strong></span>
            <span><strong>Last Updated:</strong> ${TERMS_LAST_UPDATED}</span>
            <span><strong>Version:</strong> ${TERMS_VERSION}</span>
        `,
        bodyHtml: `
            <p style="font-size: 0.96rem; color: #1f2937; margin-bottom: 1.5rem;">
                At Rock One Wild Tea (Pvt) Ltd, we treat your personal information with care and transparency. This Privacy Policy describes how customer data is collected, used, and protected when you browse or purchase tea products on <a href="https://www.rockonewild.com/" style="color:#9a7012; font-weight:600;">www.rockonewild.com</a>.
            </p>

            <section class="legal-section">
                <h2>1. Information We Collect</h2>
                <ul>
                    <li><strong>Order &amp; Delivery Details:</strong> Name, email address, phone number, billing/shipping address, and order preferences required to fulfill and deliver your tea allocation.</li>
                    <li><strong>Consent &amp; Compliance Records:</strong> Order number, Terms &amp; Conditions version, acceptance timestamp, and technical session metadata recorded at checkout for payment gateway and dispute audit compliance.</li>
                    <li><strong>Payment Processing:</strong> Card payments are processed securely through Commercial Bank of Ceylon PLC&rsquo;s authorized payment gateway. Rock One Wild Tea does not collect or store complete card numbers or CVV codes.</li>
                </ul>
            </section>

            <section class="legal-section">
                <h2>2. How We Use Information</h2>
                <ul>
                    <li>Processing orders, payment verification, packaging, and courier dispatch from Sri Lanka.</li>
                    <li>Sending order confirmations, payment receipts, tracking numbers, and customer support responses.</li>
                    <li>Maintaining mandatory payment gateway compliance records and preventing fraudulent transactions.</li>
                </ul>
            </section>

            <section class="legal-section">
                <h2>3. Essential Storage &amp; Preferences</h2>
                <p>We use essential browser storage to preserve your shopping cart, preferred currency, and privacy settings. We do not sell customer personal information to third parties.</p>
            </section>

            <section class="legal-section">
                <h2>4. Contact &amp; Privacy Inquiries</h2>
                <div class="legal-contact-card">
                    <div><strong>Rock One Wild Tea (Pvt) Ltd</strong></div>
                    <div>Gannilawaththa, Wellawela, Ettampitiya 90140, Sri Lanka</div>
                    <div>Website: <a href="https://www.rockonewild.com/" style="color:#9a7012;">https://www.rockonewild.com/</a></div>
                    <div>Email: <a href="mailto:rockonewildtea@gmail.com" style="color:#9a7012;">rockonewildtea@gmail.com</a></div>
                </div>
            </section>
        `
    });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
});

module.exports = router;
