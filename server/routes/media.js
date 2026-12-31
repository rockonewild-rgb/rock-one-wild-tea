const express = require('express');
const router = express.Router();
const { db } = require('../db/database');
const { isTursoAvailable, queryTurso } = require('../db/turso');
const { isDataUri, getMediaHash, parseDataUri } = require('../services/mediaStore');

async function fetchMediaRow(source, id) {
    const tableMap = {
        products: 'SELECT id, image, brewing_guide FROM products WHERE id = ? LIMIT 1',
        hero_slides: 'SELECT id, image FROM hero_slides WHERE id = ? LIMIT 1',
        gallery_images: 'SELECT id, src FROM gallery_images WHERE id = ? LIMIT 1',
        tour_gallery: 'SELECT id, src FROM tour_gallery_images WHERE id = ? LIMIT 1',
        announcements: 'SELECT id, image FROM announcements WHERE id = ? LIMIT 1'
    };
    const sql = tableMap[source];
    if (!sql) return null;

    if (isTursoAvailable()) {
        try {
            const rows = await queryTurso(sql, [id]);
            if (Array.isArray(rows) && rows.length > 0) return rows[0];
        } catch (_) {}
    }
    try {
        return db.prepare(sql).get(id) || null;
    } catch (_) {
        return null;
    }
}

function resolveRawImageFromRow(source, row, slot, hashHint = '') {
    if (!row) return null;

    if (source === 'products') {
        const bg = typeof row.brewing_guide === 'string'
            ? (() => { try { return JSON.parse(row.brewing_guide); } catch (_) { return {}; } })()
            : (row.brewing_guide || {});
        const imgs = Array.isArray(bg.images) ? bg.images : [];
        const allCandidates = [row.image, ...imgs].filter(isDataUri);

        if (hashHint) {
            const byHash = allCandidates.find(c => getMediaHash(c.trim()) === hashHint);
            if (byHash) return byHash;
        }
        if (slot === 'primary') {
            return isDataUri(row.image) ? row.image : (allCandidates[0] || row.image || null);
        }
        if (slot.startsWith('img_')) {
            const idx = parseInt(slot.slice(4), 10);
            if (!isNaN(idx) && imgs[idx]) return imgs[idx];
        }
        return allCandidates[0] || row.image || null;
    }

    const fieldVal = (source === 'gallery_images' || source === 'tour_gallery') ? row.src : row.image;
    return fieldVal || null;
}

/**
 * GET /api/media/:source/:id/:slot
 * Streams decoded DB images with long-lived immutable Edge CDN caching.
 */
router.get('/:source/:id/:slot', async (req, res) => {
    try {
        const source = String(req.params.source || '').trim();
        const id = String(req.params.id || '').trim();
        const slot = String(req.params.slot || 'primary').trim();
        const hashHint = req.query && req.query.v ? String(req.query.v).trim() : '';

        if (!['products', 'hero_slides', 'gallery_images', 'tour_gallery', 'announcements'].includes(source)) {
            return res.status(404).send('Unknown media source');
        }

        const row = await fetchMediaRow(source, id);
        if (!row) {
            return res.status(404).send('Media record not found');
        }

        const rawVal = resolveRawImageFromRow(source, row, slot, hashHint);
        if (!rawVal) {
            return res.status(404).send('Media asset empty');
        }

        if (!isDataUri(rawVal)) {
            if (/^https?:\/\//i.test(rawVal) || rawVal.startsWith('/')) {
                return res.redirect(302, rawVal);
            }
            return res.redirect(302, '/' + rawVal.replace(/^\/+/, ''));
        }

        const parsed = parseDataUri(rawVal);
        if (!parsed) {
            return res.status(422).send('Invalid encoded media asset');
        }

        const etag = `"${parsed.hash}"`;
        res.setHeader('Content-Type', parsed.mimeType);
        res.setHeader('Content-Length', parsed.buffer.length);
        res.setHeader('ETag', etag);
        res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
        res.setHeader('CDN-Cache-Control', 'public, max-age=31536000, immutable');
        res.removeHeader('Pragma');
        res.removeHeader('Expires');
        res.removeHeader('Surrogate-Control');

        if (req.headers['if-none-match'] === etag) {
            return res.status(304).end();
        }

        return res.send(parsed.buffer);
    } catch (err) {
        return res.status(500).send('Media stream error');
    }
});

module.exports = router;
