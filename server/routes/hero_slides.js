const express = require('express');
const router = express.Router();
const { db } = require('../db/database');
const { isTursoAvailable, queryTurso, executeTurso, batchTurso } = require('../db/turso');
const {
    toMediaProxyUrl,
    rehydrateMediaValue,
    setPrivateNoStoreHeaders,
    setPublicCacheHeaders
} = require('../services/mediaStore');

function setNoCacheHeaders(res) {
    return setPrivateNoStoreHeaders(res);
}

function formatSlideRow(r, dehydrate = false) {
    if (!r) return null;
    const rawImg = r.image || 'images/hero_slide_1.jpg';
    const imgOut = dehydrate ? toMediaProxyUrl('hero_slides', r.id, 'primary', rawImg) : rawImg;
    return {
        id: r.id,
        sort_order: Number(r.sort_order ?? 0),
        image: imgOut,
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

function normalizeSlideInput(s, sortOrder, now) {
    return {
        id: String(s.id).trim(),
        sort_order: Number.isFinite(Number(s.sort_order)) ? Number(s.sort_order) : sortOrder,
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
    };
}

const UPSERT_SLIDE_SQL = `
    INSERT INTO hero_slides (
        id, sort_order, image, subtitle, title, tagline, description,
        enabled, is_heritage, cta_primary_text, cta_primary_target,
        cta_secondary_text, cta_secondary_target, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
        sort_order = excluded.sort_order,
        image = excluded.image,
        subtitle = excluded.subtitle,
        title = excluded.title,
        tagline = excluded.tagline,
        description = excluded.description,
        enabled = excluded.enabled,
        is_heritage = excluded.is_heritage,
        cta_primary_text = excluded.cta_primary_text,
        cta_primary_target = excluded.cta_primary_target,
        cta_secondary_text = excluded.cta_secondary_text,
        cta_secondary_target = excluded.cta_secondary_target,
        updated_at = excluded.updated_at
`;

function slideArgs(s) {
    return [
        s.id, s.sort_order, s.image, s.subtitle, s.title, s.tagline, s.description,
        s.enabled, s.is_heritage, s.cta_primary_text, s.cta_primary_target,
        s.cta_secondary_text, s.cta_secondary_target, s.updated_at
    ];
}

async function fetchOrderedSlides(dehydrate = false) {
    if (isTursoAvailable()) {
        const rows = await queryTurso('SELECT * FROM hero_slides ORDER BY sort_order ASC, updated_at ASC');
        if (Array.isArray(rows)) {
            return { rows: rows.map(r => formatSlideRow(r, dehydrate)), source: 'turso' };
        }
    }
    const rows = db.prepare('SELECT * FROM hero_slides ORDER BY sort_order ASC, updated_at ASC').all();
    return { rows: rows.map(r => formatSlideRow(r, dehydrate)), source: 'sqlite' };
}

/**
 * GET /api/hero-slides
 * Fetch all persisted hero slides ordered by sort_order
 */
router.get('/', async (req, res) => {
    setPublicCacheHeaders(req, res, 120, 600);
    try {
        const includeRaw = req.query && req.query.include_raw === '1';
        const { rows, source } = await fetchOrderedSlides(!includeRaw);
        return res.json({ success: true, count: rows.length, data: rows, source });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * POST /api/hero-slides
 * Create or upsert a single hero slide cleanly (avoids resending all other slide payloads)
 */
router.post('/', async (req, res) => {
    setNoCacheHeaders(res);
    try {
        const raw = req.body && req.body.slide ? req.body.slide : req.body;
        if (!raw || !raw.id || !raw.image) {
            return res.status(400).json({ success: false, error: 'slide id and image are required.' });
        }

        const existing = await fetchOrderedSlides(false);
        const existingSlide = existing.rows.find(r => r.id === String(raw.id).trim());
        const resolvedImg = rehydrateMediaValue(raw.image, existingSlide ? [existingSlide.image] : [], existingSlide ? existingSlide.image : '');
        const now = new Date().toISOString();
        let nextOrder = raw.sort_order;
        if (nextOrder === undefined || nextOrder === null) {
            nextOrder = existing.rows.length;
        }
        const slide = normalizeSlideInput({ ...raw, image: resolvedImg }, Number(nextOrder) || 0, now);

        if (isTursoAvailable()) {
            const tursoRes = await executeTurso(UPSERT_SLIDE_SQL, slideArgs(slide));
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not save hero slide to Turso cloud database.' });
            }
        }

        try {
            db.prepare(UPSERT_SLIDE_SQL).run(...slideArgs(slide));
        } catch (e) {
            console.warn('⚠️ [SQLite] Hero slide insert notice:', e.message);
        }

        const { rows } = await fetchOrderedSlides(true);
        return res.json({ success: true, slide: formatSlideRow(slide, true), count: rows.length, data: rows });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * PUT /api/hero-slides/sync
 * Atomically persist the full ordered hero slides list across Turso Cloud and SQLite
 */
router.put('/sync', async (req, res) => {
    setNoCacheHeaders(res);
    try {
        const rawSlides = req.body && Array.isArray(req.body.slides) ? req.body.slides : null;
        if (!rawSlides) {
            return res.status(400).json({ success: false, error: 'slides array is required.' });
        }

        const existing = await fetchOrderedSlides(false);
        const existingById = new Map(existing.rows.map(r => [r.id, r.image]));
        const now = new Date().toISOString();
        const normalized = rawSlides
            .filter(s => s && s.id && s.image)
            .map((s, idx) => {
                const sid = String(s.id).trim();
                const prevImg = existingById.get(sid) || '';
                const resolvedImg = rehydrateMediaValue(s.image, prevImg ? [prevImg] : [], prevImg);
                return normalizeSlideInput({ ...s, image: resolvedImg, sort_order: idx }, idx, now);
            });

        if (isTursoAvailable()) {
            const stmts = [];
            if (normalized.length === 0) {
                stmts.push({ sql: 'DELETE FROM hero_slides', args: [] });
            } else {
                const placeholders = normalized.map(() => '?').join(',');
                stmts.push({
                    sql: `DELETE FROM hero_slides WHERE id NOT IN (${placeholders})`,
                    args: normalized.map(s => s.id)
                });
                normalized.forEach(s => {
                    stmts.push({ sql: UPSERT_SLIDE_SQL, args: slideArgs(s) });
                });
            }

            let tursoRes = await batchTurso(stmts, 'write');
            if (!tursoRes && normalized.length > 0) {
                // Fallback for large multi-image payloads: execute cleanup and each slide upsert individually
                const placeholders = normalized.map(() => '?').join(',');
                const delRes = await executeTurso(
                    `DELETE FROM hero_slides WHERE id NOT IN (${placeholders})`,
                    normalized.map(s => s.id)
                );
                let allUpserted = delRes !== null;
                if (allUpserted) {
                    for (const s of normalized) {
                        const upRes = await executeTurso(UPSERT_SLIDE_SQL, slideArgs(s));
                        if (!upRes) {
                            allUpserted = false;
                            break;
                        }
                    }
                }
                if (allUpserted) tursoRes = [];
            }

            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not sync hero slides to cloud database.' });
            }
        }

        try {
            db.exec('BEGIN');
            db.prepare('DELETE FROM hero_slides').run();
            const stmt = db.prepare(UPSERT_SLIDE_SQL);
            normalized.forEach(s => {
                stmt.run(...slideArgs(s));
            });
            db.exec('COMMIT');
        } catch (e) {
            try { db.exec('ROLLBACK'); } catch (_) {}
            console.warn('⚠️ [SQLite] Hero slides sync notice:', e.message);
        }

        return res.json({
            success: true,
            count: normalized.length,
            data: normalized.map(s => formatSlideRow(s, true))
        });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * PUT /api/hero-slides/:id
 * Update a single hero slide cleanly without resending other slides
 */
router.put('/:id', async (req, res) => {
    setNoCacheHeaders(res);
    try {
        const slideId = String(req.params.id || '').trim();
        const raw = req.body && req.body.slide ? req.body.slide : req.body;
        if (!slideId || !raw) {
            return res.status(400).json({ success: false, error: 'slide id and update fields are required.' });
        }

        const existing = await fetchOrderedSlides(false);
        const existingSlide = existing.rows.find(r => r.id === slideId);
        const mergedInput = existingSlide ? { ...existingSlide, ...raw, id: slideId } : { ...raw, id: slideId };
        if (existingSlide && mergedInput.image) {
            mergedInput.image = rehydrateMediaValue(mergedInput.image, [existingSlide.image], existingSlide.image);
        }
        if (!mergedInput.image) {
            return res.status(400).json({ success: false, error: 'slide image is required.' });
        }

        const now = new Date().toISOString();
        let sortOrder = raw.sort_order;
        if (sortOrder === undefined || sortOrder === null) {
            sortOrder = existingSlide ? existingSlide.sort_order : existing.rows.length;
        }
        const slide = normalizeSlideInput(mergedInput, Number(sortOrder) || 0, now);

        if (isTursoAvailable()) {
            const tursoRes = await executeTurso(UPSERT_SLIDE_SQL, slideArgs(slide));
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not update hero slide in Turso cloud database.' });
            }
        }

        try {
            db.prepare(UPSERT_SLIDE_SQL).run(...slideArgs(slide));
        } catch (e) {
            console.warn('⚠️ [SQLite] Hero slide update notice:', e.message);
        }

        const { rows } = await fetchOrderedSlides(true);
        return res.json({ success: true, slide: formatSlideRow(slide, true), count: rows.length, data: rows });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * DELETE /api/hero-slides/:id
 * Remove a single hero slide cleanly
 */
router.delete('/:id', async (req, res) => {
    setNoCacheHeaders(res);
    try {
        const slideId = String(req.params.id || '').trim();
        if (!slideId) {
            return res.status(400).json({ success: false, error: 'slide id is required.' });
        }

        if (isTursoAvailable()) {
            const tursoRes = await executeTurso('DELETE FROM hero_slides WHERE id = ?', [slideId]);
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not delete hero slide from Turso cloud database.' });
            }
        }

        try {
            db.prepare('DELETE FROM hero_slides WHERE id = ?').run(slideId);
        } catch (e) {
            console.warn('⚠️ [SQLite] Hero slide delete notice:', e.message);
        }

        const { rows } = await fetchOrderedSlides(true);
        return res.json({ success: true, count: rows.length, data: rows });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
