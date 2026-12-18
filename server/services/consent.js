const { db } = require('../db/database');
const { isTursoAvailable, executeTurso } = require('../db/turso');

const TERMS_VERSION = '2026-12-17';
const TERMS_LAST_UPDATED = '17 December 2026';

let consentSchemaReady = false;

function extractRequestMeta(req) {
    if (!req) {
        return { customerIp: '', userAgent: '' };
    }
    const headers = req.headers || {};
    const forwarded = String(headers['x-forwarded-for'] || headers['x-real-ip'] || '').split(',')[0].trim();
    const rawIp = forwarded || String(req.ip || (req.socket && req.socket.remoteAddress) || '').trim();
    const customerIp = rawIp.replace(/^::ffff:/, '').slice(0, 100);
    const userAgent = String(headers['user-agent'] || '').trim().slice(0, 400);
    return { customerIp, userAgent };
}

function validateCheckoutConsent(req, fallbackBody = null) {
    const body = (req && req.body && typeof req.body === 'object') ? req.body : (fallbackBody || {});
    const orderData = (body.order && typeof body.order === 'object') ? body.order : {};

    const rawAccepted = body.termsAccepted !== undefined
        ? body.termsAccepted
        : (body.terms_accepted !== undefined
            ? body.terms_accepted
            : (orderData.termsAccepted !== undefined ? orderData.termsAccepted : orderData.terms_accepted));

    const termsAccepted = rawAccepted === true || rawAccepted === 'true' || rawAccepted === 1 || rawAccepted === '1';

    const rawVersion = body.termsVersion !== undefined
        ? body.termsVersion
        : (body.terms_version !== undefined
            ? body.terms_version
            : (orderData.termsVersion !== undefined ? orderData.termsVersion : orderData.terms_version));

    const termsVersion = String(rawVersion || '').trim().slice(0, 40);

    const rawAcceptedAt = body.termsAcceptedAt || body.terms_accepted_at || orderData.termsAcceptedAt || orderData.terms_accepted_at;
    let acceptedAt = new Date().toISOString();
    if (rawAcceptedAt) {
        const parsed = new Date(rawAcceptedAt);
        if (!isNaN(parsed.getTime())) {
            acceptedAt = parsed.toISOString();
        }
    }

    if (!termsAccepted || !termsVersion) {
        return {
            valid: false,
            status: 400,
            error: 'You must read and agree to the Terms & Conditions and Privacy Policy before continuing to payment.'
        };
    }

    const { customerIp, userAgent } = extractRequestMeta(req);
    return {
        valid: true,
        termsAccepted: true,
        termsVersion,
        acceptedAt,
        customerIp,
        userAgent
    };
}

async function ensureConsentSchema() {
    if (consentSchemaReady) return;
    const ddl = `CREATE TABLE IF NOT EXISTS order_consents (
        order_number TEXT PRIMARY KEY,
        terms_accepted INTEGER NOT NULL DEFAULT 1,
        terms_version TEXT NOT NULL,
        terms_accepted_at TEXT NOT NULL,
        customer_ip TEXT,
        user_agent TEXT,
        checkout_channel TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`;

    if (isTursoAvailable()) {
        try { await executeTurso(ddl); } catch (_) {}
        for (const col of ['terms_accepted_at', 'terms_version', 'terms_accepted_ip', 'terms_user_agent']) {
            try { await executeTurso(`ALTER TABLE orders ADD COLUMN ${col} TEXT`); } catch (_) {}
        }
    }
    try { db.prepare(ddl).run(); } catch (_) {}
    for (const col of ['terms_accepted_at', 'terms_version', 'terms_accepted_ip', 'terms_user_agent']) {
        try { db.prepare(`ALTER TABLE orders ADD COLUMN ${col} TEXT`).run(); } catch (_) {}
    }
    consentSchemaReady = true;
}

/**
 * Persists an immutable consent audit record linked to the order number and mirrors
 * read-only consent columns onto the order row (without overwriting prior immutable record).
 */
async function recordOrderConsent({
    orderNumber,
    termsVersion = TERMS_VERSION,
    acceptedAt = new Date().toISOString(),
    customerIp = '',
    userAgent = '',
    checkoutChannel = 'checkout'
}) {
    const cleanOrderNo = String(orderNumber || '').trim();
    const cleanVersion = String(termsVersion || TERMS_VERSION).trim();
    const cleanAcceptedAt = String(acceptedAt || new Date().toISOString()).trim();
    if (!cleanOrderNo) return false;

    await ensureConsentSchema();

    if (isTursoAvailable()) {
        try {
            await executeTurso(`
                INSERT OR IGNORE INTO order_consents
                (order_number, terms_accepted, terms_version, terms_accepted_at, customer_ip, user_agent, checkout_channel)
                VALUES (?, 1, ?, ?, ?, ?, ?)
            `, [cleanOrderNo, cleanVersion, cleanAcceptedAt, customerIp, userAgent, checkoutChannel]);

            await executeTurso(`
                UPDATE orders
                SET terms_accepted_at = COALESCE(NULLIF(terms_accepted_at, ''), ?),
                    terms_version = COALESCE(NULLIF(terms_version, ''), ?),
                    terms_accepted_ip = COALESCE(NULLIF(terms_accepted_ip, ''), ?),
                    terms_user_agent = COALESCE(NULLIF(terms_user_agent, ''), ?)
                WHERE id = ?
            `, [cleanAcceptedAt, cleanVersion, customerIp, userAgent, cleanOrderNo]);
        } catch (err) {
            console.warn('⚠️ [Consent Turso] Persistence warning:', err.message);
        }
    }

    try {
        db.prepare(`
            INSERT OR IGNORE INTO order_consents
            (order_number, terms_accepted, terms_version, terms_accepted_at, customer_ip, user_agent, checkout_channel)
            VALUES (?, 1, ?, ?, ?, ?, ?)
        `).run(cleanOrderNo, cleanVersion, cleanAcceptedAt, customerIp, userAgent, checkoutChannel);

        db.prepare(`
            UPDATE orders
            SET terms_accepted_at = COALESCE(NULLIF(terms_accepted_at, ''), ?),
                terms_version = COALESCE(NULLIF(terms_version, ''), ?),
                terms_accepted_ip = COALESCE(NULLIF(terms_accepted_ip, ''), ?),
                terms_user_agent = COALESCE(NULLIF(terms_user_agent, ''), ?)
            WHERE id = ?
        `).run(cleanAcceptedAt, cleanVersion, customerIp, userAgent, cleanOrderNo);
    } catch (err) {
        console.warn('⚠️ [Consent SQLite] Persistence warning:', err.message);
    }

    return true;
}

module.exports = {
    TERMS_VERSION,
    TERMS_LAST_UPDATED,
    extractRequestMeta,
    validateCheckoutConsent,
    ensureConsentSchema,
    recordOrderConsent
};
