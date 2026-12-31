const express = require('express');
const QRCode = require('qrcode');
const router = express.Router();
const { db } = require('../db/database');
const { isTursoAvailable, queryTurso, executeTurso, batchTurso } = require('../db/turso');
const { getEstateTraceabilityDefaults } = require('./traceability_defaults');
const { toMediaProxyUrl, setPublicCacheHeaders } = require('../services/mediaStore');

function sanitizeBatchSlug(val) {
    return String(val || '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '-')
        .replace(/-{2,}/g, '-')
        .replace(/^-+|-+$/g, '');
}

function parseGardenImages(raw) {
    if (Array.isArray(raw)) return raw.filter(Boolean);
    if (typeof raw === 'string' && raw.trim()) {
        try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) return parsed.filter(Boolean);
        } catch (_) {
            return raw.split(',').map(s => s.trim()).filter(Boolean);
        }
    }
    return [];
}

async function fetchProductLookupMap() {
    const map = {};
    let rows = null;
    if (isTursoAvailable()) {
        rows = await queryTurso('SELECT id, name, category, price_usd, image, brewing_guide FROM products');
    }
    if (!Array.isArray(rows)) {
        try {
            rows = db.prepare('SELECT id, name, category, price_usd, image, brewing_guide FROM products').all();
        } catch (_) {
            rows = [];
        }
    }
    (rows || []).forEach(p => {
        if (!p || !p.id) return;
        let bg = {};
        try {
            bg = typeof p.brewing_guide === 'string' ? JSON.parse(p.brewing_guide) : (p.brewing_guide || {});
        } catch (_) {}
        map[p.id] = {
            id: p.id,
            name: p.name,
            category: p.category || 'Black Tea',
            price_usd: Number(p.price_usd || 0),
            image: toMediaProxyUrl('products', p.id, 'primary', p.image || 'images/Product.jpeg'),
            weight: bg.weight || '50g Pack'
        };
    });
    return map;
}

function formatBatchRow(row, productMap = {}) {
    if (!row) return null;
    const linked = productMap[row.product_id] || null;
    const gardenImgs = parseGardenImages(row.garden_images);
    return {
        id: row.id,
        batch_number: row.batch_number,
        product_id: row.product_id,
        is_active_on_shop: Boolean(row.is_active_on_shop === true || row.is_active_on_shop === 1 || row.is_active_on_shop === '1'),
        estate_name: row.estate_name || 'Rock One Wild Tea Estate',
        region: row.region || 'Uva Medium, Sri Lanka (1,240m)',
        gps_coordinates: row.gps_coordinates || '6.931839, 80.958369',
        garden_images: gardenImgs,
        forest_connection_story: row.forest_connection_story || '',
        cultivation_area: row.cultivation_area || '',
        tea_variety: row.tea_variety || '',
        cultivation_method: row.cultivation_method || '',
        eco_friendly_practices: row.eco_friendly_practices || '',
        cultivation_image: row.cultivation_image || '',
        plucking_date: row.plucking_date || '',
        plucking_method: row.plucking_method || '',
        harvested_quantity: row.harvested_quantity || '',
        plucking_image: row.plucking_image || '',
        harvest_temperature: row.harvest_temperature || '',
        harvest_humidity: row.harvest_humidity || '',
        harvest_rainfall: row.harvest_rainfall || '',
        harvest_environmental_observations: row.harvest_environmental_observations || '',
        harvest_env_image: row.harvest_env_image || '',
        manufacturing_date: row.manufacturing_date || '',
        manufacturing_process_overview: row.manufacturing_process_overview || '',
        withering_details: row.withering_details || '',
        hand_rolling_details: row.hand_rolling_details || '',
        fermentation_details: row.fermentation_details || '',
        drying_details: row.drying_details || '',
        manufacturing_image: row.manufacturing_image || '',
        net_weight: row.net_weight || '50g',
        packing_date: row.packing_date || '',
        best_before_date: row.best_before_date || '',
        product_info_image: row.product_info_image || '',
        tasting_aroma: row.tasting_aroma || 'Wintergreen opening into mint, oak and cedar, edged with honey.',
        tasting_strength: row.tasting_strength || 'Balanced, with modest astringency and a light, snappy character.',
        tasting_finish: row.tasting_finish || 'Elegant and rewarding, tapering swiftly on the palate.',
        producer_story: row.producer_story || '',
        family_photo_url: row.family_photo_url || '',
        estate_family_story: row.estate_family_story || '',
        created_at: row.created_at || null,
        updated_at: row.updated_at || null,
        product_name: linked ? linked.name : (row.product_id === 'prod-rock-one-black-tea' ? 'Rock One Wild Tea – Premium Black Tea' : row.product_id),
        product_category: linked ? linked.category : 'Black Tea',
        product_image: linked ? linked.image : 'images/Product.jpeg',
        product_price_usd: linked ? linked.price_usd : 17.0
    };
}

async function listAllBatches() {
    if (isTursoAvailable()) {
        const [productMap, rows] = await Promise.all([
            fetchProductLookupMap(),
            queryTurso('SELECT * FROM traceability_batches ORDER BY created_at DESC')
        ]);
        if (Array.isArray(rows)) {
            return rows.map(r => formatBatchRow(r, productMap));
        }
        const localRows = db.prepare('SELECT * FROM traceability_batches ORDER BY created_at DESC').all();
        return localRows.map(r => formatBatchRow(r, productMap));
    }
    const productMap = await fetchProductLookupMap();
    const rows = db.prepare('SELECT * FROM traceability_batches ORDER BY created_at DESC').all();
    return rows.map(r => formatBatchRow(r, productMap));
}

async function findBatchByNumber(batchNumber) {
    const slug = sanitizeBatchSlug(batchNumber);
    if (!slug) return null;

    if (isTursoAvailable()) {
        const [productMap, rows] = await Promise.all([
            fetchProductLookupMap(),
            queryTurso('SELECT * FROM traceability_batches WHERE UPPER(batch_number) = ? LIMIT 1', [slug])
        ]);
        if (Array.isArray(rows)) {
            return rows.length > 0 ? formatBatchRow(rows[0], productMap) : null;
        }
        try {
            const row = db.prepare('SELECT * FROM traceability_batches WHERE UPPER(batch_number) = ? LIMIT 1').get(slug);
            return row ? formatBatchRow(row, productMap) : null;
        } catch (_) {
            return null;
        }
    }
    const productMap = await fetchProductLookupMap();
    try {
        const row = db.prepare('SELECT * FROM traceability_batches WHERE UPPER(batch_number) = ? LIMIT 1').get(slug);
        return row ? formatBatchRow(row, productMap) : null;
    } catch (_) {
        return null;
    }
}

async function findBatchById(id) {
    const productMap = await fetchProductLookupMap();
    if (isTursoAvailable()) {
        const rows = await queryTurso('SELECT * FROM traceability_batches WHERE id = ? LIMIT 1', [id]);
        if (Array.isArray(rows)) {
            return rows.length > 0 ? formatBatchRow(rows[0], productMap) : null;
        }
    }
    try {
        const row = db.prepare('SELECT * FROM traceability_batches WHERE id = ? LIMIT 1').get(id);
        return row ? formatBatchRow(row, productMap) : null;
    } catch (_) {
        return null;
    }
}

async function deactivateOtherBatchesForProduct(productId, excludeId = null) {
    if (!productId) return;
    const now = new Date().toISOString();
    if (isTursoAvailable()) {
        try {
            if (excludeId) {
                await executeTurso(
                    'UPDATE traceability_batches SET is_active_on_shop = 0, updated_at = ? WHERE product_id = ? AND id != ?',
                    [now, productId, excludeId]
                );
            } else {
                await executeTurso(
                    'UPDATE traceability_batches SET is_active_on_shop = 0, updated_at = ? WHERE product_id = ?',
                    [now, productId]
                );
            }
        } catch (e) {
            console.warn('⚠️ [Turso] Deactivate sibling batches error:', e.message);
        }
    }
    try {
        if (excludeId) {
            db.prepare('UPDATE traceability_batches SET is_active_on_shop = 0, updated_at = ? WHERE product_id = ? AND id != ?').run(now, productId, excludeId);
        } else {
            db.prepare('UPDATE traceability_batches SET is_active_on_shop = 0, updated_at = ? WHERE product_id = ?').run(now, productId);
        }
    } catch (_) {}
}

function resolveTraceabilityTargetUrl(req, batchNumber) {
    const slug = sanitizeBatchSlug(batchNumber) || 'ROW-2026-001';
    const rawExplicit = req.query.url ? String(req.query.url).trim() : '';
    if (/^https?:\/\//i.test(rawExplicit)) {
        return rawExplicit;
    }
    const rawBase = req.query.baseUrl ? String(req.query.baseUrl).trim().replace(/\/+$/, '') : '';
    if (/^https?:\/\//i.test(rawBase)) {
        return `${rawBase}/traceability/${encodeURIComponent(slug)}`;
    }
    const envBase = (process.env.PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');
    if (/^https?:\/\//i.test(envBase)) {
        return `${envBase}/traceability/${encodeURIComponent(slug)}`;
    }
    const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
    const host = req.headers['x-forwarded-host'] || req.get('host') || 'localhost:3000';
    return `${proto}://${host}/traceability/${encodeURIComponent(slug)}`;
}

/**
 * GET /api/traceability
 * List all batches (optional ?product_id=... & ?active_only=true)
 */
router.get('/', async (req, res) => {
    setPublicCacheHeaders(req, res, 120, 600);
    try {
        const { product_id, active_only } = req.query;
        let list = await listAllBatches();
        if (product_id) {
            list = list.filter(b => b.product_id === product_id);
        }
        if (active_only === 'true' || active_only === '1') {
            list = list.filter(b => b.is_active_on_shop);
        }
        res.json({ success: true, count: list.length, data: list });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * GET /api/traceability/defaults
 * Pre-fillable static estate defaults
 */
router.get('/defaults', (req, res) => {
    res.json({ success: true, data: getEstateTraceabilityDefaults() });
});

/**
 * GET /api/traceability/next-batch-number
 * Auto-suggest unique sequential batch slug (e.g., ROW-2026-001)
 */
router.get('/next-batch-number', async (req, res) => {
    try {
        const year = new Date().getFullYear();
        const prefix = `ROW-${year}-`;
        const batches = await listAllBatches();
        let maxSeq = 0;
        batches.forEach(b => {
            const m = String(b.batch_number || '').toUpperCase().match(/^ROW-(\d{4})-(\d+)$/);
            if (m && Number(m[1]) === year) {
                const n = parseInt(m[2], 10);
                if (!isNaN(n) && n > maxSeq) maxSeq = n;
            }
        });
        const nextSlug = `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
        res.json({ success: true, batch_number: nextSlug });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * GET /api/traceability/qr
 * Instant QR code generator (?url=... or ?batch=ROW-2026-001 & ?format=svg|png|dataurl)
 */
router.get('/qr', async (req, res) => {
    try {
        const format = String(req.query.format || 'svg').toLowerCase();
        const batchSlug = sanitizeBatchSlug(req.query.batch || 'ROW-2026-001');
        const targetUrl = resolveTraceabilityTargetUrl(req, batchSlug);

        if (format === 'png') {
            const width = Math.min(2000, Math.max(256, parseInt(req.query.width, 10) || 1200));
            const buf = await QRCode.toBuffer(targetUrl, {
                type: 'png',
                width,
                margin: 2,
                errorCorrectionLevel: 'H',
                color: { dark: '#040e08', light: '#ffffff' }
            });
            res.setHeader('Content-Type', 'image/png');
            if (req.query.download === '1') {
                res.setHeader('Content-Disposition', `attachment; filename="QR-${batchSlug}.png"`);
            }
            return res.send(buf);
        }

        const svgStr = await QRCode.toString(targetUrl, {
            type: 'svg',
            margin: 2,
            errorCorrectionLevel: 'H',
            color: { dark: '#040e08', light: '#ffffff' }
        });

        if (format === 'dataurl' || format === 'json') {
            const dataUrl = await QRCode.toDataURL(targetUrl, {
                width: 600,
                margin: 2,
                errorCorrectionLevel: 'H',
                color: { dark: '#040e08', light: '#ffffff' }
            });
            return res.json({ success: true, targetUrl, dataUrl, svg: svgStr });
        }

        res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
        if (req.query.download === '1') {
            res.setHeader('Content-Disposition', `attachment; filename="QR-${batchSlug}.svg"`);
        }
        return res.send(svgStr);
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * GET /api/traceability/batch/:batch_number
 * Public fetch for a single batch by slug
 */
router.get('/batch/:batch_number', async (req, res) => {
    try {
        const batch = await findBatchByNumber(req.params.batch_number);
        if (!batch) {
            return res.status(404).json({ success: false, error: 'Traceability batch not found.' });
        }
        res.json({ success: true, data: batch });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * GET /api/traceability/:batch_number/qr.svg
 */
router.get('/:batch_number/qr.svg', async (req, res) => {
    try {
        const slug = sanitizeBatchSlug(req.params.batch_number);
        const targetUrl = resolveTraceabilityTargetUrl(req, slug);
        const svgStr = await QRCode.toString(targetUrl, {
            type: 'svg',
            margin: 2,
            errorCorrectionLevel: 'H',
            color: { dark: '#040e08', light: '#ffffff' }
        });
        res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=300');
        if (req.query.download === '1') {
            res.setHeader('Content-Disposition', `attachment; filename="QR-${slug}.svg"`);
        }
        res.send(svgStr);
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * GET /api/traceability/:batch_number/qr.png
 */
router.get('/:batch_number/qr.png', async (req, res) => {
    try {
        const slug = sanitizeBatchSlug(req.params.batch_number);
        const targetUrl = resolveTraceabilityTargetUrl(req, slug);
        const width = Math.min(2000, Math.max(256, parseInt(req.query.width, 10) || 1200));
        const buf = await QRCode.toBuffer(targetUrl, {
            type: 'png',
            width,
            margin: 2,
            errorCorrectionLevel: 'H',
            color: { dark: '#040e08', light: '#ffffff' }
        });
        res.setHeader('Content-Type', 'image/png');
        res.setHeader('Cache-Control', 'public, max-age=300');
        if (req.query.download === '1') {
            res.setHeader('Content-Disposition', `attachment; filename="QR-${slug}.png"`);
        }
        res.send(buf);
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

function buildBatchPayload(body, existing = null) {
    const defaults = getEstateTraceabilityDefaults();
    const rawSlug = body.batch_number !== undefined ? body.batch_number : (existing ? existing.batch_number : '');
    const batchNumber = sanitizeBatchSlug(rawSlug);
    const productId = String(body.product_id !== undefined ? body.product_id : (existing ? existing.product_id : '')).trim();
    const isActive = body.is_active_on_shop !== undefined
        ? Boolean(body.is_active_on_shop === true || body.is_active_on_shop === 1 || body.is_active_on_shop === '1' || body.is_active_on_shop === 'true')
        : (existing ? Boolean(existing.is_active_on_shop) : false);

    const gardenImages = body.garden_images !== undefined
        ? parseGardenImages(body.garden_images)
        : (existing ? existing.garden_images : defaults.garden_images);

    return {
        batch_number: batchNumber,
        product_id: productId,
        is_active_on_shop: isActive,
        estate_name: String(body.estate_name ?? (existing ? existing.estate_name : defaults.estate_name)).trim() || defaults.estate_name,
        region: String(body.region ?? (existing ? existing.region : defaults.region)).trim() || defaults.region,
        gps_coordinates: String(body.gps_coordinates ?? (existing ? existing.gps_coordinates : defaults.gps_coordinates)).trim(),
        garden_images: gardenImages,
        forest_connection_story: String(body.forest_connection_story ?? (existing ? existing.forest_connection_story : defaults.forest_connection_story)).trim(),
        cultivation_area: String(body.cultivation_area ?? (existing ? existing.cultivation_area : defaults.cultivation_area)).trim(),
        tea_variety: String(body.tea_variety ?? (existing ? existing.tea_variety : defaults.tea_variety)).trim(),
        cultivation_method: String(body.cultivation_method ?? (existing ? existing.cultivation_method : defaults.cultivation_method)).trim(),
        eco_friendly_practices: String(body.eco_friendly_practices ?? (existing ? existing.eco_friendly_practices : defaults.eco_friendly_practices)).trim(),
        cultivation_image: String(body.cultivation_image ?? (existing ? existing.cultivation_image : defaults.cultivation_image)).trim(),
        plucking_date: String(body.plucking_date ?? (existing ? existing.plucking_date : '')).trim(),
        plucking_method: String(body.plucking_method ?? (existing ? existing.plucking_method : defaults.plucking_method)).trim(),
        harvested_quantity: String(body.harvested_quantity ?? (existing ? existing.harvested_quantity : '')).trim(),
        plucking_image: String(body.plucking_image ?? (existing ? existing.plucking_image : defaults.plucking_image)).trim(),
        harvest_temperature: String(body.harvest_temperature ?? (existing ? existing.harvest_temperature : defaults.harvest_temperature)).trim(),
        harvest_humidity: String(body.harvest_humidity ?? (existing ? existing.harvest_humidity : defaults.harvest_humidity)).trim(),
        harvest_rainfall: String(body.harvest_rainfall ?? (existing ? existing.harvest_rainfall : defaults.harvest_rainfall)).trim(),
        harvest_environmental_observations: String(body.harvest_environmental_observations ?? (existing ? existing.harvest_environmental_observations : defaults.harvest_environmental_observations)).trim(),
        harvest_env_image: String(body.harvest_env_image ?? (existing ? existing.harvest_env_image : defaults.harvest_env_image)).trim(),
        manufacturing_date: String(body.manufacturing_date ?? (existing ? existing.manufacturing_date : '')).trim(),
        manufacturing_process_overview: String(body.manufacturing_process_overview ?? (existing ? existing.manufacturing_process_overview : defaults.manufacturing_process_overview)).trim(),
        withering_details: String(body.withering_details ?? (existing ? existing.withering_details : defaults.withering_details)).trim(),
        hand_rolling_details: String(body.hand_rolling_details ?? (existing ? existing.hand_rolling_details : defaults.hand_rolling_details)).trim(),
        fermentation_details: String(body.fermentation_details ?? (existing ? existing.fermentation_details : defaults.fermentation_details)).trim(),
        drying_details: String(body.drying_details ?? (existing ? existing.drying_details : defaults.drying_details)).trim(),
        manufacturing_image: String(body.manufacturing_image ?? (existing ? existing.manufacturing_image : defaults.manufacturing_image)).trim(),
        net_weight: String(body.net_weight ?? (existing ? existing.net_weight : defaults.net_weight)).trim() || '50g',
        packing_date: String(body.packing_date ?? (existing ? existing.packing_date : '')).trim(),
        best_before_date: String(body.best_before_date ?? (existing ? existing.best_before_date : '')).trim(),
        product_info_image: String(body.product_info_image ?? (existing ? existing.product_info_image : defaults.product_info_image)).trim(),
        tasting_aroma: String(body.tasting_aroma ?? (existing ? existing.tasting_aroma : defaults.tasting_aroma)).trim(),
        tasting_strength: String(body.tasting_strength ?? (existing ? existing.tasting_strength : defaults.tasting_strength)).trim(),
        tasting_finish: String(body.tasting_finish ?? (existing ? existing.tasting_finish : defaults.tasting_finish)).trim(),
        producer_story: String(body.producer_story ?? (existing ? existing.producer_story : defaults.producer_story)).trim(),
        family_photo_url: String(body.family_photo_url ?? (existing ? existing.family_photo_url : defaults.family_photo_url)).trim(),
        estate_family_story: String(body.estate_family_story ?? (existing ? existing.estate_family_story : defaults.estate_family_story)).trim()
    };
}

/**
 * POST /api/traceability
 * Create a new traceability batch
 */
router.post('/', async (req, res) => {
    try {
        const data = buildBatchPayload(req.body || {});
        if (!data.batch_number) {
            return res.status(400).json({ success: false, error: 'Batch number (e.g. ROW-2026-001) is required.' });
        }
        if (!data.product_id) {
            return res.status(400).json({ success: false, error: 'Please select a linked store product.' });
        }

        const duplicate = await findBatchByNumber(data.batch_number);
        if (duplicate) {
            return res.status(409).json({ success: false, error: `Batch number "${data.batch_number}" already exists. Please use a unique batch number.` });
        }

        const id = req.body.id ? String(req.body.id).trim() : ('batch-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6));
        const now = new Date().toISOString();

        const args = [
            id, data.batch_number, data.product_id, data.is_active_on_shop ? 1 : 0,
            data.estate_name, data.region, data.gps_coordinates, JSON.stringify(data.garden_images), data.forest_connection_story,
            data.cultivation_area, data.tea_variety, data.cultivation_method, data.eco_friendly_practices, data.cultivation_image,
            data.plucking_date, data.plucking_method, data.harvested_quantity, data.plucking_image,
            data.harvest_temperature, data.harvest_humidity, data.harvest_rainfall, data.harvest_environmental_observations, data.harvest_env_image,
            data.manufacturing_date, data.manufacturing_process_overview, data.withering_details, data.hand_rolling_details, data.fermentation_details, data.drying_details, data.manufacturing_image,
            data.net_weight, data.packing_date, data.best_before_date, data.product_info_image,
            data.tasting_aroma, data.tasting_strength, data.tasting_finish,
            data.producer_story, data.family_photo_url, data.estate_family_story,
            now, now
        ];

        const insertSql = `
            INSERT OR REPLACE INTO traceability_batches (
                id, batch_number, product_id, is_active_on_shop,
                estate_name, region, gps_coordinates, garden_images, forest_connection_story,
                cultivation_area, tea_variety, cultivation_method, eco_friendly_practices, cultivation_image,
                plucking_date, plucking_method, harvested_quantity, plucking_image,
                harvest_temperature, harvest_humidity, harvest_rainfall, harvest_environmental_observations, harvest_env_image,
                manufacturing_date, manufacturing_process_overview, withering_details, hand_rolling_details, fermentation_details, drying_details, manufacturing_image,
                net_weight, packing_date, best_before_date, product_info_image,
                tasting_aroma, tasting_strength, tasting_finish,
                producer_story, family_photo_url, estate_family_story,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        if (isTursoAvailable()) {
            const stmts = [];
            if (data.is_active_on_shop) {
                stmts.push({
                    sql: 'UPDATE traceability_batches SET is_active_on_shop = 0, updated_at = ? WHERE product_id = ? AND id != ?',
                    args: [now, data.product_id, id]
                });
            }
            stmts.push({ sql: insertSql, args });
            const tursoRes = await batchTurso(stmts, 'write');
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Cloud database temporarily busy. Please click Publish again.' });
            }
        }
        try {
            if (data.is_active_on_shop) {
                db.prepare('UPDATE traceability_batches SET is_active_on_shop = 0, updated_at = ? WHERE product_id = ? AND id != ?').run(now, data.product_id, id);
            }
            db.prepare(insertSql).run(...args);
        } catch (e) {
            console.warn('⚠️ [SQLite] Traceability insert notice:', e.message);
        }

        const saved = await findBatchById(id) || formatBatchRow({ id, ...data, created_at: now, updated_at: now }, await fetchProductLookupMap());
        res.status(201).json({ success: true, data: saved, message: `Traceability batch ${data.batch_number} created.` });
    } catch (err) {
        if (err.message && err.message.includes('UNIQUE constraint')) {
            return res.status(409).json({ success: false, error: 'A batch with this batch number already exists.' });
        }
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * PUT /api/traceability/:id
 * Update an existing batch
 */
router.put('/:id', async (req, res) => {
    try {
        const batchId = req.params.id;
        const existing = await findBatchById(batchId);
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Traceability batch not found.' });
        }

        const data = buildBatchPayload(req.body || {}, existing);
        if (!data.batch_number || !data.product_id) {
            return res.status(400).json({ success: false, error: 'Batch number and linked product are required.' });
        }

        const dup = await findBatchByNumber(data.batch_number);
        if (dup && dup.id !== batchId) {
            return res.status(409).json({ success: false, error: `Batch number "${data.batch_number}" is already assigned to another batch.` });
        }

        const now = new Date().toISOString();
        const updateSql = `
            UPDATE traceability_batches SET
                batch_number = ?, product_id = ?, is_active_on_shop = ?,
                estate_name = ?, region = ?, gps_coordinates = ?, garden_images = ?, forest_connection_story = ?,
                cultivation_area = ?, tea_variety = ?, cultivation_method = ?, eco_friendly_practices = ?, cultivation_image = ?,
                plucking_date = ?, plucking_method = ?, harvested_quantity = ?, plucking_image = ?,
                harvest_temperature = ?, harvest_humidity = ?, harvest_rainfall = ?, harvest_environmental_observations = ?, harvest_env_image = ?,
                manufacturing_date = ?, manufacturing_process_overview = ?, withering_details = ?, hand_rolling_details = ?, fermentation_details = ?, drying_details = ?, manufacturing_image = ?,
                net_weight = ?, packing_date = ?, best_before_date = ?, product_info_image = ?,
                tasting_aroma = ?, tasting_strength = ?, tasting_finish = ?,
                producer_story = ?, family_photo_url = ?, estate_family_story = ?,
                updated_at = ?
            WHERE id = ?
        `;
        const args = [
            data.batch_number, data.product_id, data.is_active_on_shop ? 1 : 0,
            data.estate_name, data.region, data.gps_coordinates, JSON.stringify(data.garden_images), data.forest_connection_story,
            data.cultivation_area, data.tea_variety, data.cultivation_method, data.eco_friendly_practices, data.cultivation_image,
            data.plucking_date, data.plucking_method, data.harvested_quantity, data.plucking_image,
            data.harvest_temperature, data.harvest_humidity, data.harvest_rainfall, data.harvest_environmental_observations, data.harvest_env_image,
            data.manufacturing_date, data.manufacturing_process_overview, data.withering_details, data.hand_rolling_details, data.fermentation_details, data.drying_details, data.manufacturing_image,
            data.net_weight, data.packing_date, data.best_before_date, data.product_info_image,
            data.tasting_aroma, data.tasting_strength, data.tasting_finish,
            data.producer_story, data.family_photo_url, data.estate_family_story,
            now, batchId
        ];

        if (isTursoAvailable()) {
            const stmts = [];
            if (data.is_active_on_shop) {
                stmts.push({
                    sql: 'UPDATE traceability_batches SET is_active_on_shop = 0, updated_at = ? WHERE product_id = ? AND id != ?',
                    args: [now, data.product_id, batchId]
                });
            }
            stmts.push({ sql: updateSql, args });
            const tursoRes = await batchTurso(stmts, 'write');
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Cloud database temporarily busy. Please try saving again.' });
            }
        }
        try {
            if (data.is_active_on_shop) {
                db.prepare('UPDATE traceability_batches SET is_active_on_shop = 0, updated_at = ? WHERE product_id = ? AND id != ?').run(now, data.product_id, batchId);
            }
            db.prepare(updateSql).run(...args);
        } catch (e) {
            console.warn('⚠️ [SQLite] Traceability update notice:', e.message);
        }

        const updated = await findBatchById(batchId);
        res.json({ success: true, data: updated, message: `Traceability batch ${data.batch_number} updated.` });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * PATCH /api/traceability/:id/activate
 * Toggle active shop display status (guarantees single active batch per product)
 */
router.patch('/:id/activate', async (req, res) => {
    try {
        const batchId = req.params.id;
        const existing = await findBatchById(batchId);
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Traceability batch not found.' });
        }

        const makeActive = req.body && req.body.is_active_on_shop !== undefined
            ? Boolean(req.body.is_active_on_shop === true || req.body.is_active_on_shop === 1 || req.body.is_active_on_shop === '1' || req.body.is_active_on_shop === 'true')
            : true;

        const now = new Date().toISOString();
        if (isTursoAvailable()) {
            const stmts = [];
            if (makeActive) {
                stmts.push({
                    sql: 'UPDATE traceability_batches SET is_active_on_shop = 0, updated_at = ? WHERE product_id = ? AND id != ?',
                    args: [now, existing.product_id, batchId]
                });
            }
            stmts.push({
                sql: 'UPDATE traceability_batches SET is_active_on_shop = ?, updated_at = ? WHERE id = ?',
                args: [makeActive ? 1 : 0, now, batchId]
            });
            const tursoRes = await batchTurso(stmts, 'write');
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Cloud database temporarily busy. Please try again.' });
            }
        }
        try {
            if (makeActive) {
                db.prepare('UPDATE traceability_batches SET is_active_on_shop = 0, updated_at = ? WHERE product_id = ? AND id != ?').run(now, existing.product_id, batchId);
            }
            db.prepare('UPDATE traceability_batches SET is_active_on_shop = ?, updated_at = ? WHERE id = ?').run(makeActive ? 1 : 0, now, batchId);
        } catch (_) {}

        const updated = await findBatchById(batchId);
        res.json({ success: true, data: updated, message: makeActive ? `${existing.batch_number} is now active on Shop Now.` : `${existing.batch_number} deactivated from Shop Now.` });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * DELETE /api/traceability/:id
 */
router.delete('/:id', async (req, res) => {
    try {
        const batchId = req.params.id;
        if (isTursoAvailable()) {
            const tursoRes = await executeTurso('DELETE FROM traceability_batches WHERE id = ?', [batchId]);
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not delete traceability batch from Turso cloud database.' });
            }
        }
        try {
            db.prepare('DELETE FROM traceability_batches WHERE id = ?').run(batchId);
        } catch (_) {}
        res.json({ success: true, id: batchId, message: 'Traceability batch deleted successfully.' });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = {
    router,
    listAllBatches,
    findBatchByNumber,
    sanitizeBatchSlug
};
