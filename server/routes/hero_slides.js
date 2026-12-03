const express = require('express');
const router = express.Router();
const { db } = require('../db/database');
const { isTursoAvailable, queryTurso, batchTurso } = require('../db/turso');

function formatSlideRow(r) {
    if (!r) return null;
    return {
        id: r.id,
        sort_order: Number(r.sort_order ?? 0),
        image: r.image || 'images/hero_slide_1.jpg',
        subtitle: r.subtitle || '',
        title: r.title || '',
        tagline: r.tagline || '',
        description: r.description || '',
        enabled: r.enabled === undefined ? true : Boolean(r.enabled === true || r.enabled === 1 || r.enabled === '1'),
        isHeritage: Boolean(r.is_heritage === true || r.is_heritage === 1 || r.is_heritage === '1'),
        ctaPrimaryText: r.cta_primary_text || '',
        ctaPrimaryTarget: r.cta_primary_target || '',
        ctaSecondaryText: r.cta_secondary_text || '',
        ctaSecondaryTarget: r.cta_secondary_target || '',
        updated_at: r.updated_at || null
    };
}

/**
 * GET /api/hero-slides
 * Fetch all persisted hero slides ordered by sort_order
 */
router.get('/', async (req, res) => {
    try {
        if (isTursoAvailable()) {
            const rows = await queryTurso('SELECT * FROM hero_slides ORDER BY sort_order ASC, updated_at ASC');
            if (Array.isArray(rows)) {
                return res.json({ success: true, count: rows.length, data: rows.map(formatSlideRow), source: 'turso' });
            }
        }
        const rows = db.prepare('SELECT * FROM hero_slides ORDER BY sort_order ASC, updated_at ASC').all();
        return res.json({ success: true, count: rows.length, data: rows.map(formatSlideRow), source: 'sqlite' });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * PUT /api/hero-slides/sync
 * Atomically persist the full ordered hero slides list across Turso Cloud and SQLite
 */
router.put('/sync', async (req, res) => {
    try {
        const rawSlides = req.body && Array.isArray(req.body.slides) ? req.body.slides : null;
        if (!rawSlides) {
            return res.status(400).json({ success: false, error: 'slides array is required.' });
        }

        const now = new Date().toISOString();
        const normalized = rawSlides
            .filter(s => s && s.id && s.image)
            .map((s, idx) => ({
                id: String(s.id).trim(),
                sort_order: idx,
                image: String(s.image).trim(),
                subtitle: String(s.subtitle || ''),
                title: String(s.title || ''),
                tagline: String(s.tagline || ''),
                description: String(s.description || ''),
                enabled: s.enabled !== false ? 1 : 0,
                is_heritage: s.isHeritage ? 1 : 0,
                cta_primary_text: String(s.ctaPrimaryText || ''),
                cta_primary_target: String(s.ctaPrimaryTarget || ''),
                cta_secondary_text: String(s.ctaSecondaryText || ''),
                cta_secondary_target: String(s.ctaSecondaryTarget || ''),
                updated_at: now
            }));

        const insertSql = `
            INSERT INTO hero_slides (
                id, sort_order, image, subtitle, title, tagline, description,
                enabled, is_heritage, cta_primary_text, cta_primary_target,
                cta_secondary_text, cta_secondary_target, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        if (isTursoAvailable()) {
            const stmts = [{ sql: 'DELETE FROM hero_slides', args: [] }];
            normalized.forEach(s => {
                stmts.push({
                    sql: insertSql,
                    args: [
                        s.id, s.sort_order, s.image, s.subtitle, s.title, s.tagline, s.description,
                        s.enabled, s.is_heritage, s.cta_primary_text, s.cta_primary_target,
                        s.cta_secondary_text, s.cta_secondary_target, s.updated_at
                    ]
                });
            });
            const tursoRes = await batchTurso(stmts, 'write');
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not sync hero slides to cloud database.' });
            }
        }

        try {
            db.exec('BEGIN');
            db.prepare('DELETE FROM hero_slides').run();
            const stmt = db.prepare(insertSql);
            normalized.forEach(s => {
                stmt.run(
                    s.id, s.sort_order, s.image, s.subtitle, s.title, s.tagline, s.description,
                    s.enabled, s.is_heritage, s.cta_primary_text, s.cta_primary_target,
                    s.cta_secondary_text, s.cta_secondary_target, s.updated_at
                );
            });
            db.exec('COMMIT');
        } catch (e) {
            try { db.exec('ROLLBACK'); } catch (_) {}
            console.warn('⚠️ [SQLite] Hero slides sync notice:', e.message);
        }

        res.json({
            success: true,
            count: normalized.length,
            data: normalized.map(formatSlideRow)
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
