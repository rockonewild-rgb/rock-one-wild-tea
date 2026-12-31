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

const DEFAULT_GALLERY_IMAGES = [
    { id: "g_est_01", src: "images/1 (1).jpeg", caption: "Wild Arbor Tea Garden Nestled Under Large Rock Formation in Ettampitiya", tag: "Estate & Harvest" },
    { id: "g_est_02", src: "images/1 (2).jpeg", caption: "Forested Mountain Terroir at 1,240m Elevation — Uva Medium Region", tag: "Estate & Harvest" },
    { id: "g_est_03", src: "images/1 (3).jpeg", caption: "Generational Family Estate Tea Cultivation & Hand Care", tag: "Estate & Harvest" },
    { id: "g_est_04", src: "images/1 (4).jpeg", caption: "Traditional Boutique Family Factory Production Sanctuary", tag: "Estate & Harvest" },
    { id: "g_est_05", src: "images/1 (5).jpeg", caption: "Tender Green Shoot Selection & Fresh Morning Dew Harvest", tag: "Estate & Harvest" },
    { id: "g_est_07", src: "images/1 (7).jpeg", caption: "Artisanal Ceylon Tea Leaf Withering & Gentle Handling", tag: "Estate & Harvest" },
    { id: "g_est_08", src: "images/1 (8).jpeg", caption: "Highland Forest Canopy & Native Mountain Biodiversity", tag: "Estate & Harvest" },
    { id: "g_est_09", src: "images/1 (9).jpeg", caption: "Fragrant Cedar Trough Mountain Air-Withering Room", tag: "Estate & Harvest" },
    { id: "g_est_10", src: "images/1 (10).jpeg", caption: "Traditional Brass Table Orthodox Rolling Process", tag: "Estate & Harvest" },
    { id: "g_est_12", src: "images/1 (12).jpeg", caption: "Calibrated Wood-Fired Curing & Essential Oil Locking", tag: "Estate & Harvest" },
    { id: "g_est_13", src: "images/1 (13).jpeg", caption: "Artisanal Loose Leaf Sorting, Sifting & Visual Grading", tag: "Estate & Harvest" },
    { id: "g_est_14", src: "images/1 (14).jpeg", caption: "Working Family Tea Factory Machinery & Orthodox Craft", tag: "Estate & Harvest" },
    { id: "g_est_15", src: "images/1 (15).jpeg", caption: "Sommelier Cupping & Amber Tea Liquor Evaluation", tag: "Estate & Harvest" },
    { id: "g_est_16", src: "images/1 (16).jpeg", caption: "Numbered Solid Teak Wood Collector Gift Chests (1 to 10)", tag: "Packaging & Reserves" },
    { id: "g_est_17", src: "images/1 (17).jpeg", caption: "Pure Ceylon Orthodox Whole Loose-Leaf Finished Grade", tag: "Estate & Harvest" },
    { id: "g_est_18", src: "images/1 (18).jpeg", caption: "Forested Rock Formation Slope & Wild Tea Terraces", tag: "Estate & Harvest" },
    { id: "g_est_19", src: "images/1 (19).jpeg", caption: "Freshly Harvested Wild Tea Leaves in Handcrafted Bamboo Baskets", tag: "Estate & Harvest" },
    { id: "g_est_20", src: "images/1 (20).jpeg", caption: "Small-Batch Handcrafted Production in Family Factory", tag: "Estate & Harvest" },
    { id: "g_est_21", src: "images/1 (21).jpeg", caption: "Uva Medium Region Signature Whole-Leaf Liquor Character", tag: "Estate & Harvest" },
    { id: "g_est_22", src: "images/1 (22).jpeg", caption: "Panoramic View of the Wellawela Mountain Ridges at Dawn", tag: "Estate & Harvest" },
    { id: "g_est_23", src: "images/1 (23).jpeg", caption: "Artisanal Hand-Rolling & Leaf Twisting Demonstration", tag: "Estate & Harvest" },
    { id: "g_est_24", src: "images/1 (24).jpeg", caption: "Golden Tips & Silver Needles Reserve Quality Inspection", tag: "Estate & Harvest" },
    { id: "g_est_25", src: "images/1 (25).jpeg", caption: "Natural Highland Sun-Drying & Gentle Air Curing", tag: "Estate & Harvest" },
    { id: "g_est_26", src: "images/1 (26).jpeg", caption: "Wild Botanical Forest Micro-Ecosystem in Ettampitiya", tag: "Estate & Harvest" },
    { id: "g_est_27", src: "images/1 (27).jpeg", caption: "Small-Batch Master Roasting & Aroma Development", tag: "Estate & Harvest" },
    { id: "g_est_28", src: "images/1 (28).jpeg", caption: "Signature Ceylon Black & Green Tea Whole Leaf Reserve", tag: "Estate & Harvest" },
    { id: "g_est_29", src: "images/1 (29).jpeg", caption: "Estate Factory Grounds & Tea Tasting Garden Pavilion", tag: "Estate & Harvest" },
    { id: "g_box_02", src: "images/Gift box 2.jpeg", caption: "Handcrafted Solid Teak Wood Gift Chest Packaging", tag: "Packaging & Reserves" },
    { id: "g_wa_01", src: "images/WhatsApp Image 2026-08-13 at 10.50.29 AM.jpeg", caption: "Rock One Wild Tea Family Estate & Forest Garden", tag: "Estate & Harvest" }
];

function setNoCacheHeaders(res) {
    return setPrivateNoStoreHeaders(res);
}

function formatGalleryRow(r, dehydrate = false) {
    if (!r) return null;
    const rawSrc = r.src || 'images/1 (1).jpeg';
    const srcOut = dehydrate ? toMediaProxyUrl('gallery_images', r.id, 'primary', rawSrc) : rawSrc;
    return {
        id: String(r.id),
        sort_order: Number(r.sort_order ?? 0),
        src: srcOut,
        caption: r.caption || 'Artisanal Estate Moment',
        tag: r.tag || 'Estate & Harvest',
        created_at: r.created_at || null,
        updated_at: r.updated_at || null
    };
}

const UPSERT_GALLERY_SQL = `
    INSERT INTO gallery_images (id, sort_order, src, caption, tag, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
        sort_order = excluded.sort_order,
        src = excluded.src,
        caption = excluded.caption,
        tag = excluded.tag,
        updated_at = excluded.updated_at
`;

let gallerySeededVerified = false;

async function ensureGallerySeeded() {
    if (gallerySeededVerified) return;
    const now = new Date().toISOString();
    if (isTursoAvailable()) {
        try {
            const flagRows = await queryTurso("SELECT value FROM tour_settings WHERE key = ?", ['gallery_seeded_v1']);
            if (!Array.isArray(flagRows) || flagRows.length === 0) {
                const countRows = await queryTurso("SELECT COUNT(*) as cnt FROM gallery_images");
                const existingCnt = Number(countRows?.[0]?.cnt || 0);
                if (existingCnt === 0) {
                    const stmts = DEFAULT_GALLERY_IMAGES.map((g, idx) => ({
                        sql: UPSERT_GALLERY_SQL,
                        args: [g.id, idx + 1, g.src, g.caption, g.tag, now, now]
                    }));
                    await batchTurso(stmts, 'write');
                }
                await executeTurso(
                    "INSERT OR REPLACE INTO tour_settings (key, value) VALUES (?, ?)",
                    ['gallery_seeded_v1', now]
                );
            }
            gallerySeededVerified = true;
        } catch (e) {
            console.warn('ℹ️ [Turso] Gallery seed note:', e.message);
        }
    } else {
        gallerySeededVerified = true;
    }

    try {
        const localCnt = db.prepare("SELECT COUNT(*) as cnt FROM gallery_images").get();
        if (localCnt && Number(localCnt.cnt || 0) === 0) {
            const stmt = db.prepare(UPSERT_GALLERY_SQL);
            db.exec('BEGIN');
            DEFAULT_GALLERY_IMAGES.forEach((g, idx) => {
                stmt.run(g.id, idx + 1, g.src, g.caption, g.tag, now, now);
            });
            db.exec('COMMIT');
        }
    } catch (_) {
        try { db.exec('ROLLBACK'); } catch (__) {}
    }
}

async function fetchOrderedGallery(dehydrate = false) {
    await ensureGallerySeeded();
    if (isTursoAvailable()) {
        const rows = await queryTurso('SELECT * FROM gallery_images ORDER BY sort_order ASC, created_at DESC');
        if (Array.isArray(rows)) {
            return { rows: rows.map(r => formatGalleryRow(r, dehydrate)), source: 'turso' };
        }
    }
    const rows = db.prepare('SELECT * FROM gallery_images ORDER BY sort_order ASC, created_at DESC').all();
    return { rows: rows.map(r => formatGalleryRow(r, dehydrate)), source: 'sqlite' };
}

/**
 * GET /api/gallery
 * Fetch all persisted gallery photos
 */
router.get('/', async (req, res) => {
    setPublicCacheHeaders(req, res, 120, 600);
    try {
        const includeRaw = req.query && req.query.include_raw === '1';
        const { rows, source } = await fetchOrderedGallery(!includeRaw);
        return res.json({ success: true, count: rows.length, data: rows, source });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * POST /api/gallery
 * Add a new photo to the Estate Gallery (placed at top via sort_order = min - 1)
 */
router.post('/', async (req, res) => {
    setNoCacheHeaders(res);
    try {
        const raw = req.body && req.body.image ? req.body.image : req.body;
        const src = raw && raw.src ? String(raw.src).trim() : '';
        if (!src) {
            return res.status(400).json({ success: false, error: 'Image source is required.' });
        }

        const { rows: existing } = await fetchOrderedGallery(false);
        const minOrder = existing.reduce((min, item) => Math.min(min, Number(item.sort_order ?? 0)), 1);
        const itemId = raw.id ? String(raw.id).trim() : ('g_' + Date.now());
        const existingMatch = existing.find(it => it.id === itemId);
        const resolvedSrc = rehydrateMediaValue(src, existingMatch ? [existingMatch.src] : [], existingMatch ? existingMatch.src : '');
        const now = new Date().toISOString();
        const newItem = {
            id: itemId,
            sort_order: raw.sort_order !== undefined ? Number(raw.sort_order) : (minOrder - 1),
            src: resolvedSrc,
            caption: String(raw.caption || 'Artisanal Estate Moment').trim(),
            tag: String(raw.tag || 'Estate & Harvest').trim(),
            created_at: now,
            updated_at: now
        };

        if (isTursoAvailable()) {
            const tursoRes = await executeTurso(UPSERT_GALLERY_SQL, [
                newItem.id, newItem.sort_order, newItem.src, newItem.caption, newItem.tag, newItem.created_at, newItem.updated_at
            ]);
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not save gallery photo to Turso cloud database.' });
            }
        }

        try {
            db.prepare(UPSERT_GALLERY_SQL).run(
                newItem.id, newItem.sort_order, newItem.src, newItem.caption, newItem.tag, newItem.created_at, newItem.updated_at
            );
        } catch (e) {
            console.warn('⚠️ [SQLite] Gallery insert notice:', e.message);
        }

        const { rows } = await fetchOrderedGallery(true);
        return res.status(201).json({ success: true, item: formatGalleryRow(newItem, true), count: rows.length, data: rows });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * DELETE /api/gallery/:id
 * Delete a gallery photo cleanly across Turso Cloud & SQLite
 */
router.delete('/:id', async (req, res) => {
    setNoCacheHeaders(res);
    try {
        const imgId = String(req.params.id || '').trim();
        if (!imgId) {
            return res.status(400).json({ success: false, error: 'Image id is required.' });
        }
        await ensureGallerySeeded();

        if (isTursoAvailable()) {
            const tursoRes = await executeTurso('DELETE FROM gallery_images WHERE id = ?', [imgId]);
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not delete gallery photo from Turso cloud database.' });
            }
        }

        try {
            db.prepare('DELETE FROM gallery_images WHERE id = ?').run(imgId);
        } catch (e) {
            console.warn('⚠️ [SQLite] Gallery delete notice:', e.message);
        }

        const { rows } = await fetchOrderedGallery(true);
        return res.json({ success: true, count: rows.length, data: rows });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
