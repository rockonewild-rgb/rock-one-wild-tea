/**
 * Commercial Bank PLC (Bancstac Paycenter Web 4.0 / Paycorp) Payment Gateway Route
 * Handles server-side HMAC-SHA256 signing, PAYMENT_INIT, callback handling, PAYMENT_COMPLETE,
 * Turso Cloud & SQLite persistence, and 2-step customer confirmation emails.
 */

const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { db } = require('../db/database');
const { isTursoAvailable, queryTurso, executeTurso } = require('../db/turso');
const {
    sendOrderPlacedEmails,
    sendOrderPaymentConfirmedEmail,
    sendTourDepositReceivedAdminAlert,
    sendTourGatePassEmail
} = require('../services/email');
const { validateCheckoutConsent, recordOrderConsent, ensureConsentSchema } = require('../services/consent');
const {
    TOUR_EXPERIENCE_GONGFU,
    TOUR_EXPERIENCE_SPECIAL,
    GONGFU_PACKAGE_NAME,
    SPECIAL_PACKAGE_NAME,
    GONGFU_TOUR_SLOTS,
    SPECIAL_TOUR_SLOTS,
    getSriLankaTodayIso,
    isValidTourIsoDate,
    resolveTourExperienceType,
    normalizeTourSlotLabel,
    checkTourBookingConflict,
    withTourDateLock
} = require('../services/tourDateLock');

const LKR_EXCHANGE_RATE = 305;
const DEFAULT_PAYCORP_ENDPOINT = 'https://paycorp-cbc.prod.aws.paycorp.lk/rest/service/proxy';

function getPaycorpConfig() {
    const clientIdLkr = String(process.env.PAYCORP_CLIENT_ID_LKR || process.env.PAYCORP_CLIENT_ID || '').trim();
    const clientIdUsd = String(process.env.PAYCORP_CLIENT_ID_USD || process.env.PAYCORP_USD_CLIENT_ID || '14000345').trim();
    const defaultAuthToken = String(process.env.PAYCORP_AUTH_TOKEN || '').trim();
    const defaultHmacSecret = String(process.env.PAYCORP_HMAC_SECRET || '').trim();
    return {
        clientId: clientIdLkr,
        clientIdLkr,
        clientIdUsd,
        authToken: defaultAuthToken,
        hmacSecret: defaultHmacSecret,
        authTokenUsd: String(process.env.PAYCORP_USD_AUTH_TOKEN || defaultAuthToken).trim(),
        hmacSecretUsd: String(process.env.PAYCORP_USD_HMAC_SECRET || defaultHmacSecret).trim(),
        endpoint: String(process.env.PAYCORP_ENDPOINT || DEFAULT_PAYCORP_ENDPOINT).trim(),
        keyId: String(process.env.PAYCORP_KEY_ID || '').trim()
    };
}

function isPaycorpConfigured(cfg = getPaycorpConfig()) {
    return Boolean((cfg.clientIdLkr || cfg.clientIdUsd) && cfg.authToken && cfg.hmacSecret && cfg.endpoint);
}

function resolvePaycorpCredentialsForClient(cfg, clientId = '', currency = 'LKR') {
    const cleanClient = String(clientId || '').trim();
    const cleanCurr = String(currency || '').toUpperCase();
    const isUsd = (cfg.clientIdUsd && cleanClient === cfg.clientIdUsd) || (!cleanClient && cleanCurr === 'USD');
    if (isUsd && cfg.clientIdUsd) {
        return {
            clientId: cfg.clientIdUsd,
            authToken: cfg.authTokenUsd || cfg.authToken,
            hmacSecret: cfg.hmacSecretUsd || cfg.hmacSecret,
            currency: 'USD'
        };
    }
    return {
        clientId: cleanClient || cfg.clientIdLkr || cfg.clientIdUsd,
        authToken: cfg.authToken,
        hmacSecret: cfg.hmacSecret,
        currency: 'LKR'
    };
}

/**
 * Format timestamp as YYYY-MM-DD HH:mm:ss in Asia/Colombo (matching Bancstac PHP SDK date('Y-m-d H:i:s'))
 */
function formatPaycorpDate(date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Colombo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    }).formatToParts(date);
    const map = {};
    parts.forEach(p => { map[p.type] = p.value; });
    const hh = map.hour === '24' ? '00' : map.hour;
    return `${map.year}-${map.month}-${map.day} ${hh}:${map.minute}:${map.second}`;
}

/**
 * Compute lowercase hex HMAC-SHA256 signature over the exact raw JSON body
 */
function signPaycorpRequest(hmacSecret, rawJsonBody) {
    return crypto
        .createHmac('sha256', Buffer.from(hmacSecret, 'utf8'))
        .update(Buffer.from(rawJsonBody, 'utf8'))
        .digest('hex');
}

async function callPaycorpGateway(operation, requestData, authOverrides = {}) {
    const cfg = getPaycorpConfig();
    if (!isPaycorpConfigured(cfg)) {
        throw new Error('Commercial Bank (Paycorp) credentials are not configured on this server.');
    }

    const activeAuthToken = String(authOverrides.authToken || cfg.authToken || '').trim();
    const activeHmacSecret = String(authOverrides.hmacSecret || cfg.hmacSecret || '').trim();

    const payload = {
        version: '1.5',
        msgId: crypto.randomUUID().toUpperCase(),
        operation,
        requestDate: formatPaycorpDate(),
        validateOnly: false,
        requestData
    };

    const rawBody = JSON.stringify(payload);
    const hmac = signPaycorpRequest(activeHmacSecret, rawBody);

    const response = await fetch(cfg.endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'AUTHTOKEN': activeAuthToken,
            'HMAC': hmac,
            'Cache-Control': 'no-cache'
        },
        body: rawBody
    });

    const text = await response.text();
    let json = null;
    try {
        json = JSON.parse(text);
    } catch (_) {
        throw new Error(`Invalid response from Commercial Bank gateway (HTTP ${response.status}).`);
    }

    if (!response.ok || (json && json.error)) {
        const errMsg = (json && json.error && (json.error.text || json.error.code)) || `Gateway HTTP ${response.status}`;
        const err = new Error(errMsg);
        err.gatewayError = json && json.error ? json.error : { status: response.status, raw: text };
        throw err;
    }

    return json;
}

function getRequestOrigin(req) {
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
    const host = String(req.headers['x-forwarded-host'] || req.get('host') || 'www.rockonewild.com').split(',')[0].trim();
    return `${proto}://${host}`;
}

function resolvePaycorpSettlement({ totalUsd = 0, totalInCurrency = 0, currencyCode = 'USD', settlementCurrency = '' }, cfg = getPaycorpConfig()) {
    const code = String(currencyCode || 'USD').toUpperCase();
    const explicitTarget = String(settlementCurrency || '').toUpperCase();
    const usdNum = Math.max(0, Number(totalUsd) || 0);
    const currNum = Math.max(0, Number(totalInCurrency) || 0);

    let targetCurr = 'LKR';
    if (explicitTarget === 'USD' && cfg.clientIdUsd) {
        targetCurr = 'USD';
    } else if (explicitTarget === 'LKR' && cfg.clientIdLkr) {
        targetCurr = 'LKR';
    } else if (code !== 'LKR' && cfg.clientIdUsd) {
        targetCurr = 'USD';
    } else if (!cfg.clientIdLkr && cfg.clientIdUsd) {
        targetCurr = 'USD';
    }

    if (targetCurr === 'USD') {
        let amountUsd = 0;
        if (usdNum > 0) {
            amountUsd = Math.round(usdNum * 100) / 100;
        } else if (currNum > 0 && code === 'USD') {
            amountUsd = Math.round(currNum * 100) / 100;
        } else if (currNum > 0) {
            amountUsd = Math.round((currNum / LKR_EXCHANGE_RATE) * 100) / 100;
        }
        const amountCents = Math.round(amountUsd * 100);
        const amountLkr = Math.round(amountUsd * LKR_EXCHANGE_RATE);
        const creds = resolvePaycorpCredentialsForClient(cfg, cfg.clientIdUsd, 'USD');
        return {
            currency: 'USD',
            clientId: creds.clientId,
            authToken: creds.authToken,
            hmacSecret: creds.hmacSecret,
            amountMajor: amountUsd,
            amountUsd,
            amountLkr,
            amountCents,
            minCents: 100,
            minLabel: '$1.00 USD'
        };
    }

    let amountLkr = 0;
    if (code === 'LKR' && currNum > 0) {
        amountLkr = Math.round(currNum * 100) / 100;
    } else if (usdNum > 0) {
        amountLkr = Math.round(usdNum * LKR_EXCHANGE_RATE * 100) / 100;
    } else if (currNum > 0) {
        amountLkr = Math.round(currNum * 100) / 100;
    }

    if (amountLkr <= 0) {
        const creds = resolvePaycorpCredentialsForClient(cfg, cfg.clientIdLkr, 'LKR');
        return {
            currency: 'LKR',
            clientId: creds.clientId,
            authToken: creds.authToken,
            hmacSecret: creds.hmacSecret,
            amountMajor: 0,
            amountUsd: 0,
            amountLkr: 0,
            amountCents: 0,
            minCents: 200,
            minLabel: 'Rs 2.00 LKR'
        };
    }

    // Round to whole LKR (.00 minor units) so displayed LKR totals match Paycorp
    // and avoid fractional .99/.39 test-cents artifacts from USD/LKR shipping conversions.
    const wholeLkr = Math.max(2, Math.round(amountLkr));
    const amountCents = wholeLkr * 100;
    const creds = resolvePaycorpCredentialsForClient(cfg, cfg.clientIdLkr, 'LKR');
    return {
        currency: 'LKR',
        clientId: creds.clientId,
        authToken: creds.authToken,
        hmacSecret: creds.hmacSecret,
        amountMajor: wholeLkr,
        amountUsd: Number((wholeLkr / LKR_EXCHANGE_RATE).toFixed(2)),
        amountLkr: wholeLkr,
        amountCents,
        minCents: 200,
        minLabel: 'Rs 2.00 LKR'
    };
}

async function ensurePaycorpTable() {
    const ddl = `CREATE TABLE IF NOT EXISTS paycorp_sessions (
        reqid TEXT PRIMARY KEY,
        order_id TEXT NOT NULL,
        client_ref TEXT,
        client_id TEXT,
        amount_cents INTEGER NOT NULL,
        currency TEXT DEFAULT 'LKR',
        amount_usd REAL DEFAULT 0,
        customer_email TEXT,
        return_origin TEXT,
        status TEXT DEFAULT 'INITIATED',
        txn_reference TEXT,
        response_code TEXT,
        response_text TEXT,
        card_brand TEXT,
        card_masked TEXT,
        auth_code TEXT,
        result_json TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        completed_at TEXT,
        terms_accepted_at TEXT,
        terms_version TEXT
    )`;

    await ensureConsentSchema();

    if (isTursoAvailable()) {
        try { await executeTurso(ddl); } catch (_) {}
        try { await executeTurso(`ALTER TABLE paycorp_sessions ADD COLUMN client_id TEXT`); } catch (_) {}
        try { await executeTurso(`ALTER TABLE paycorp_sessions ADD COLUMN terms_accepted_at TEXT`); } catch (_) {}
        try { await executeTurso(`ALTER TABLE paycorp_sessions ADD COLUMN terms_version TEXT`); } catch (_) {}
        for (const colDef of [
            'slip_image TEXT',
            'validated_at TEXT',
            'validation_note TEXT',
            'total_price REAL DEFAULT 0',
            "currency_code TEXT DEFAULT 'USD'",
            'total_in_currency REAL DEFAULT 0',
            'package_name TEXT',
            "payment_method TEXT DEFAULT 'bank'"
        ]) {
            try { await executeTurso(`ALTER TABLE tour_bookings ADD COLUMN ${colDef}`); } catch (_) {}
        }
    }
    try { db.prepare(ddl).run(); } catch (_) {}
    try { db.prepare(`ALTER TABLE paycorp_sessions ADD COLUMN client_id TEXT`).run(); } catch (_) {}
    try { db.prepare(`ALTER TABLE paycorp_sessions ADD COLUMN terms_accepted_at TEXT`).run(); } catch (_) {}
    try { db.prepare(`ALTER TABLE paycorp_sessions ADD COLUMN terms_version TEXT`).run(); } catch (_) {}
    for (const colDef of [
        'slip_image TEXT',
        'validated_at TEXT',
        'validation_note TEXT',
        'total_price REAL DEFAULT 0',
        "currency_code TEXT DEFAULT 'USD'",
        'total_in_currency REAL DEFAULT 0',
        'package_name TEXT',
        "payment_method TEXT DEFAULT 'bank'"
    ]) {
        try { db.prepare(`ALTER TABLE tour_bookings ADD COLUMN ${colDef}`).run(); } catch (_) {}
    }
}

async function getSessionRecord(reqid) {
    if (!reqid) return null;
    if (isTursoAvailable()) {
        try {
            const rows = await queryTurso('SELECT * FROM paycorp_sessions WHERE reqid = ? LIMIT 1', [reqid]);
            if (Array.isArray(rows) && rows[0]) return rows[0];
        } catch (_) {}
    }
    try {
        return db.prepare('SELECT * FROM paycorp_sessions WHERE reqid = ? LIMIT 1').get(reqid) || null;
    } catch (_) {
        return null;
    }
}

async function getOrderAndItems(orderId) {
    let order = null;
    let items = [];
    if (!orderId) return { order: null, items: [] };

    if (isTursoAvailable()) {
        try {
            const oRows = await queryTurso('SELECT * FROM orders WHERE id = ? LIMIT 1', [orderId]);
            if (Array.isArray(oRows) && oRows[0]) order = oRows[0];
            const iRows = await queryTurso('SELECT * FROM order_items WHERE order_id = ?', [orderId]);
            if (Array.isArray(iRows)) items = iRows;
        } catch (_) {}
    }
    if (!order) {
        try {
            order = db.prepare('SELECT * FROM orders WHERE id = ? LIMIT 1').get(orderId) || null;
            if (order) {
                items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId) || [];
            }
        } catch (_) {}
    }
    return { order, items };
}

async function getTourBookingById(bookingId) {
    if (!bookingId) return null;
    if (isTursoAvailable()) {
        try {
            const rows = await queryTurso('SELECT * FROM tour_bookings WHERE id = ? LIMIT 1', [bookingId]);
            if (Array.isArray(rows) && rows[0]) return rows[0];
        } catch (_) {}
    }
    try {
        return db.prepare('SELECT * FROM tour_bookings WHERE id = ? LIMIT 1').get(bookingId) || null;
    } catch (_) {
        return null;
    }
}

async function hasTourDateConflict(tourDate, tourSlot = '', experienceType = '', packageName = '', excludeBookingId = '') {
    const cleanDate = String(tourDate || '').trim();
    if (!cleanDate || cleanDate === 'Daily') return null;
    let rows = [];
    if (isTursoAvailable()) {
        try {
            const tRows = await queryTurso('SELECT id, tour_date, time_slot, package_name, status FROM tour_bookings WHERE tour_date = ?', [cleanDate]);
            if (Array.isArray(tRows)) rows = tRows;
        } catch (_) {}
    }
    if (!rows.length) {
        try {
            rows = db.prepare('SELECT id, tour_date, time_slot, package_name, status FROM tour_bookings WHERE tour_date = ?').all(cleanDate) || [];
        } catch (_) {}
    }
    return checkTourBookingConflict({
        existingRows: rows,
        targetDate: cleanDate,
        targetSlot: tourSlot,
        targetExperienceType: experienceType,
        targetPackageName: packageName,
        excludeBookingId
    });
}

/**
 * Complete & reconcile a Paycorp transaction idempotently via PAYMENT_COMPLETE
 */
async function completePaycorpSession(reqid, hint = {}) {
    const cleanReqid = String(reqid || '').trim();
    if (!cleanReqid) {
        return { success: false, approved: false, error: 'Missing Paycorp request ID (reqid).' };
    }

    await ensurePaycorpTable();
    const cfg = getPaycorpConfig();
    const existingSession = await getSessionRecord(cleanReqid);
    const hintedCurr = String((existingSession && existingSession.currency) || hint.currency || 'LKR').toUpperCase();
    const hintedClientId = String((existingSession && existingSession.client_id) || hint.clientId || '').trim();
    const resolvedCreds = resolvePaycorpCredentialsForClient(cfg, hintedClientId, hintedCurr);

    // Idempotent fast-return if this reqid was already reconciled by /callback or a prior /complete call
    if (!hint.cancelled && existingSession && (existingSession.status === 'APPROVED' || (existingSession.status === 'DECLINED' && existingSession.completed_at))) {
        const prevDeclineText = /declin|reject|fail|invalid|cancel|error|insufficient|expired|do not honor|not approved|unsuccessful|denied|unable|not completed/i.test(String(existingSession.response_text || ''));
        const isApprovedSession = existingSession.status === 'APPROVED' && String(existingSession.response_code) === '00' && !prevDeclineText;
        const masked = existingSession.card_masked || '';
        const sessCurr = String(existingSession.currency || resolvedCreds.currency || 'LKR').toUpperCase();
        const sessMinor = Number(existingSession.amount_cents || 0);
        const sessMajor = sessCurr === 'LKR' ? Math.round(sessMinor / 100) : Number((sessMinor / 100).toFixed(2));
        return {
            success: isApprovedSession,
            approved: isApprovedSession,
            alreadyProcessed: true,
            reqid: cleanReqid,
            clientId: String(existingSession.client_id || resolvedCreds.clientId || ''),
            orderId: existingSession.order_id,
            clientRef: existingSession.client_ref || existingSession.order_id,
            responseCode: existingSession.response_code || '',
            responseText: existingSession.response_text || (isApprovedSession ? 'TRANSACTION APPROVED' : 'Card payment declined by bank gateway.'),
            txnReference: existingSession.txn_reference || '',
            authCode: existingSession.auth_code || '',
            cardBrand: existingSession.card_brand || 'Card',
            cardMasked: masked,
            cardLast4: masked ? masked.slice(-4) : '',
            settledAmount: sessMajor,
            amountUsd: sessCurr === 'USD' ? sessMajor : Number(existingSession.amount_usd || (sessMajor / LKR_EXCHANGE_RATE).toFixed(2)),
            amountLkr: sessCurr === 'LKR' ? sessMajor : Math.round(sessMajor * LKR_EXCHANGE_RATE),
            currency: sessCurr
        };
    }

    const completeJson = await callPaycorpGateway('PAYMENT_COMPLETE', {
        clientId: Number(resolvedCreds.clientId),
        reqid: cleanReqid
    }, {
        authToken: resolvedCreds.authToken,
        hmacSecret: resolvedCreds.hmacSecret
    });

    const rd = (completeJson && completeJson.responseData) || {};
    const txnReference = String(rd.txnReference || '').trim();
    const authCode = String(rd.authCode || '').trim();
    const rawCompleted = rd.completed;
    const rawSettled = rd.settled;
    let responseCode = String(rd.responseCode || '').trim();
    let responseText = String(rd.responseText || '').trim();

    console.log('[Paycorp] PAYMENT_COMPLETE summary:', {
        reqid: cleanReqid,
        clientId: resolvedCreds.clientId,
        responseCode,
        responseText,
        completed: rawCompleted,
        settled: rawSettled,
        hasTxnRef: Boolean(txnReference),
        hasAuthCode: Boolean(authCode),
        hasGatewayError: Boolean(completeJson && completeJson.error)
    });

    const isExplicitCancelled = Boolean(hint && hint.cancelled);
    const hasGatewayError = Boolean(completeJson && completeJson.error);
    const explicitDeclineText = /declin|reject|fail|invalid|cancel|error|insufficient|expired|do not honor|not approved|unsuccessful|denied|unable|not completed|timed out|timeout/i.test(responseText);
    const paidMinorAmount = Number((rd.transactionAmount && rd.transactionAmount.paymentAmount) || 0);

    const isApproved = !isExplicitCancelled
        && !hasGatewayError
        && responseCode === '00'
        && rawCompleted !== false
        && rawCompleted !== 'false'
        && rawSettled !== false
        && rawSettled !== 'false'
        && !explicitDeclineText
        && Boolean(txnReference || authCode || paidMinorAmount > 0);

    if (isExplicitCancelled) {
        if (!responseCode || responseCode === '00') responseCode = 'CANCELLED';
        if (!responseText || responseCode === 'CANCELLED' || /approved/i.test(responseText)) {
            responseText = 'Payment cancelled by cardholder.';
        }
    } else if (!responseText) {
        responseText = isApproved
            ? 'TRANSACTION APPROVED'
            : (responseCode
                ? 'Card payment was declined by your bank or card issuer.'
                : 'Card authorization was declined or not completed.');
    } else if (!isApproved && /approved/i.test(responseText)) {
        responseText = 'Card payment could not be verified and was not approved.';
    }
    const cc = rd.creditCard || {};
    const cardBrand = String(cc.type || 'Card');
    const cardMasked = String(cc.number || '');
    const cardLast4 = cardMasked ? cardMasked.slice(-4) : '';
    const extra = (typeof rd.extraData === 'object' && rd.extraData !== null) ? rd.extraData : {};
    const orderId = String((existingSession && existingSession.order_id) || extra.orderId || rd.clientRef || '').trim();
    const isTourBooking = String(extra.bookingType || '').toLowerCase() === 'tour' || orderId.startsWith('TB-');
    const boxNumber = extra.boxNumber ? parseInt(extra.boxNumber, 10) : null;
    const txAmt = rd.transactionAmount || {};
    const amountCents = Number(txAmt.paymentAmount || (existingSession && existingSession.amount_cents) || 0);
    const currency = String(txAmt.currency || (existingSession && existingSession.currency) || extra.settlementCurrency || resolvedCreds.currency || 'LKR').toUpperCase();
    const usedClientId = String((existingSession && existingSession.client_id) || extra.clientId || resolvedCreds.clientId || '');
    const settledAmount = currency === 'LKR'
        ? Math.round(amountCents / 100)
        : Number((amountCents / 100).toFixed(2));
    const amountUsd = currency === 'USD'
        ? settledAmount
        : Number((Number(existingSession && existingSession.amount_usd) || (settledAmount / LKR_EXCHANGE_RATE)).toFixed(2));
    const amountLkr = currency === 'LKR'
        ? settledAmount
        : Math.round(settledAmount * LKR_EXCHANGE_RATE);
    const nowIso = new Date().toISOString();
    const statusLabel = isApproved ? 'APPROVED' : 'DECLINED';
    const resultJsonStr = JSON.stringify(rd);

    // Update paycorp_sessions
    if (isTursoAvailable()) {
        try {
            await executeTurso(`
                UPDATE paycorp_sessions
                SET status = ?, txn_reference = ?, response_code = ?, response_text = ?,
                    card_brand = ?, card_masked = ?, auth_code = ?, result_json = ?, completed_at = ?, client_id = COALESCE(NULLIF(client_id, ''), ?)
                WHERE reqid = ?
            `, [statusLabel, txnReference, responseCode, responseText, cardBrand, cardMasked, authCode, resultJsonStr, nowIso, usedClientId, cleanReqid]);
        } catch (e) {
            console.warn('⚠️ [Paycorp Turso] Session update warning:', e.message);
        }
    }
    try {
        db.prepare(`
            UPDATE paycorp_sessions
            SET status = ?, txn_reference = ?, response_code = ?, response_text = ?,
                card_brand = ?, card_masked = ?, auth_code = ?, result_json = ?, completed_at = ?, client_id = COALESCE(NULLIF(client_id, ''), ?)
            WHERE reqid = ?
        `).run(statusLabel, txnReference, responseCode, responseText, cardBrand, cardMasked, authCode, resultJsonStr, nowIso, usedClientId, cleanReqid);
    } catch (_) {}

    if (isApproved && orderId) {
        const nowFormatted = new Date().toLocaleDateString('en-US', {
            year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
        });
        const cardDesc = cardMasked ? `${cardBrand} ${cardMasked}` : cardBrand;
        const settledTag = currency === 'USD'
            ? `$${settledAmount.toFixed(2)} USD`
            : `Rs ${settledAmount.toLocaleString()} LKR`;
        const note = `Paid via Commercial Bank PLC (${cardDesc} • ${settledTag} • Ref: ${txnReference || cleanReqid}${authCode ? ` • Auth: ${authCode}` : ''}) on ${nowFormatted}`;

        if (isTourBooking) {
            if (isTursoAvailable()) {
                try {
                    await executeTurso(`
                        UPDATE tour_bookings
                        SET status = 'confirmed', payment_method = 'card', validated_at = ?, validation_note = ?
                        WHERE id = ?
                    `, [nowIso, note, orderId]);
                } catch (te) {
                    console.warn('⚠️ [Paycorp Turso] Tour update warning:', te.message);
                }
            }
            try {
                db.prepare(`
                    UPDATE tour_bookings
                    SET status = 'confirmed', payment_method = 'card', validated_at = ?, validation_note = ?
                    WHERE id = ?
                `).run(nowIso, note, orderId);
            } catch (_) {}

            if (!existingSession || existingSession.status !== 'APPROVED') {
                try {
                    const tb = await getTourBookingById(orderId);
                    if (tb) {
                        const mailBooking = {
                            ...tb,
                            status: 'confirmed',
                            payment_method: `Commercial Bank PLC Card (${cardDesc})`,
                            settled_currency: currency,
                            settled_amount: settledAmount,
                            txn_reference: txnReference || cleanReqid,
                            auth_code: authCode || '',
                            card_brand: cardBrand,
                            card_masked: cardMasked,
                            validation_note: note
                        };
                        const adminAlertRes = await sendTourDepositReceivedAdminAlert(mailBooking);
                        if (!adminAlertRes || !adminAlertRes.success) {
                            console.warn('⚠️ [Paycorp] Admin tour verification email notice:', adminAlertRes && (adminAlertRes.error || adminAlertRes.reason));
                        }
                        if (mailBooking.guest_email) {
                            await sendTourGatePassEmail(mailBooking);
                        }
                    }
                } catch (mailErr) {
                    console.warn('⚠️ [Paycorp] Tour Gate Pass email notice:', mailErr.message);
                }
            }
        } else {
            if (isTursoAvailable()) {
                try {
                    await executeTurso(`
                        UPDATE orders
                        SET payment_status = 'paid', payment_method = 'card', validated_at = ?, validation_note = ?
                        WHERE id = ?
                    `, [nowIso, note, orderId]);
                    if (boxNumber && !isNaN(boxNumber)) {
                        const { order } = await getOrderAndItems(orderId);
                        await executeTurso(`
                            UPDATE boxes SET status = 'booked', allocated_to = ?, updated_at = CURRENT_TIMESTAMP
                            WHERE number = ?
                        `, [(order && order.customer_name) || 'Collector', boxNumber]);
                    }
                } catch (te) {
                    console.warn('⚠️ [Paycorp Turso] Order update warning:', te.message);
                }
            }

            try {
                db.prepare(`
                    UPDATE orders
                    SET payment_status = 'paid', payment_method = 'card', validated_at = ?, validation_note = ?
                    WHERE id = ?
                `).run(nowIso, note, orderId);
                if (boxNumber && !isNaN(boxNumber)) {
                    const { order } = await getOrderAndItems(orderId);
                    db.prepare(`
                        UPDATE boxes SET status = 'booked', allocated_to = ?, updated_at = CURRENT_TIMESTAMP
                        WHERE number = ?
                    `).run((order && order.customer_name) || 'Collector', boxNumber);
                }
            } catch (_) {}

            // Send Order Confirmation + Payment Confirmation emails (guarded by session state transition)
            if (!existingSession || existingSession.status !== 'APPROVED') {
                try {
                    const { order, items } = await getOrderAndItems(orderId);
                    if (order && order.customer_email) {
                        const ordCurrCode = String(order.currency_code || 'USD').toUpperCase();
                        const mailOrder = {
                            ...order,
                            payment_status: 'paid',
                            payment_method: `Commercial Bank PLC Card (${cardDesc})`,
                            payment_method_label: `Commercial Bank PLC • Credit / Debit Card (${cardDesc} • ${currency})`,
                            total_usd: (currency === 'USD' && (!Number(order.total_usd) || Number(order.total_usd) <= 0))
                                ? settledAmount
                                : order.total_usd,
                            total_in_currency: (currency === 'LKR' && ordCurrCode === 'LKR')
                                ? settledAmount
                                : ((currency === 'USD' && ordCurrCode === 'USD') ? settledAmount : order.total_in_currency),
                            ...(currency === 'LKR' ? { settled_lkr: settledAmount } : {}),
                            settled_currency: currency,
                            settled_amount: settledAmount,
                            txn_reference: txnReference || cleanReqid,
                            auth_code: authCode || '',
                            card_brand: cardBrand,
                            card_masked: cardMasked,
                            validation_note: note,
                            items: items || []
                        };
                        await sendOrderPlacedEmails(mailOrder, { skipCustomerEmail: true });
                        await sendOrderPaymentConfirmedEmail(mailOrder);
                    }
                } catch (mailErr) {
                    console.warn('⚠️ [Paycorp] Email dispatch notice:', mailErr.message);
                }
            }
        }
    } else if (!isApproved && orderId) {
        const declNote = `Card Payment Declined (${responseCode || 'ERR'}): ${responseText}${txnReference ? ` • Ref: ${txnReference}` : ''}`;
        if (isTourBooking) {
            if (isTursoAvailable()) {
                try {
                    await executeTurso(`
                        UPDATE tour_bookings
                        SET status = 'declined', validated_at = ?, validation_note = ?
                        WHERE id = ? AND LOWER(COALESCE(status, '')) IN ('pending_card', 'pending', '')
                    `, [nowIso, declNote, orderId]);
                } catch (te) {
                    console.warn('⚠️ [Paycorp Turso] Tour decline update warning:', te.message);
                }
            }
            try {
                db.prepare(`
                    UPDATE tour_bookings
                    SET status = 'declined', validated_at = ?, validation_note = ?
                    WHERE id = ? AND LOWER(COALESCE(status, '')) IN ('pending_card', 'pending', '')
                `).run(nowIso, declNote, orderId);
            } catch (_) {}
        } else {
            if (isTursoAvailable()) {
                try {
                    await executeTurso(`
                        UPDATE orders
                        SET payment_status = 'declined', fulfillment_status = 'cancelled', validated_at = ?, validation_note = ?
                        WHERE id = ? AND LOWER(COALESCE(payment_status, '')) IN ('pending_card', 'pending', '')
                    `, [nowIso, declNote, orderId]);
                } catch (te) {
                    console.warn('⚠️ [Paycorp Turso] Order decline update warning:', te.message);
                }
            }
            try {
                db.prepare(`
                    UPDATE orders
                    SET payment_status = 'declined', fulfillment_status = 'cancelled', validated_at = ?, validation_note = ?
                    WHERE id = ? AND LOWER(COALESCE(payment_status, '')) IN ('pending_card', 'pending', '')
                `).run(nowIso, declNote, orderId);
            } catch (_) {}
        }
    }

    return {
        success: isApproved,
        approved: isApproved,
        reqid: cleanReqid,
        clientId: usedClientId,
        orderId,
        bookingType: isTourBooking ? 'tour' : 'order',
        clientRef: String(rd.clientRef || (existingSession && existingSession.client_ref) || orderId),
        responseCode,
        responseText,
        txnReference,
        authCode,
        cardBrand,
        cardMasked,
        cardLast4,
        settledAmount,
        amountUsd,
        amountLkr,
        currency
    };
}

/**
 * GET /api/paycorp/config
 * Safe public gateway metadata
 */
router.get('/config', (req, res) => {
    const cfg = getPaycorpConfig();
    const supportedCurrencies = [];
    if (cfg.clientIdLkr) supportedCurrencies.push('LKR');
    if (cfg.clientIdUsd) supportedCurrencies.push('USD');
    res.json({
        success: true,
        configured: isPaycorpConfigured(cfg),
        gateway: 'Commercial Bank PLC',
        provider: 'Bancstac Paycenter Web 4.0',
        supportedCurrency: supportedCurrencies.join(', ') || 'LKR',
        supportedCurrencies: supportedCurrencies.length > 0 ? supportedCurrencies : ['LKR'],
        clientIdsConfigured: {
            LKR: Boolean(cfg.clientIdLkr),
            USD: Boolean(cfg.clientIdUsd)
        },
        exchangeRateLkr: LKR_EXCHANGE_RATE,
        cardBrands: ['VISA', 'MASTERCARD', 'AMEX'],
        keyId: cfg.keyId || ''
    });
});

/**
 * POST /api/paycorp/init
 * Creates/updates pending order in Turso & SQLite and initializes Paycorp PAYMENT_INIT session
 */
router.post('/init', async (req, res) => {
    try {
        const cfg = getPaycorpConfig();
        if (!isPaycorpConfigured(cfg)) {
            return res.status(503).json({
                success: false,
                error: 'Commercial Bank payment gateway credentials are not configured.'
            });
        }

        await ensurePaycorpTable();

        const body = req.body || {};
        const consent = validateCheckoutConsent(req, body);
        if (!consent.valid) {
            return res.status(consent.status || 400).json({
                success: false,
                code: 'TERMS_CONSENT_REQUIRED',
                error: consent.error
            });
        }

        const orderData = body.order || body;
        const rawOrderId = String(orderData.id || body.orderId || '').trim();
        const isTour = String(orderData.bookingType || body.bookingType || orderData.type || '').toLowerCase() === 'tour'
            || rawOrderId.startsWith('TB-')
            || Boolean(orderData.tour_date || orderData.tourDate);
        const orderId = rawOrderId || ((isTour ? 'TB-' : 'ORD-CARD-') + Date.now().toString(36).toUpperCase());

        const customerName = String(orderData.customer_name || orderData.customerName || orderData.guest_name || '').trim();
        const customerEmail = String(orderData.customer_email || orderData.email || orderData.guest_email || '').trim();
        const customerPhone = String(orderData.customer_phone || orderData.phone || orderData.guest_phone || '').trim();
        const shippingAddress = String(orderData.shipping_address || orderData.address || (isTour ? 'Rock One Wild Tea Estate, Ettampitiya' : 'Customer Checkout Address')).trim();
        const items = Array.isArray(orderData.items) ? orderData.items : [];
        const subtotalUsd = Number(orderData.subtotal_usd ?? orderData.subtotal ?? orderData.total_usd ?? orderData.total_price ?? orderData.price ?? 0) || 0;
        const shippingUsd = Number(orderData.shipping_usd ?? orderData.shippingFee ?? 0) || 0;
        const discountUsd = Number(orderData.discount_usd ?? 0) || 0;
        const totalUsd = Number(orderData.total_usd ?? orderData.total_price ?? orderData.price ?? (subtotalUsd + shippingUsd - discountUsd)) || 0;
        const currencyCode = String(orderData.currency_code || orderData.currency || 'USD').toUpperCase();
        const currencyRate = Number(orderData.currency_rate || orderData.currencyRate || (currencyCode === 'LKR' ? LKR_EXCHANGE_RATE : 1.0)) || 1.0;
        const totalInCurrency = Number(orderData.total_in_currency ?? orderData.convertedTotal ?? totalUsd) || totalUsd;
        const bespokeNotes = String(orderData.bespoke_notes || orderData.notes || '').trim();
        const boxNumber = body.boxNumber ? parseInt(body.boxNumber, 10) : null;

        // Tour-specific metadata & Two-Experience Overlap Enforcement before Paycorp handshake
        const tourDate = String(orderData.tour_date || orderData.tourDate || '').trim();
        const rawPkgOrExp = String(orderData.experience_type || orderData.experienceType || orderData.package_name || orderData.packageName || '').trim();
        const rawTimeSlot = String(orderData.time_slot || orderData.timeSlot || '').trim();
        const tourExpType = resolveTourExperienceType(rawPkgOrExp, rawTimeSlot);
        const tourSlot = normalizeTourSlotLabel(rawTimeSlot || (tourExpType === TOUR_EXPERIENCE_SPECIAL ? '9:30 AM' : GONGFU_TOUR_SLOTS[0]), tourExpType);
        const tourGuests = Math.max(1, Math.min(10, parseInt(orderData.guest_count || orderData.guests || 1, 10) || 1));
        const tourPackage = String(
            orderData.package_name || orderData.packageName || (tourExpType === TOUR_EXPERIENCE_SPECIAL ? SPECIAL_PACKAGE_NAME : GONGFU_PACKAGE_NAME)
        ).replace(/^\s*0?[12]\.\s*/, '').trim();

        let dbOrder = null;
        let dbTour = null;
        if (isTour) {
            dbTour = await getTourBookingById(orderId);
            const effectiveTourDate = tourDate || (dbTour && dbTour.tour_date) || '';
            if (!isValidTourIsoDate(effectiveTourDate)) {
                return res.status(400).json({
                    success: false,
                    code: 'INVALID_TOUR_DATE',
                    error: 'Please select a valid visit date (YYYY-MM-DD).'
                });
            }
            if (effectiveTourDate < getSriLankaTodayIso()) {
                return res.status(400).json({
                    success: false,
                    code: 'PAST_TOUR_DATE',
                    error: `Cannot book a past date (${effectiveTourDate}). Advance booking is required.`
                });
            }
            if (tourExpType === TOUR_EXPERIENCE_SPECIAL) {
                if (!SPECIAL_TOUR_SLOTS.includes(tourSlot)) {
                    return res.status(400).json({
                        success: false,
                        code: 'INVALID_TIME_SLOT',
                        error: 'Invalid time slot for ONE FAMILY. ONE ESTATE. ONE SPECIAL EXPERIENCE. Only 9:30 AM, 11:30 AM, or 2:00 PM can be reserved.'
                    });
                }
            } else if (!GONGFU_TOUR_SLOTS.includes(tourSlot) && !tourSlot.includes(' - ')) {
                return res.status(400).json({
                    success: false,
                    code: 'INVALID_TIME_SLOT',
                    error: 'Invalid time slot for Gongfu-Style Black Tea Brewing Experience (8:30 AM – 7:00 PM, 1-hour slots).'
                });
            }
        } else if (orderId) {
            const found = await getOrderAndItems(orderId);
            dbOrder = found.order;
        }

        const effectiveTotalUsd = totalUsd > 0 ? totalUsd : Number((dbTour && dbTour.total_price) || (dbOrder && dbOrder.total_usd) || 0);
        const effectiveCurrCode = totalUsd > 0 ? currencyCode : String((dbTour && dbTour.currency_code) || (dbOrder && dbOrder.currency_code) || currencyCode || 'USD');
        const effectiveCurrTotal = totalInCurrency > 0 ? totalInCurrency : Number((dbTour && dbTour.total_in_currency) || (dbOrder && dbOrder.total_in_currency) || effectiveTotalUsd);

        const settlement = resolvePaycorpSettlement({
            totalUsd: effectiveTotalUsd,
            totalInCurrency: effectiveCurrTotal,
            currencyCode: effectiveCurrCode,
            settlementCurrency: orderData.settlement_currency || body.settlementCurrency || ''
        }, cfg);

        if (!settlement.clientId) {
            return res.status(503).json({
                success: false,
                error: `Commercial Bank (${settlement.currency}) merchant client is not configured.`
            });
        }

        if (settlement.amountCents < settlement.minCents) {
            return res.status(400).json({
                success: false,
                error: `Invalid payment amount. Minimum ${settlement.currency} card transaction is ${settlement.minLabel}.`
            });
        }
        const storedCurrTotal = effectiveCurrCode === 'LKR'
            ? settlement.amountLkr
            : (effectiveCurrCode === 'USD' ? settlement.amountUsd : effectiveCurrTotal);

        // Persist pending tour booking or pending order record before Paycorp handshake
        if (isTour) {
            const effectiveTourDate = tourDate || (dbTour && dbTour.tour_date) || '';
            const tourLockErr = await withTourDateLock(effectiveTourDate, async () => {
                const conflict = await hasTourDateConflict(effectiveTourDate, tourSlot, tourExpType, tourPackage, orderId);
                if (conflict) {
                    return {
                        status: 409,
                        body: {
                            success: false,
                            code: conflict.code || 'TIME_SLOT_CONFLICT',
                            error: conflict.error,
                            reservedDate: conflict.reservedDate,
                            reservedSlot: conflict.reservedSlot,
                            conflictExperience: conflict.conflictExperience
                        }
                    };
                }
                if (!dbTour && customerName && customerEmail && effectiveTourDate) {
                    if (isTursoAvailable()) {
                        await executeTurso(`
                            INSERT OR REPLACE INTO tour_bookings
                            (id, tour_slot_id, tour_date, time_slot, guest_name, guest_email, guest_phone, guest_count, notes, slip_image, status, total_price, currency_code, total_in_currency, package_name, payment_method)
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '', 'pending_card', ?, ?, ?, ?, 'card')
                        `, [
                            orderId, orderData.tour_slot_id || null, effectiveTourDate, tourSlot,
                            customerName, customerEmail, customerPhone, tourGuests,
                            bespokeNotes, effectiveTotalUsd, effectiveCurrCode, storedCurrTotal, tourPackage
                        ]);
                    }
                    try {
                        db.prepare(`
                            INSERT OR REPLACE INTO tour_bookings
                            (id, tour_slot_id, tour_date, time_slot, guest_name, guest_email, guest_phone, guest_count, notes, slip_image, status, total_price, currency_code, total_in_currency, package_name, payment_method)
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '', 'pending_card', ?, ?, ?, ?, 'card')
                        `).run(
                            orderId, orderData.tour_slot_id || null, effectiveTourDate, tourSlot,
                            customerName, customerEmail, customerPhone, tourGuests,
                            bespokeNotes, effectiveTotalUsd, effectiveCurrCode, storedCurrTotal, tourPackage
                        );
                    } catch (_) {}
                }
                return null;
            });
            if (tourLockErr) {
                return res.status(tourLockErr.status).json(tourLockErr.body);
            }
        } else if (!dbOrder && customerName && customerEmail) {
            const effectiveItems = items.length > 0 ? items : [{
                id: boxNumber ? `box-${boxNumber}` : 'prod-rock-one-black-tea',
                name: orderData.boxName || orderData.productName || 'Rock One Wild Tea Reserve',
                quantity: Number(orderData.quantity || 1) || 1,
                price: effectiveTotalUsd
            }];

            const itemRecords = effectiveItems.map((it, idx) => ({
                id: `${orderId}-item-${idx + 1}`,
                order_id: orderId,
                product_id: it.id || it.product_id || `prod-${idx + 1}`,
                product_name: it.name || it.product_name || 'Artisanal Tea Item',
                quantity: Number(it.quantity) || 1,
                unit_price_usd: Number(it.unit_price_usd || it.price_usd || it.price) || 0,
                total_price_usd: (Number(it.unit_price_usd || it.price_usd || it.price) || 0) * (Number(it.quantity) || 1),
                gift_options: it.giftOptions || it.gift_options || {}
            }));

            if (isTursoAvailable()) {
                await executeTurso(`
                    INSERT OR REPLACE INTO orders (id, customer_name, customer_email, customer_phone, shipping_address, subtotal_usd, shipping_usd, discount_usd, total_usd, currency_code, currency_rate, total_in_currency, payment_method, payment_status, fulfillment_status, bespoke_notes, slip_image)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'card', 'pending_card', 'processing', ?, '')
                `, [
                    orderId, customerName, customerEmail, customerPhone,
                    shippingAddress, subtotalUsd || effectiveTotalUsd, shippingUsd, discountUsd,
                    effectiveTotalUsd, effectiveCurrCode, currencyRate, storedCurrTotal,
                    bespokeNotes
                ]);
                for (const it of itemRecords) {
                    await executeTurso(`
                        INSERT OR REPLACE INTO order_items (id, order_id, product_id, product_name, quantity, unit_price_usd, total_price_usd, gift_options)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    `, [it.id, orderId, it.product_id, it.product_name, it.quantity, it.unit_price_usd, it.total_price_usd, JSON.stringify(it.gift_options)]);
                }
            }

            try {
                db.prepare(`
                    INSERT OR REPLACE INTO orders (id, customer_name, customer_email, customer_phone, shipping_address, subtotal_usd, shipping_usd, discount_usd, total_usd, currency_code, currency_rate, total_in_currency, payment_method, payment_status, fulfillment_status, bespoke_notes)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'card', 'pending_card', 'processing', ?)
                `).run(
                    orderId, customerName, customerEmail, customerPhone,
                    shippingAddress, subtotalUsd || effectiveTotalUsd, shippingUsd, discountUsd,
                    effectiveTotalUsd, effectiveCurrCode, currencyRate, storedCurrTotal,
                    bespokeNotes
                );
                const insItem = db.prepare(`
                    INSERT OR REPLACE INTO order_items (id, order_id, product_id, product_name, quantity, unit_price_usd, total_price_usd, gift_options)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                `);
                itemRecords.forEach(it => {
                    insItem.run(it.id, orderId, it.product_id, it.product_name, it.quantity, it.unit_price_usd, it.total_price_usd, JSON.stringify(it.gift_options));
                });
            } catch (_) {}
        }

        await recordOrderConsent({
            orderNumber: orderId,
            termsVersion: consent.termsVersion,
            acceptedAt: consent.acceptedAt,
            customerIp: consent.customerIp,
            userAgent: consent.userAgent,
            checkoutChannel: isTour ? 'paycorp_tour' : (boxNumber ? 'paycorp_box' : 'paycorp_checkout')
        });

        const origin = getRequestOrigin(req);
        const isPublicHttps = origin.startsWith('https://') && !origin.includes('localhost');
        const clientRef = orderId.replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 50);
        let activeSettlement = settlement;
        let fallbackFromUsd = false;

        const buildInitAttempt = (s) => {
            const retUrl = `${origin}/api/paycorp/callback?client_id=${encodeURIComponent(s.clientId)}&curr=${encodeURIComponent(s.currency)}`;
            const canUrl = `${origin}/api/paycorp/callback?cancelled=1&orderId=${encodeURIComponent(orderId)}&client_id=${encodeURIComponent(s.clientId)}&curr=${encodeURIComponent(s.currency)}`;
            const cmt = `${isTour ? 'Rock One Wild Tea Tour' : 'Rock One Wild Tea Order'} ${orderId} (${s.currency})`.slice(0, 100);
            const ext = {
                orderId,
                settlementCurrency: s.currency,
                clientId: String(s.clientId)
            };
            if (isTour) ext.bookingType = 'tour';
            if (boxNumber && !isNaN(boxNumber)) ext.boxNumber = String(boxNumber);

            return callPaycorpGateway('PAYMENT_INIT', {
                clientId: Number(s.clientId),
                clientIdHash: '',
                transactionType: 'PURCHASE',
                transactionAmount: {
                    totalAmount: 0,
                    paymentAmount: s.amountCents,
                    serviceFeeAmount: 0,
                    currency: s.currency
                },
                redirect: {
                    returnUrl: retUrl,
                    cancelUrl: canUrl,
                    returnMethod: 'GET'
                },
                clientRef,
                comment: cmt,
                tokenize: false,
                tokenReference: '',
                cssLocation1: isPublicHttps ? `${origin}/css/paycorp-frame.css` : '',
                cssLocation2: '',
                useReliability: true,
                extraData: ext
            }, {
                authToken: s.authToken,
                hmacSecret: s.hmacSecret
            });
        };

        let initJson;
        try {
            initJson = await buildInitAttempt(activeSettlement);
        } catch (gwErr) {
            const errMsg = String(gwErr && gwErr.message || '');
            const canFallbackToLkr = activeSettlement.currency === 'USD'
                && Boolean(cfg.clientIdLkr)
                && /invalid currency/i.test(errMsg);
            if (!canFallbackToLkr) {
                throw gwErr;
            }
            console.warn(`⚠️ [Paycorp] Client ${activeSettlement.clientId} rejected USD ("${errMsg}"). Falling back to LKR settlement (${cfg.clientIdLkr}).`);
            activeSettlement = resolvePaycorpSettlement({
                totalUsd: effectiveTotalUsd,
                totalInCurrency: effectiveCurrTotal,
                currencyCode: effectiveCurrCode,
                settlementCurrency: 'LKR'
            }, cfg);
            fallbackFromUsd = true;
            initJson = await buildInitAttempt(activeSettlement);
        }

        const rd = (initJson && initJson.responseData) || {};
        if (!rd.reqid || !rd.paymentPageUrl) {
            return res.status(502).json({
                success: false,
                error: 'Commercial Bank did not return a valid payment session URL.'
            });
        }

        // Persist session record
        const sessionUsdVal = activeSettlement.currency === 'USD' ? activeSettlement.amountUsd : effectiveTotalUsd;
        if (isTursoAvailable()) {
            await executeTurso(`
                INSERT OR REPLACE INTO paycorp_sessions
                (reqid, order_id, client_ref, client_id, amount_cents, currency, amount_usd, customer_email, return_origin, status, terms_accepted_at, terms_version)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'INITIATED', ?, ?)
            `, [rd.reqid, orderId, clientRef, String(activeSettlement.clientId), activeSettlement.amountCents, activeSettlement.currency, sessionUsdVal, customerEmail || (dbOrder && dbOrder.customer_email) || (dbTour && dbTour.guest_email) || '', origin, consent.acceptedAt, consent.termsVersion]);
        }
        try {
            db.prepare(`
                INSERT OR REPLACE INTO paycorp_sessions
                (reqid, order_id, client_ref, client_id, amount_cents, currency, amount_usd, customer_email, return_origin, status, terms_accepted_at, terms_version)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'INITIATED', ?, ?)
            `).run(rd.reqid, orderId, clientRef, String(activeSettlement.clientId), activeSettlement.amountCents, activeSettlement.currency, sessionUsdVal, customerEmail || (dbOrder && dbOrder.customer_email) || (dbTour && dbTour.guest_email) || '', origin, consent.acceptedAt, consent.termsVersion);
        } catch (_) {}

        res.json({
            success: true,
            orderId,
            reqid: rd.reqid,
            clientId: String(activeSettlement.clientId),
            expireAt: rd.expireAt || '',
            paymentPageUrl: rd.paymentPageUrl,
            amountMajor: activeSettlement.amountMajor,
            amountUsd: activeSettlement.amountUsd,
            amountLkr: activeSettlement.amountLkr,
            amountCents: activeSettlement.amountCents,
            currency: activeSettlement.currency,
            fallbackFromUsd
        });
    } catch (err) {
        console.error('❌ [Paycorp] Error in /init:', err.message, err.gatewayError || '');
        const statusCode = err && err.gatewayError ? 502 : 500;
        res.status(statusCode).json({
            success: false,
            error: err.message || 'Unable to initialize Commercial Bank card checkout.'
        });
    }
});

/**
 * POST /api/paycorp/complete
 * JSON verification endpoint for frontend polling or redirect reconciliation
 */
router.post('/complete', async (req, res) => {
    try {
        const reqid = String((req.body && req.body.reqid) || req.query.reqid || '').trim();
        if (!reqid) {
            return res.status(400).json({ success: false, approved: false, error: 'Missing Paycorp request ID (reqid).' });
        }
        const hint = {
            clientId: (req.body && req.body.clientId) || req.query.client_id || '',
            currency: (req.body && req.body.currency) || req.query.curr || ''
        };
        const result = await completePaycorpSession(reqid, hint);
        res.status(200).json(result);
    } catch (err) {
        console.error('❌ [Paycorp] Error in /complete:', err.message);
        res.status(500).json({ success: false, approved: false, error: err.message });
    }
});

/**
 * GET /api/paycorp/callback
 * Target of Commercial Bank Paycorp redirect after cardholder submits card + 3DS.
 * Completes the payment server-side, then signals parent iframe OR redirects back to storefront.
 */
router.get('/callback', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');

    const reqid = String(req.query.reqid || req.query.ReqID || '').trim();
    const cancelled = req.query.cancelled === '1';
    const hintClientId = String(req.query.client_id || '').trim();
    const hintCurr = String(req.query.curr || '').trim().toUpperCase();
    let result = {
        success: false,
        approved: false,
        reqid,
        clientId: hintClientId,
        currency: hintCurr || 'LKR',
        orderId: String(req.query.orderId || ''),
        responseCode: cancelled ? 'CANCELLED' : 'ERR',
        responseText: cancelled ? 'Payment cancelled by cardholder.' : 'Unable to verify payment status.'
    };

    if (reqid) {
        try {
            result = await completePaycorpSession(reqid, {
                clientId: hintClientId,
                currency: hintCurr,
                cancelled
            });
        } catch (err) {
            result.error = err.message;
            result.responseText = err.message;
        }
    }

    if (cancelled) {
        result.success = false;
        result.approved = false;
        if (!result.responseCode || result.responseCode === '00') {
            result.responseCode = 'CANCELLED';
        }
    }

    const esc = (s) => String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const payloadJson = JSON.stringify({
        type: 'PAYCORP_PAYMENT_RESULT',
        ...result
    }).replace(/</g, '\\u003c');

    const redirectUrl = `/?paycorp_reqid=${encodeURIComponent(result.reqid || '')}&paycorp_order=${encodeURIComponent(result.orderId || '')}&paycorp_status=${result.approved ? 'approved' : (cancelled ? 'cancelled' : 'declined')}&paycorp_client=${encodeURIComponent(result.clientId || hintClientId || '')}&paycorp_curr=${encodeURIComponent(result.currency || hintCurr || '')}&paycorp_msg=${encodeURIComponent(result.responseText || '')}`;
    const settledDisplayHtml = result.currency === 'USD'
        ? (Number(result.settledAmount || result.amountUsd || 0) > 0 ? `$${Number(result.settledAmount || result.amountUsd).toFixed(2)} USD` : '')
        : (Number(result.settledAmount || result.amountLkr || 0) > 0 ? `Rs ${Math.round(Number(result.settledAmount || result.amountLkr)).toLocaleString()} LKR` : '');

    const cardBorder = result.approved ? '#22c55e' : (cancelled ? '#f59e0b' : '#ef4444');
    const cardBg = result.approved ? '#0d2216' : (cancelled ? '#1f1808' : '#230b0e');
    const bodyBg = result.approved ? '#07140c' : (cancelled ? '#140f04' : '#140608');
    const badgeBg = result.approved ? 'rgba(34,197,94,0.18)' : (cancelled ? 'rgba(245,158,11,0.18)' : 'rgba(239,68,68,0.2)');
    const badgeColor = result.approved ? '#86efac' : (cancelled ? '#fde68a' : '#fca5a5');
    const badgeBorder = result.approved ? 'rgba(34,197,94,0.45)' : (cancelled ? 'rgba(245,158,11,0.45)' : 'rgba(239,68,68,0.55)');
    const headingText = result.approved ? 'Transaction Approved' : (cancelled ? 'Payment Cancelled' : 'Card Payment Declined');
    const badgeText = result.approved ? 'Payment Confirmed' : (cancelled ? 'Cancelled' : `Declined (${result.responseCode || 'ERR'})`);

    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${result.approved ? 'Payment Approved' : (cancelled ? 'Payment Cancelled' : 'Payment Declined')} | Rock One Wild Tea</title>
    <style>
        body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: ${bodyBg}; color: #f8fafc; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px; box-sizing: border-box; }
        .card { max-width: 440px; width: 100%; background: ${cardBg}; border: 1.5px solid ${cardBorder}; border-radius: 16px; padding: 28px 24px; text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,0.45); }
        .badge { display: inline-block; padding: 5px 14px; border-radius: 20px; font-size: 11px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; background: ${badgeBg}; color: ${badgeColor}; border: 1px solid ${badgeBorder}; }
        h1 { font-family: Georgia, serif; font-size: 22px; margin: 14px 0 8px; color: #ffffff; }
        p { font-size: 13.5px; color: #cbd5e1; line-height: 1.55; margin: 0 0 18px; }
        .ref { background: rgba(0,0,0,0.28); border: 1px solid rgba(255,255,255,0.1); border-radius: 10px; padding: 12px 14px; font-size: 12.5px; text-align: left; margin-bottom: 18px; }
        .ref div { display: flex; justify-content: space-between; margin: 4px 0; gap: 12px; }
        .btn { display: inline-block; background: linear-gradient(135deg, #d4af37 0%, #b8860b 100%); color: #051209; font-weight: 700; text-decoration: none; padding: 11px 22px; border-radius: 8px; font-size: 13.5px; }
    </style>
</head>
<body>
    <div class="card">
        <span class="badge">${esc(badgeText)}</span>
        <h1>${esc(headingText)}</h1>
        <p>${esc(result.responseText || (result.approved ? 'Your payment is confirmed.' : 'Your card was declined and no charge was made.'))}</p>
        <div class="ref">
            ${result.orderId ? `<div><span>Order ID</span><strong>${esc(result.orderId)}</strong></div>` : ''}
            ${result.txnReference ? `<div><span>Bank Reference</span><strong>${esc(result.txnReference)}</strong></div>` : ''}
            ${result.cardMasked ? `<div><span>Card</span><strong>${esc(result.cardBrand || 'Card')} ${esc(result.cardMasked)}</strong></div>` : ''}
            ${settledDisplayHtml ? `<div><span>${result.approved ? 'Settled Amount' : 'Attempted Amount'}</span><strong>${esc(settledDisplayHtml)}</strong></div>` : ''}
        </div>
        <a class="btn" id="return-btn" href="${esc(redirectUrl)}">Return to Rock One Wild Tea</a>
    </div>
    <script>
        (function() {
            var payload = ${payloadJson};
            try {
                if (window.parent && window.parent !== window) {
                    window.parent.postMessage(payload, window.location.origin);
                    return;
                }
            } catch (e) {}
            setTimeout(function() {
                window.location.replace(${JSON.stringify(redirectUrl)});
            }, 1400);
        })();
    </script>
</body>
</html>`);
});

module.exports = router;
module.exports.completePaycorpSession = completePaycorpSession;
