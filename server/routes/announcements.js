const express = require('express');
const router = express.Router();
const { db } = require('../db/database');
const { isTursoAvailable, queryTurso, executeTurso } = require('../db/turso');
const { toMediaProxyUrl, setPublicCacheHeaders } = require('../services/mediaStore');

function dehydrateAnnouncement(row, req) {
    if (!row || (req && req.query && req.query.include_raw === '1')) return row;
    return {
        ...row,
        image: toMediaProxyUrl('announcements', row.id, 'primary', row.image)
    };
}

/**
 * GET /api/announcements
 * Fetch active announcements (Turso Primary)
 */
router.get('/', async (req, res) => {
    setPublicCacheHeaders(req, res, 120, 600);
    try {
        // 1. Turso Cloud (Primary)
        if (isTursoAvailable()) {
            const tursoRows = await queryTurso('SELECT * FROM announcements WHERE is_active = 1 ORDER BY created_at DESC');
            if (Array.isArray(tursoRows)) {
                const data = tursoRows.map(r => dehydrateAnnouncement(r, req));
                return res.json({ success: true, count: data.length, data, source: 'turso' });
            }
        }

        // 2. SQLite Fallback
        const rows = db.prepare('SELECT * FROM announcements WHERE is_active = 1 ORDER BY created_at DESC').all();
        const data = rows.map(r => dehydrateAnnouncement(r, req));
        res.json({ success: true, count: data.length, data, source: 'sqlite' });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * POST /api/announcements
 * Create an announcement
 */
router.post('/', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    try {
        const { id: customId, tag, heading, title, content, image = 'images/luxury_tea_estate.jpg', link = '#home', premium = false } = req.body;
        const finalHeading = heading || title;

        if (!tag || !finalHeading || !content) {
            return res.status(400).json({
                success: false,
                error: 'Tag, heading/title, and content are required.'
            });
        }

        const id = customId || ('ann-' + Date.now().toString(36));
        const dateStr = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

        const record = {
            id,
            tag,
            date_str: dateStr,
            heading: finalHeading,
            content,
            image,
            link,
            is_active: 1
        };

        // 1. Turso Cloud (Primary)
        if (isTursoAvailable()) {
            const tursoRes = await executeTurso(`
                INSERT OR REPLACE INTO announcements (id, tag, date_str, heading, content, image, link, is_active)
                VALUES (?, ?, ?, ?, ?, ?, ?, 1)
            `, [id, tag, dateStr, finalHeading, content, image, link]);
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not save announcement to Turso cloud database.' });
            }
        }

        // 2. SQLite Fallback
        try {
            db.prepare(`
                INSERT OR REPLACE INTO announcements (id, tag, date_str, heading, content, image, link, is_active)
                VALUES (?, ?, ?, ?, ?, ?, ?, 1)
            `).run(id, tag, dateStr, finalHeading, content, image, link);
        } catch (e) {}

        res.status(201).json({ success: true, data: record });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * DELETE /api/announcements/:id
 */
router.delete('/:id', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    try {
        const annId = req.params.id;

        // 1. Turso Cloud
        if (isTursoAvailable()) {
            const tursoRes = await executeTurso('DELETE FROM announcements WHERE id = ?', [annId]);
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not delete announcement from Turso cloud database.' });
            }
        }

        // 2. SQLite Fallback
        try {
            db.prepare('DELETE FROM announcements WHERE id = ?').run(annId);
        } catch (e) {}

        res.json({ success: true, message: 'Announcement deleted successfully', id: annId });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
