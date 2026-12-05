const express = require('express');
const router = express.Router();
const { db } = require('../db/database');
const { isTursoAvailable, queryTurso, executeTurso } = require('../db/turso');

function setNoCacheHeaders(res) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
}

/**
 * GET /api/coupons
 * Fetch all coupons/vouchers
 */
router.get('/', async (req, res) => {
    setNoCacheHeaders(res);
    try {
        if (isTursoAvailable()) {
            const tursoRows = await queryTurso('SELECT * FROM coupons ORDER BY created_at DESC');
            if (Array.isArray(tursoRows)) {
                return res.json({ success: true, count: tursoRows.length, data: tursoRows, source: 'turso' });
            }
        }

        const rows = db.prepare('SELECT * FROM coupons ORDER BY created_at DESC').all();
        res.json({ success: true, count: rows.length, data: rows, source: 'sqlite' });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * POST /api/coupons
 * Create a new coupon (Turso Cloud Primary)
 */
router.post('/', async (req, res) => {
    setNoCacheHeaders(res);
    try {
        let { code, percent, label, min_spend = 0, start_date = null, expiry_date = null, visibility = 'private', status = 'active' } = req.body;

        if (!code || !percent) {
            return res.status(400).json({ success: false, error: 'Coupon code and discount percentage are required.' });
        }

        code = String(code).trim().toUpperCase();
        percent = parseInt(percent, 10);
        if (isNaN(percent) || percent <= 0 || percent > 95) {
            return res.status(400).json({ success: false, error: 'Discount percent must be between 1% and 95%.' });
        }

        if (!label) {
            label = `${percent}% OFF Privilege Reserve`;
        }

        const minSpendVal = Number(min_spend) || 0;
        const startVal = start_date || null;
        const expiryVal = expiry_date || null;
        const visVal = visibility === 'public' ? 'public' : 'private';

        if (isTursoAvailable()) {
            const dupRows = await queryTurso('SELECT id FROM coupons WHERE UPPER(code) = ? LIMIT 1', [code]);
            if (Array.isArray(dupRows) && dupRows.length > 0) {
                return res.status(409).json({ success: false, error: 'A coupon with this code already exists.' });
            }
        }

        const id = 'cpn-' + Date.now().toString(36) + '-' + Math.random().toString(36).substr(2, 4);
        const createdAt = new Date().toISOString();

        // 1. Turso Cloud Primary write (awaited)
        if (isTursoAvailable()) {
            const tursoRes = await executeTurso(`
                INSERT INTO coupons (id, code, percent, label, min_spend, start_date, expiry_date, visibility, status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [id, code, percent, label, minSpendVal, startVal, expiryVal, visVal, status, createdAt]);
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not save coupon to Turso cloud database.' });
            }
        }

        // 2. Local SQLite sync
        try {
            db.prepare(`
                INSERT OR REPLACE INTO coupons (id, code, percent, label, min_spend, start_date, expiry_date, visibility, status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `).run(id, code, percent, label, minSpendVal, startVal, expiryVal, visVal, status, createdAt);
        } catch (le) {}

        const newCoupon = { id, code, percent, label, min_spend: minSpendVal, start_date: startVal, expiry_date: expiryVal, visibility: visVal, status, created_at: createdAt };
        res.status(201).json({ success: true, data: newCoupon });
    } catch (err) {
        if (err.message && err.message.includes('UNIQUE constraint failed')) {
            return res.status(409).json({ success: false, error: 'A coupon with this code already exists.' });
        }
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * PATCH /api/coupons/:id
 * Toggle coupon status or edit details (Turso Cloud Primary)
 */
router.patch('/:id', async (req, res) => {
    setNoCacheHeaders(res);
    try {
        const { id } = req.params;
        const { status, label, percent, min_spend, start_date, expiry_date, visibility } = req.body;

        let existing = null;
        if (isTursoAvailable()) {
            const tursoRows = await queryTurso('SELECT * FROM coupons WHERE id = ? LIMIT 1', [id]);
            if (Array.isArray(tursoRows) && tursoRows[0]) existing = tursoRows[0];
        }
        if (!existing) {
            try { existing = db.prepare('SELECT * FROM coupons WHERE id = ?').get(id); } catch (_) {}
        }
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Coupon not found.' });
        }

        const newStatus = status !== undefined ? status : existing.status;
        const newLabel = label !== undefined ? label : existing.label;
        const newPercent = percent !== undefined ? parseInt(percent, 10) : existing.percent;
        const newMinSpend = min_spend !== undefined ? Number(min_spend) : existing.min_spend;
        const newStartDate = start_date !== undefined ? start_date : existing.start_date;
        const newExpiry = expiry_date !== undefined ? expiry_date : existing.expiry_date;
        const newVisibility = visibility !== undefined ? visibility : (existing.visibility || 'private');

        if (isTursoAvailable()) {
            const tursoRes = await executeTurso(`
                UPDATE coupons 
                SET status = ?, label = ?, percent = ?, min_spend = ?, start_date = ?, expiry_date = ?, visibility = ?
                WHERE id = ?
            `, [newStatus, newLabel, newPercent, newMinSpend, newStartDate, newExpiry, newVisibility, id]);
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not update coupon in Turso cloud database.' });
            }
        }

        try {
            db.prepare(`
                UPDATE coupons 
                SET status = ?, label = ?, percent = ?, min_spend = ?, start_date = ?, expiry_date = ?, visibility = ?
                WHERE id = ?
            `).run(newStatus, newLabel, newPercent, newMinSpend, newStartDate, newExpiry, newVisibility, id);
        } catch (le) {}

        const updated = {
            ...existing,
            status: newStatus,
            label: newLabel,
            percent: newPercent,
            min_spend: newMinSpend,
            start_date: newStartDate,
            expiry_date: newExpiry,
            visibility: newVisibility
        };
        res.json({ success: true, data: updated });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * DELETE /api/coupons/:id
 * Delete coupon (Turso Cloud Primary)
 */
router.delete('/:id', async (req, res) => {
    setNoCacheHeaders(res);
    try {
        const { id } = req.params;

        if (isTursoAvailable()) {
            const tursoRes = await executeTurso('DELETE FROM coupons WHERE id = ?', [id]);
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not delete coupon from Turso cloud database.' });
            }
        }

        try {
            db.prepare('DELETE FROM coupons WHERE id = ?').run(id);
        } catch (le) {}

        res.json({ success: true, message: `Coupon ${id} deleted successfully.` });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
