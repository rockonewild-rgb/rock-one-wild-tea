const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const { db } = require('../db/database');
const { isTursoAvailable, queryTurso, executeTurso, batchTurso } = require('../db/turso');
const { 
    sendTourDepositReceivedAdminAlert, 
    sendTourPlacedCustomerEmail,
    sendTourGatePassEmail, 
    sendTourConfirmationEmails,
    buildTourGatePassPdfBuffer
} = require('../services/email');
const {
    TOUR_EXPERIENCE_GONGFU,
    TOUR_EXPERIENCE_SPECIAL,
    GONGFU_PACKAGE_NAME,
    SPECIAL_PACKAGE_NAME,
    GONGFU_TOUR_SLOTS,
    SPECIAL_TOUR_SLOTS,
    getSriLankaTodayIso,
    isValidTourIsoDate,
    isTourBookingActive,
    resolveTourExperienceType,
    normalizeTourSlotLabel,
    checkTourBookingConflict,
    buildDateAvailabilitySummary,
    withTourDateLock
} = require('../services/tourDateLock');
const { ensureUatCleanupApplied } = require('../services/uatCleanup');
const {
    toMediaProxyUrl,
    rehydrateMediaValue,
    setPrivateNoStoreHeaders,
    setPublicCacheHeaders
} = require('../services/mediaStore');

const CANONICAL_TOUR_SLOTS = SPECIAL_TOUR_SLOTS;

let cachedGongfuJpeg = null;

/**
 * GET /api/tours/gongfu-image
 * Serves images/New folder/IMG_1315.HEIC as browser-ready JPEG (and caches IMG_1315.HEIC.jpeg locally when writable).
 */
router.get('/gongfu-image', async (req, res) => {
    try {
        const folderDir = path.join(__dirname, '..', '..', 'images', 'New folder');
        const cachedStaticJpg = path.join(folderDir, 'IMG_1315.HEIC.jpeg');
        const sourceHeic = path.join(folderDir, 'IMG_1315.HEIC');

        if (fs.existsSync(cachedStaticJpg)) {
            res.setHeader('Content-Type', 'image/jpeg');
            res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
            return res.sendFile(cachedStaticJpg);
        }

        if (cachedGongfuJpeg) {
            res.setHeader('Content-Type', 'image/jpeg');
            res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
            return res.send(cachedGongfuJpeg);
        }

        if (!fs.existsSync(sourceHeic)) {
            const fallbackWebp = path.join(__dirname, '..', '..', 'images', 'Tour', 'web', 'IMG_3433.webp');
            if (fs.existsSync(fallbackWebp)) {
                res.setHeader('Content-Type', 'image/webp');
                return res.sendFile(fallbackWebp);
            }
            return res.status(404).json({ success: false, error: 'Gongfu experience photo not found.' });
        }

        const convert = require('heic-convert');
        const inputBuffer = await fs.promises.readFile(sourceHeic);
        const outputBuffer = await convert({
            buffer: inputBuffer,
            format: 'JPEG',
            quality: 0.92
        });
        cachedGongfuJpeg = Buffer.from(outputBuffer);

        try {
            await fs.promises.writeFile(cachedStaticJpg, cachedGongfuJpeg);
        } catch (_) {}

        res.setHeader('Content-Type', 'image/jpeg');
        res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
        return res.send(cachedGongfuJpeg);
    } catch (err) {
        console.warn('⚠️ Gongfu HEIC image conversion fallback:', err.message);
        const fallbackWebp = path.join(__dirname, '..', '..', 'images', 'Tour', 'web', 'IMG_3433.webp');
        if (fs.existsSync(fallbackWebp)) {
            res.setHeader('Content-Type', 'image/webp');
            return res.sendFile(fallbackWebp);
        }
        return res.status(500).json({ success: false, error: 'Failed to serve Gongfu experience image.' });
    }
});

async function fetchAllTourBookingsForAvailability() {
    if (isTursoAvailable()) {
        try {
            const rows = await queryTurso('SELECT id, tour_date, time_slot, package_name, guest_count, status, guest_name, created_at FROM tour_bookings ORDER BY created_at DESC');
            if (Array.isArray(rows)) return rows;
        } catch (_) {}
    }
    try {
        return db.prepare('SELECT id, tour_date, time_slot, package_name, guest_count, status, guest_name, created_at FROM tour_bookings ORDER BY created_at DESC').all() || [];
    } catch (_) {
        return [];
    }
}

function buildReservedDatesMap(rows) {
    const reservedDates = {};
    const byDateBookings = {};
    (rows || []).forEach(r => {
        if (!r || !r.tour_date || !isTourBookingActive(r)) return;
        const dateKey = String(r.tour_date).trim();
        const expType = resolveTourExperienceType(r.package_name || r.experience_type, r.time_slot);
        const normSlot = normalizeTourSlotLabel(r.time_slot, expType);
        const item = {
            date: dateKey,
            experienceType: expType,
            packageName: r.package_name || (expType === TOUR_EXPERIENCE_SPECIAL ? SPECIAL_PACKAGE_NAME : GONGFU_PACKAGE_NAME),
            timeSlot: normSlot,
            bookingId: r.id,
            status: r.status || 'deposit_pending',
            guestCount: Number(r.guest_count) || 1
        };
        if (!byDateBookings[dateKey]) byDateBookings[dateKey] = [];
        byDateBookings[dateKey].push(item);

        if (!reservedDates[dateKey] || expType === TOUR_EXPERIENCE_SPECIAL) {
            reservedDates[dateKey] = {
                ...item,
                bookings: byDateBookings[dateKey]
            };
        } else {
            reservedDates[dateKey].bookings = byDateBookings[dateKey];
        }
    });
    return { reservedDates, byDateBookings };
}

/**
 * GET /api/tours/settings
 * Retrieves persisted tour operations & pricing configuration
 */
router.get('/settings', async (req, res) => {
    setPublicCacheHeaders(req, res, 120, 600);
    try {
        let settingsRow = null;
        if (isTursoAvailable()) {
            try {
                const tursoRows = await queryTurso('SELECT value FROM tour_settings WHERE key = ?', ['main_tour_config']);
                if (Array.isArray(tursoRows) && tursoRows[0]) {
                    settingsRow = tursoRows[0];
                }
            } catch (te) {}
        }
        if (!settingsRow) {
            try {
                settingsRow = db.prepare('SELECT value FROM tour_settings WHERE key = ?').get('main_tour_config');
            } catch (e) {}
        }
        if (settingsRow && settingsRow.value) {
            const parsedSettings = typeof settingsRow.value === 'string' ? JSON.parse(settingsRow.value) : settingsRow.value;
            if (parsedSettings && !parsedSettings.maxCapacityVersion && Number(parsedSettings.maxCapacity) === 8) {
                parsedSettings.maxCapacity = 10;
            }
            return res.json({
                success: true,
                data: parsedSettings
            });
        }
        res.json({ success: true, data: null });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * POST /api/tours/settings
 * Updates and persists tour operations & pricing configuration
 */
router.post('/settings', async (req, res) => {
    try {
        const settings = req.body || {};
        const valStr = JSON.stringify(settings);
        const nowIso = new Date().toISOString();

        try {
            db.prepare('CREATE TABLE IF NOT EXISTS tour_settings (key TEXT PRIMARY KEY, value TEXT, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP)').run();
            db.prepare('INSERT OR REPLACE INTO tour_settings (key, value, updated_at) VALUES (?, ?, ?)').run('main_tour_config', valStr, nowIso);
        } catch (e) {
            console.warn('SQLite tour_settings save notice:', e.message);
        }

        if (isTursoAvailable()) {
            await executeTurso('CREATE TABLE IF NOT EXISTS tour_settings (key TEXT PRIMARY KEY, value TEXT, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP)');
            const tursoRes = await executeTurso('INSERT OR REPLACE INTO tour_settings (key, value, updated_at) VALUES (?, ?, ?)', ['main_tour_config', valStr, nowIso]);
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not persist tour configuration in Turso cloud database.' });
            }
        }

        res.json({
            success: true,
            message: 'Tour configuration successfully persisted.',
            data: settings
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

const DEFAULT_CANONICAL_TOUR_SLOTS = [
    ...GONGFU_TOUR_SLOTS.map((timeSlot, idx) => ({
        id: `gongfu-${String(idx + 1).padStart(2, '0')}`,
        tour_date: 'Daily',
        time_slot: timeSlot,
        name: GONGFU_PACKAGE_NAME,
        category: 'gongfu_experience',
        max_capacity: 10,
        booked_seats: 0,
        price_usd: 4.75
    })),
    ...SPECIAL_TOUR_SLOTS.map((timeSlot, idx) => ({
        id: `special-${String(idx + 1).padStart(2, '0')}`,
        tour_date: 'Daily',
        time_slot: timeSlot,
        name: SPECIAL_PACKAGE_NAME,
        category: 'special_experience',
        max_capacity: 10,
        booked_seats: 0,
        price_usd: 4.75
    }))
];

function isLegacySampleSlotList(rows) {
    if (!Array.isArray(rows) || rows.length === 0) return false;
    const legacyTimes = new Set(['11:00 AM', '01:30 PM', '03:30 PM', '10:00 AM - 11:30 AM', '01:00 PM - 02:30 PM', '10:15 AM - 11:15 AM']);
    const hasLegacyTime = rows.some(s => legacyTimes.has(String(s.time_slot || '').trim()));
    const hasLegacyTour4 = rows.some(s => String(s.id || '') === 'tour-04');
    const allDefaultOldPrice = rows.every(s => ['tour-01', 'tour-02', 'tour-03', 'tour-04'].includes(String(s.id || '')) && Number(s.price_usd) === 65);
    const isOldSingleExperience3Slots = rows.length <= 3 && rows.every(s => ['tour-01', 'tour-02', 'tour-03'].includes(String(s.id || ''))) && !rows.some(s => String(s.id || '').startsWith('gongfu-'));
    return hasLegacyTime || hasLegacyTour4 || allDefaultOldPrice || isOldSingleExperience3Slots;
}

async function fetchOrRepairTourSlots(dateFilter = '') {
    let rows = null;
    if (isTursoAvailable()) {
        try {
            let query = 'SELECT * FROM tour_slots WHERE is_active = 1';
            const params = [];
            if (dateFilter) {
                query += ' AND tour_date = ?';
                params.push(dateFilter);
            }
            query += ' ORDER BY tour_date ASC, id ASC';
            const tursoRows = await queryTurso(query, params);
            if (Array.isArray(tursoRows)) {
                if (!dateFilter && (tursoRows.length === 0 || isLegacySampleSlotList(tursoRows))) {
                    await executeTurso("DELETE FROM tour_slots WHERE id IN ('tour-01','tour-02','tour-03','tour-04')");
                    for (const t of DEFAULT_CANONICAL_TOUR_SLOTS) {
                        await executeTurso(`
                            INSERT OR REPLACE INTO tour_slots (id, tour_date, time_slot, name, category, max_capacity, booked_seats, price_usd, is_active)
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
                        `, [t.id, t.tour_date, t.time_slot, t.name, t.category, t.max_capacity, 0, t.price_usd]);
                    }
                    rows = DEFAULT_CANONICAL_TOUR_SLOTS.map(t => ({ ...t, is_active: 1 }));
                } else {
                    rows = tursoRows;
                }
            }
        } catch (_) {}
    }

    if (!rows) {
        let query = 'SELECT * FROM tour_slots WHERE is_active = 1';
        const params = [];
        if (dateFilter) {
            query += ' AND tour_date = ?';
            params.push(dateFilter);
        }
        query += ' ORDER BY tour_date ASC, id ASC';
        let localRows = db.prepare(query).all(...params);
        if (!dateFilter && (localRows.length === 0 || isLegacySampleSlotList(localRows))) {
            try {
                db.prepare("DELETE FROM tour_slots WHERE id IN ('tour-01','tour-02','tour-03','tour-04')").run();
                const ins = db.prepare(`
                    INSERT OR REPLACE INTO tour_slots (id, tour_date, time_slot, name, category, max_capacity, booked_seats, price_usd, is_active)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
                `);
                DEFAULT_CANONICAL_TOUR_SLOTS.forEach(t => {
                    ins.run(t.id, t.tour_date, t.time_slot, t.name, t.category, t.max_capacity, 0, t.price_usd);
                });
                localRows = DEFAULT_CANONICAL_TOUR_SLOTS.map(t => ({ ...t, is_active: 1 }));
            } catch (_) {}
        }
        rows = localRows;
    }

    return rows.map(s => {
        const cap = Number(s.max_capacity) === 8 || Number(s.max_capacity) === 12 ? 10 : (Number(s.max_capacity) || 10);
        const expType = resolveTourExperienceType(s.category || s.name, s.time_slot);
        const slotTime = normalizeTourSlotLabel(s.time_slot || (expType === TOUR_EXPERIENCE_SPECIAL ? '9:30 AM' : '8:30 AM - 9:30 AM'), expType);
        return {
            ...s,
            category: s.category || (expType === TOUR_EXPERIENCE_SPECIAL ? 'special_experience' : 'gongfu_experience'),
            experience_type: expType,
            time_slot: slotTime,
            max_capacity: cap,
            booked_seats: Number(s.booked_seats) || 0,
            available_seats: Math.max(0, cap - (Number(s.booked_seats) || 0))
        };
    });
}

/**
 * GET /api/tours/slots
 */
router.get('/slots', async (req, res) => {
    setTourNoCacheHeaders(res);
    try {
        const { date } = req.query;
        const data = await fetchOrRepairTourSlots(date ? String(date).trim() : '');
        return res.json({
            success: true,
            count: data.length,
            data,
            source: isTursoAvailable() ? 'turso' : 'sqlite'
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * POST /api/tours/slots
 */
router.post('/slots', async (req, res) => {
    setTourNoCacheHeaders(res);
    try {
        const body = req.body || {};
        const slotId = String(body.id || ('tour-' + Date.now().toString(36))).trim();
        const pkgName = String(body.name || body.package || GONGFU_PACKAGE_NAME).replace(/^\s*0?[12]\.\s*/, '').trim();
        const expType = resolveTourExperienceType(body.experienceType || body.experience_type || body.category || pkgName, body.time_slot || body.timeSlot);
        const category = body.category || (expType === TOUR_EXPERIENCE_SPECIAL ? 'special_experience' : 'gongfu_experience');
        const timeSlot = normalizeTourSlotLabel(body.time_slot || body.timeSlot || (expType === TOUR_EXPERIENCE_SPECIAL ? '9:30 AM' : GONGFU_TOUR_SLOTS[0]), expType);
        const maxCap = Math.max(1, Math.min(50, parseInt(body.max_capacity, 10) || 10));
        const bookedSeats = Math.max(0, parseInt(body.booked_seats, 10) || 0);
        const priceUsd = Number(body.price_usd ?? body.price ?? 4.75) || 4.75;
        const tourDate = String(body.tour_date || 'Daily').trim();

        if (isTursoAvailable()) {
            await executeTurso(`
                INSERT OR REPLACE INTO tour_slots (id, tour_date, time_slot, name, category, max_capacity, booked_seats, price_usd, is_active)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
            `, [slotId, tourDate, timeSlot, pkgName, category, maxCap, bookedSeats, priceUsd]);
        }
        try {
            db.prepare(`
                INSERT OR REPLACE INTO tour_slots (id, tour_date, time_slot, name, category, max_capacity, booked_seats, price_usd, is_active)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
            `).run(slotId, tourDate, timeSlot, pkgName, category, maxCap, bookedSeats, priceUsd);
        } catch (_) {}

        return res.json({
            success: true,
            data: { id: slotId, tour_date: tourDate, time_slot: timeSlot, name: pkgName, category, experience_type: expType, max_capacity: maxCap, booked_seats: bookedSeats, price_usd: priceUsd, is_active: 1 }
        });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * PUT /api/tours/slots/:id
 */
router.put('/slots/:id', async (req, res) => {
    setTourNoCacheHeaders(res);
    try {
        const slotId = String(req.params.id || '').trim();
        const body = req.body || {};
        const rows = await fetchOrRepairTourSlots('');
        const cur = rows.find(r => String(r.id) === slotId) || { id: slotId, tour_date: 'Daily', time_slot: GONGFU_TOUR_SLOTS[0], name: GONGFU_PACKAGE_NAME, category: 'gongfu_experience', max_capacity: 10, booked_seats: 0, price_usd: 4.75 };
        const pkgName = body.name || body.package ? String(body.name || body.package).replace(/^\s*0?[12]\.\s*/, '').trim() : cur.name;
        const expType = resolveTourExperienceType(body.experienceType || body.experience_type || body.category || pkgName || cur.category, body.time_slot || body.timeSlot || cur.time_slot);
        const category = body.category || (expType === TOUR_EXPERIENCE_SPECIAL ? 'special_experience' : 'gongfu_experience');
        const timeSlot = body.time_slot || body.timeSlot ? normalizeTourSlotLabel(body.time_slot || body.timeSlot, expType) : cur.time_slot;
        const maxCap = body.max_capacity !== undefined ? Math.max(1, Math.min(50, parseInt(body.max_capacity, 10) || 10)) : undefined;
        const bookedSeats = body.booked_seats !== undefined ? Math.max(0, parseInt(body.booked_seats, 10) || 0) : undefined;
        const priceUsd = body.price_usd !== undefined || body.price !== undefined ? Number(body.price_usd ?? body.price) : undefined;

        const merged = {
            id: slotId,
            tour_date: String(body.tour_date || cur.tour_date || 'Daily'),
            time_slot: timeSlot || cur.time_slot,
            name: pkgName || cur.name,
            category,
            experience_type: expType,
            max_capacity: maxCap !== undefined ? maxCap : cur.max_capacity,
            booked_seats: bookedSeats !== undefined ? bookedSeats : cur.booked_seats,
            price_usd: priceUsd !== undefined && !isNaN(priceUsd) ? priceUsd : cur.price_usd
        };

        if (isTursoAvailable()) {
            await executeTurso(`
                INSERT OR REPLACE INTO tour_slots (id, tour_date, time_slot, name, category, max_capacity, booked_seats, price_usd, is_active)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
            `, [merged.id, merged.tour_date, merged.time_slot, merged.name, merged.category, merged.max_capacity, merged.booked_seats, merged.price_usd]);
        }
        try {
            db.prepare(`
                INSERT OR REPLACE INTO tour_slots (id, tour_date, time_slot, name, category, max_capacity, booked_seats, price_usd, is_active)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
            `).run(merged.id, merged.tour_date, merged.time_slot, merged.name, merged.category, merged.max_capacity, merged.booked_seats, merged.price_usd);
        } catch (_) {}

        return res.json({ success: true, data: merged });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * DELETE /api/tours/slots/:id
 */
router.delete('/slots/:id', async (req, res) => {
    setTourNoCacheHeaders(res);
    try {
        const slotId = String(req.params.id || '').trim();
        if (isTursoAvailable()) {
            await executeTurso('DELETE FROM tour_slots WHERE id = ?', [slotId]);
        }
        try {
            db.prepare('DELETE FROM tour_slots WHERE id = ?').run(slotId);
        } catch (_) {}
        return res.json({ success: true, id: slotId });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * GET /api/tours/availability
 * Returns reserved dates under the One Group Per Day policy and per-slot availability.
 */
router.get('/availability', async (req, res) => {
    setTourNoCacheHeaders(res);
    try {
        await ensureUatCleanupApplied();
        const rows = await fetchAllTourBookingsForAvailability();
        const { reservedDates, byDateBookings } = buildReservedDatesMap(rows);
        const queryDate = req.query && req.query.date ? String(req.query.date).trim() : '';

        const dateSummaries = {};
        Object.keys(byDateBookings).forEach(dKey => {
            dateSummaries[dKey] = buildDateAvailabilitySummary(rows, dKey);
        });
        const selectedSummary = queryDate ? buildDateAvailabilitySummary(rows, queryDate) : null;

        res.json({
            success: true,
            maxGroupSize: 10,
            oneGroupPerDay: true,
            experiences: [
                {
                    id: TOUR_EXPERIENCE_GONGFU,
                    order: 1,
                    name: GONGFU_PACKAGE_NAME,
                    operatingHours: '8:30 AM – 7:00 PM',
                    duration: '1 Hour',
                    slots: GONGFU_TOUR_SLOTS
                },
                {
                    id: TOUR_EXPERIENCE_SPECIAL,
                    order: 2,
                    name: SPECIAL_PACKAGE_NAME,
                    operatingHours: '9:30 AM / 11:30 AM / 2:00 PM',
                    duration: 'Approximately 1.5–2 hours',
                    oneGroupPerDay: true,
                    slots: SPECIAL_TOUR_SLOTS
                }
            ],
            slots: SPECIAL_TOUR_SLOTS,
            gongfuSlots: GONGFU_TOUR_SLOTS,
            specialSlots: SPECIAL_TOUR_SLOTS,
            reservedDates,
            dateSummaries,
            selectedDate: selectedSummary ? {
                ...selectedSummary,
                isDateReserved: selectedSummary.specialBooked,
                reservedSlot: selectedSummary.specialBookedSlot,
                availableSlots: selectedSummary.specialSlots.filter(s => s.available).map(s => s.slot)
            } : null
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * POST /api/tours/book
 * Creates a tour booking for Experience 01 (Gongfu 1HR) or Experience 02 (One Family Special)
 * Enforces cross-experience conflict blocking + 1-group/day for Experience 02, and notifies rockonewild@gmail.com + guest.
 */
router.post('/book', async (req, res) => {
    try {
        const {
            id: customId,
            tour_slot_id, tour_date, time_slot,
            guest_name, guest_email, guest_phone,
            guest_count = 1, notes = '', slip_image = '',
            package_name = '', experience_type = '', experienceType = '',
            visitor_country = '', country = '',
            total_price = 0,
            currency_code = 'USD', total_in_currency = 0,
            payment_method = 'bank'
        } = req.body;

        if (!tour_date || !time_slot || !guest_name || !guest_email) {
            return res.status(400).json({
                success: false,
                error: 'tour_date, time_slot, guest_name, and guest_email are required.'
            });
        }

        const cleanDate = String(tour_date).trim();
        if (!isValidTourIsoDate(cleanDate)) {
            return res.status(400).json({
                success: false,
                code: 'INVALID_TOUR_DATE',
                error: 'Please select a valid visit date (YYYY-MM-DD).'
            });
        }
        const todayLk = getSriLankaTodayIso();
        if (cleanDate < todayLk) {
            return res.status(400).json({
                success: false,
                code: 'PAST_TOUR_DATE',
                error: `Cannot book a past date (${cleanDate}). Advance booking is required.`
            });
        }

        const resolvedExpType = resolveTourExperienceType(experience_type || experienceType || package_name, time_slot);
        const normalizedSlot = normalizeTourSlotLabel(time_slot, resolvedExpType);

        if (resolvedExpType === TOUR_EXPERIENCE_SPECIAL) {
            if (!SPECIAL_TOUR_SLOTS.includes(normalizedSlot)) {
                return res.status(400).json({
                    success: false,
                    code: 'INVALID_TIME_SLOT',
                    error: 'Invalid time slot for ONE FAMILY. ONE ESTATE. ONE SPECIAL EXPERIENCE. Only 9:30 AM, 11:30 AM, or 2:00 PM can be reserved.'
                });
            }
        } else if (!GONGFU_TOUR_SLOTS.includes(normalizedSlot) && !normalizedSlot.includes(' - ')) {
            return res.status(400).json({
                success: false,
                code: 'INVALID_TIME_SLOT',
                error: 'Invalid time slot for Gongfu-Style Black Tea Brewing Experience (8:30 AM – 7:00 PM, 1-hour slots).'
            });
        }

        const cleanPkgName = String(
            package_name || (resolvedExpType === TOUR_EXPERIENCE_SPECIAL ? SPECIAL_PACKAGE_NAME : GONGFU_PACKAGE_NAME)
        ).replace(/^\s*0?[12]\.\s*/, '').trim();

        const count = Math.max(1, Math.min(10, Number(guest_count) || 1));

        // Load configured per-person Foreign vs Local rules from tour_settings
        let tourCfg = {};
        try {
            let cfgRow = null;
            if (isTursoAvailable()) {
                const tCfg = await queryTurso('SELECT value FROM tour_settings WHERE key = ?', ['main_tour_config']);
                if (Array.isArray(tCfg) && tCfg[0]) cfgRow = tCfg[0];
            }
            if (!cfgRow) {
                cfgRow = db.prepare('SELECT value FROM tour_settings WHERE key = ?').get('main_tour_config');
            }
            if (cfgRow && cfgRow.value) {
                tourCfg = typeof cfgRow.value === 'string' ? JSON.parse(cfgRow.value) : cfgRow.value;
            }
        } catch (_) {}

        const rawCountry = String(visitor_country || country || '').trim();
        const notesCountryMatch = String(notes || '').match(/Country:\s*([^|]+)/i);
        const resolvedCountry = rawCountry || (notesCountryMatch ? notesCountryMatch[1].trim() : (String(currency_code).toUpperCase() === 'LKR' ? 'Sri Lanka' : 'Worldwide'));
        const isLocalVisitor = resolvedCountry.toLowerCase() === 'sri lanka' || resolvedCountry.toLowerCase() === 'local';
        const promoEnd = String(tourCfg.gongfuPromoEndDate || '').trim();
        const promoDateValid = !promoEnd || todayLk <= promoEnd;
        const foreignFreeActive = promoDateValid && (tourCfg.gongfuForeignFreeEnabled !== undefined ? Boolean(tourCfg.gongfuForeignFreeEnabled) : (tourCfg.gongfuPromoFreeEnabled !== undefined ? Boolean(tourCfg.gongfuPromoFreeEnabled) : true));
        const localFreeActive = promoDateValid && Boolean(tourCfg.gongfuLocalFreeEnabled);
        const configuredLocalLkr = Math.max(0, Number(tourCfg.gongfuLocalPriceLkr ?? tourCfg.gongfuPriceLkr ?? tourCfg.priceLkr ?? 1450));
        const configuredForeignUsd = Math.max(0, Number(tourCfg.gongfuForeignPriceUsd ?? tourCfg.gongfuPriceUsd ?? tourCfg.priceUsd ?? 4.75));
        const isFreeAllowedForVisitor = resolvedExpType === TOUR_EXPERIENCE_GONGFU
            ? (isLocalVisitor ? (localFreeActive || configuredLocalLkr <= 0) : (foreignFreeActive || configuredForeignUsd <= 0))
            : false;

        const defaultUnitUsd = resolvedExpType === TOUR_EXPERIENCE_GONGFU
            ? (isLocalVisitor ? Number((configuredLocalLkr / 305).toFixed(2)) : configuredForeignUsd)
            : Number(tourCfg.specialPriceUsd ?? 4.75);
        const rawTotalUsd = total_price !== undefined && total_price !== null && total_price !== '' && !isNaN(Number(total_price))
            ? Math.max(0, Number(total_price))
            : (isFreeAllowedForVisitor ? 0 : count * defaultUnitUsd);
        const rawTotalInCurr = total_in_currency !== undefined && total_in_currency !== null && total_in_currency !== '' && !isNaN(Number(total_in_currency))
            ? Math.max(0, Number(total_in_currency))
            : (isFreeAllowedForVisitor ? 0 : (String(currency_code).toUpperCase() === 'LKR' ? count * configuredLocalLkr : rawTotalUsd));

        const bookingId = customId || ('TB-' + Date.now().toString(36).toUpperCase());
        const payMethodClean = String(payment_method || 'bank').trim().toLowerCase();
        const isCard = payMethodClean === 'card';
        const wantsComplimentary = payMethodClean === 'complimentary' || payMethodClean === 'free_promo' || rawTotalUsd === 0;
        if (wantsComplimentary && !isFreeAllowedForVisitor) {
            return res.status(400).json({
                success: false,
                code: 'COMPLIMENTARY_FOREIGN_ONLY',
                error: isLocalVisitor
                    ? `Free entry applies to foreign visitors only. Please proceed with the Sri Lankan Local guest rate (Rs ${configuredLocalLkr.toLocaleString()} LKR / person).`
                    : 'This session requires payment confirmation.'
            });
        }
        const isComplimentary = wantsComplimentary && isFreeAllowedForVisitor;
        const initialStatus = (isCard || isComplimentary) ? 'confirmed' : 'deposit_pending';

        const bookingRecord = {
            id: bookingId,
            tour_slot_id: tour_slot_id || null,
            tour_date: cleanDate,
            time_slot: normalizedSlot,
            experience_type: resolvedExpType,
            guest_name,
            guest_email,
            guest_phone: guest_phone || '',
            guest_count: count,
            notes: notes || '',
            slip_image: slip_image || '',
            package_name: cleanPkgName,
            total_price: rawTotalUsd,
            currency_code: currency_code || 'USD',
            total_in_currency: rawTotalInCurr,
            payment_method: isComplimentary ? 'complimentary' : (payment_method || 'bank'),
            status: initialStatus
        };

        const lockOutcome = await withTourDateLock(cleanDate, async () => {
            const allRows = await fetchAllTourBookingsForAvailability();
            let sqliteRows = [];
            try {
                sqliteRows = db.prepare('SELECT id, tour_date, time_slot, package_name, guest_count, status FROM tour_bookings WHERE tour_date = ?').all(cleanDate) || [];
            } catch (_) {}

            const combinedRows = [...(Array.isArray(allRows) ? allRows : []), ...sqliteRows];
            const conflict = checkTourBookingConflict({
                existingRows: combinedRows,
                targetDate: cleanDate,
                targetSlot: normalizedSlot,
                targetExperienceType: resolvedExpType,
                targetPackageName: cleanPkgName,
                excludeBookingId: bookingId
            });
            if (conflict) {
                return {
                    status: 409,
                    body: {
                        success: false,
                        code: conflict.code,
                        error: conflict.error,
                        reservedDate: conflict.reservedDate,
                        reservedSlot: conflict.reservedSlot,
                        conflictExperience: conflict.conflictExperience
                    }
                };
            }

            // 1. Insert into Turso Cloud (Primary)
            if (isTursoAvailable()) {
                const tursoRes = await executeTurso(`
                    INSERT OR REPLACE INTO tour_bookings (id, tour_slot_id, tour_date, time_slot, guest_name, guest_email, guest_phone, guest_count, notes, slip_image, status, total_price, currency_code, total_in_currency, package_name, payment_method)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `, [
                    bookingId, tour_slot_id || null, cleanDate, normalizedSlot, guest_name, guest_email, guest_phone || '', count,
                    notes, slip_image || '', initialStatus, bookingRecord.total_price, bookingRecord.currency_code,
                    bookingRecord.total_in_currency, bookingRecord.package_name, bookingRecord.payment_method
                ]);
                if (!tursoRes) {
                    return { status: 503, body: { success: false, error: 'Could not save tour booking to Turso cloud database.' } };
                }

                // Multi-instance atomic race verification across serverless workers
                try {
                    const verifyRows = await queryTurso(
                        'SELECT id, tour_date, time_slot, package_name, status, created_at FROM tour_bookings WHERE tour_date = ? ORDER BY created_at ASC, id ASC',
                        [cleanDate]
                    );
                    const olderRows = (Array.isArray(verifyRows) ? verifyRows : []).filter(r => r && String(r.id) !== String(bookingId));
                    const raceConflict = checkTourBookingConflict({
                        existingRows: olderRows,
                        targetDate: cleanDate,
                        targetSlot: normalizedSlot,
                        targetExperienceType: resolvedExpType,
                        targetPackageName: cleanPkgName,
                        excludeBookingId: bookingId
                    });
                    if (raceConflict) {
                        const mine = (verifyRows || []).find(r => String(r.id) === String(bookingId));
                        const blocker = (verifyRows || []).find(r => String(r.id) === String(raceConflict.bookingId));
                        if (mine && blocker && String(blocker.created_at || '') <= String(mine.created_at || '')) {
                            await executeTurso('DELETE FROM tour_bookings WHERE id = ?', [bookingId]);
                            return {
                                status: 409,
                                body: {
                                    success: false,
                                    code: raceConflict.code,
                                    error: raceConflict.error,
                                    reservedDate: raceConflict.reservedDate,
                                    reservedSlot: raceConflict.reservedSlot,
                                    conflictExperience: raceConflict.conflictExperience
                                }
                            };
                        }
                    }
                } catch (_) {}

                if (tour_slot_id) {
                    await executeTurso('UPDATE tour_slots SET booked_seats = booked_seats + ? WHERE id = ?', [count, tour_slot_id]);
                }
            }

            // 2. Local SQLite (Fallback)
            try {
                db.prepare(`
                    INSERT OR REPLACE INTO tour_bookings (id, tour_slot_id, tour_date, time_slot, guest_name, guest_email, guest_phone, guest_count, notes, slip_image, status, total_price, currency_code, total_in_currency, package_name, payment_method)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `).run(
                    bookingId, tour_slot_id, cleanDate, normalizedSlot, guest_name, guest_email, guest_phone, count,
                    notes, slip_image || '', initialStatus, bookingRecord.total_price, bookingRecord.currency_code,
                    bookingRecord.total_in_currency, bookingRecord.package_name, bookingRecord.payment_method
                );

                if (tour_slot_id) {
                    db.prepare('UPDATE tour_slots SET booked_seats = booked_seats + ? WHERE id = ?').run(count, tour_slot_id);
                }
            } catch (e) {}

            return { status: 201 };
        });

        if (lockOutcome && lockOutcome.status !== 201) {
            return res.status(lockOutcome.status).json(lockOutcome.body);
        }

        // Dispatch Step 1 (Admin + Customer Tour Booking Placed) + if instantly paid with card or complimentary promo, Step 2 (Gate Pass)
        let emailStatus = { admin: null, customerStep1: null, customerStep2: null };
        try {
            emailStatus.admin = await sendTourDepositReceivedAdminAlert(bookingRecord);
            emailStatus.customerStep1 = await sendTourPlacedCustomerEmail(bookingRecord);
            if (isCard || isComplimentary) {
                emailStatus.customerStep2 = await sendTourGatePassEmail(bookingRecord);
            }
        } catch (mailErr) {
            console.error('⚠️ Tour deposit email dispatch error:', mailErr.message);
        }

        res.status(201).json({
            success: true,
            message: 'Tour booking received. Estate Concierge desk notified at rockonewild@gmail.com.',
            booking_id: bookingId,
            status: initialStatus,
            gatepass_pdf_url: `/api/tours/bookings/${encodeURIComponent(bookingId)}/gatepass.pdf`,
            data: bookingRecord,
            email_delivery: emailStatus
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * POST /api/tours/bookings/:id/confirm
 * Admin review & payment approval -> Updates status to 'confirmed' and automatically emails Gate Pass to customer.
 */
router.post('/bookings/:id/confirm', async (req, res) => {
    try {
        const bookingId = req.params.id;
        const { note = 'Deposit slip verified by Admin' } = req.body;
        const nowIso = new Date().toISOString();

        let booking = null;

        // 1. Try fetching from Turso Cloud
        if (isTursoAvailable()) {
            try {
                const tRows = await queryTurso('SELECT * FROM tour_bookings WHERE id = ? LIMIT 1', [bookingId]);
                if (Array.isArray(tRows) && tRows[0]) booking = tRows[0];
            } catch (_) {}
        }

        // 2. Fallback to SQLite
        if (!booking) {
            try {
                booking = db.prepare('SELECT * FROM tour_bookings WHERE id = ?').get(bookingId);
            } catch (e) {}
        }

        if (!booking) {
            // Also check if ID matches in orders table (Turso then SQLite)
            let ord = null;
            if (isTursoAvailable()) {
                try {
                    const oRows = await queryTurso('SELECT * FROM orders WHERE id = ? LIMIT 1', [bookingId]);
                    if (Array.isArray(oRows) && oRows[0]) ord = oRows[0];
                } catch (_) {}
            }
            if (!ord) {
                try {
                    ord = db.prepare('SELECT * FROM orders WHERE id = ? OR booking_id = ?').get(bookingId, bookingId);
                } catch (e) {}
            }
            if (ord) {
                booking = {
                    id: bookingId,
                    guest_name: ord.customer_name,
                    guest_email: ord.customer_email,
                    guest_phone: ord.customer_phone,
                    tour_date: ord.tour_date || 'Confirmed Reservation',
                    time_slot: ord.time_slot || '10:00 AM - 11:30 AM',
                    guest_count: 1,
                    package_name: ord.bespoke_notes || 'Estate Factory Tour & Cupping',
                    status: 'confirmed'
                };
            }
        }

        if (!booking) {
            // Create minimal record for dispatch if not found
            booking = {
                id: bookingId,
                guest_name: req.body.guest_name || req.body.customer_name || 'Estate Guest',
                guest_email: req.body.guest_email || req.body.email || req.body.customer_email || '',
                tour_date: req.body.tour_date || 'Confirmed Date',
                time_slot: req.body.time_slot || '10:00 AM - 11:30 AM',
                guest_count: req.body.guest_count || 1,
                package_name: req.body.package_name || 'Highland Estate Factory Tour & Cupping',
                status: 'confirmed'
            };
        }

        // Enforce cross-experience overlap & One Group Per Day rules when confirming
        const bookingDateStr = booking && booking.tour_date ? String(booking.tour_date).trim() : '';
        if (isValidTourIsoDate(bookingDateStr)) {
            const availRows = await fetchAllTourBookingsForAvailability();
            const confirmExpType = resolveTourExperienceType(booking.package_name || booking.experience_type, booking.time_slot);
            const confirmSlot = normalizeTourSlotLabel(booking.time_slot, confirmExpType);
            const conflict = checkTourBookingConflict({
                existingRows: availRows,
                targetDate: bookingDateStr,
                targetSlot: confirmSlot,
                targetExperienceType: confirmExpType,
                targetPackageName: booking.package_name || '',
                excludeBookingId: bookingId
            });
            if (conflict) {
                return res.status(409).json({
                    success: false,
                    code: conflict.code,
                    error: `Cannot confirm ${bookingId}: ${conflict.error}`
                });
            }
        }

        // Update Turso Cloud (Primary)
        if (isTursoAvailable()) {
            const tursoRes = await executeTurso(`
                UPDATE tour_bookings 
                SET status = 'confirmed', validated_at = ?, validation_note = ? 
                WHERE id = ?
            `, [nowIso, note, bookingId]);
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not confirm tour booking in Turso cloud database.' });
            }
            await executeTurso(`
                UPDATE orders 
                SET payment_status = 'paid', validated_at = ?, validation_note = ? 
                WHERE id = ?
            `, [nowIso, note, bookingId]);
        }

        // Update SQLite (Offline Fallback)
        try {
            db.prepare(`
                UPDATE tour_bookings 
                SET status = 'confirmed', validated_at = ?, validation_note = ? 
                WHERE id = ?
            `).run(nowIso, note, bookingId);

            db.prepare(`
                UPDATE orders 
                SET payment_status = 'paid', validated_at = ?, validation_note = ? 
                WHERE id = ?
            `).run(nowIso, note, bookingId);
        } catch (sqlErr) {
            console.warn('SQLite tour confirmation update notice:', sqlErr.message);
        }

        booking.status = 'confirmed';
        booking.validated_at = nowIso;
        booking.validation_note = note;

        // Automatically dispatch official Gate Pass email to the booking customer
        let gatePassResult = null;
        try {
            gatePassResult = await sendTourGatePassEmail(booking);
        } catch (mailErr) {
            console.error('❌ Failed to email Gate Pass to customer:', mailErr.message);
        }

        res.json({
            success: true,
            message: `Payment confirmed for booking ${bookingId}. Official Gate Pass has been automatically dispatched to ${booking.guest_email || booking.email}.`,
            booking_id: bookingId,
            data: booking,
            gate_pass_delivery: gatePassResult
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * POST /api/tours/bookings/:id/send-gatepass
 * Re-sends official Gate Pass email to customer
 */
router.post('/bookings/:id/send-gatepass', async (req, res) => {
    try {
        const bookingId = req.params.id;
        let booking = null;

        if (isTursoAvailable()) {
            try {
                const tRows = await queryTurso('SELECT * FROM tour_bookings WHERE id = ? LIMIT 1', [bookingId]);
                if (Array.isArray(tRows) && tRows[0]) booking = tRows[0];
            } catch (_) {}
        }

        if (!booking) {
            try {
                booking = db.prepare('SELECT * FROM tour_bookings WHERE id = ?').get(bookingId);
            } catch (e) {}
        }

        if (!booking) {
            booking = {
                id: bookingId,
                guest_name: req.body.guest_name || req.body.customerName || 'Estate Guest',
                guest_email: req.body.guest_email || req.body.email || '',
                tour_date: req.body.tour_date || 'Confirmed Date',
                time_slot: req.body.time_slot || '10:00 AM - 11:30 AM',
                guest_count: req.body.guest_count || 1,
                package_name: req.body.package_name || 'Highland Estate Factory Tour & Cupping'
            };
        }

        const mailRes = await sendTourGatePassEmail(booking);
        res.json({
            success: true,
            message: `Gate Pass email sent to ${booking.guest_email || booking.email}`,
            data: mailRes
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * GET /api/tours/bookings/:id/gatepass.pdf
 * Generates and downloads the Official Estate Tour Gate Pass PDF document for any tour booking.
 */
router.get('/bookings/:id/gatepass.pdf', async (req, res) => {
    try {
        const bookId = String(req.params.id || '').trim();
        let booking = null;

        if (isTursoAvailable()) {
            try {
                const rows = await queryTurso('SELECT * FROM tour_bookings WHERE id = ?', [bookId]);
                if (Array.isArray(rows) && rows.length > 0) booking = rows[0];
            } catch (_) {}
        }

        if (!booking) {
            try {
                booking = db.prepare('SELECT * FROM tour_bookings WHERE id = ?').get(bookId) || null;
            } catch (_) {}
        }

        if (!booking && (req.query.tour_date || req.query.guest_name)) {
            booking = {
                id: bookId,
                guest_name: String(req.query.guest_name || 'Valued Guest'),
                guest_email: String(req.query.guest_email || ''),
                guest_phone: String(req.query.guest_phone || ''),
                tour_date: String(req.query.tour_date || 'Selected Date'),
                time_slot: String(req.query.time_slot || '9:30 AM'),
                guest_count: Math.max(1, Number(req.query.guest_count || 1)),
                package_name: String(req.query.package_name || 'Gongfu-Style Black Tea Brewing Experience'),
                total_price: Number(req.query.total_price || 0),
                currency_code: String(req.query.currency_code || 'USD'),
                payment_method: String(req.query.payment_method || 'bank'),
                status: String(req.query.status || 'pending')
            };
        }

        if (!booking) {
            return res.status(404).json({ success: false, error: 'Tour Gate Pass booking not found' });
        }

        const pdfBuffer = await buildTourGatePassPdfBuffer(booking);
        const safeFileId = bookId.replace(/[^a-zA-Z0-9_-]/g, '_') || 'GATEPASS';
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="Official-Gate-Pass-${safeFileId}.pdf"`);
        res.setHeader('Content-Length', pdfBuffer.length);
        res.setHeader('Cache-Control', 'no-store');
        return res.send(pdfBuffer);
    } catch (err) {
        console.error('Gate Pass PDF generation failed:', err);
        return res.status(500).json({ success: false, error: 'Failed to generate Gate Pass PDF document' });
    }
});

/**
 * GET /api/tours/bookings
 */
router.get('/bookings', async (req, res) => {
    try {
        await ensureUatCleanupApplied();
        // 1. Turso Cloud (Primary)
        if (isTursoAvailable()) {
            const tursoRows = await queryTurso('SELECT * FROM tour_bookings ORDER BY created_at DESC');
            if (Array.isArray(tursoRows)) {
                return res.json({ success: true, count: tursoRows.length, data: tursoRows, source: 'turso' });
            }
        }

        // 2. Local SQLite (Offline Fallback)
        const rows = db.prepare('SELECT * FROM tour_bookings ORDER BY created_at DESC').all();
        res.json({ success: true, count: rows.length, data: rows, source: 'sqlite' });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * POST /api/tours/bookings/:id/cancel
 * Cancels a tour reservation so the date and all daily time slots become available again.
 */
router.post('/bookings/:id/cancel', async (req, res) => {
    try {
        const bookId = req.params.id;
        const reason = String((req.body && req.body.reason) || 'Cancelled by Admin').trim();
        const nowIso = new Date().toISOString();

        if (isTursoAvailable()) {
            const tursoRes = await executeTurso(
                "UPDATE tour_bookings SET status = 'cancelled', validation_note = ?, validated_at = ? WHERE id = ?",
                [reason, nowIso, bookId]
            );
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not cancel tour booking in Turso cloud database.' });
            }
        }

        try {
            db.prepare(
                "UPDATE tour_bookings SET status = 'cancelled', validation_note = ?, validated_at = ? WHERE id = ?"
            ).run(reason, nowIso, bookId);
        } catch (_) {}

        res.json({
            success: true,
            message: `Booking ${bookId} cancelled. Date is now released and all time slots are available.`,
            id: bookId
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * DELETE /api/tours/bookings/:id
 */
router.delete('/bookings/:id', async (req, res) => {
    try {
        const bookId = req.params.id;

        // 1. Delete from Turso Cloud
        if (isTursoAvailable()) {
            const tursoRes = await executeTurso('DELETE FROM tour_bookings WHERE id = ?', [bookId]);
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not delete tour booking from Turso cloud database.' });
            }
        }

        // 2. Delete from SQLite
        try {
            db.prepare('DELETE FROM tour_bookings WHERE id = ?').run(bookId);
        } catch (e) {}

        res.json({ success: true, message: 'Booking deleted successfully', id: bookId });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * Tea Experience Photography (Estate Moments & High-Mountain Terroir)
 */
const DEFAULT_TOUR_GALLERY_ITEMS = [
    {
        id: 'tp_01',
        src: 'images/Tour/web/tourist_plucking_experience.webp',
        category: 'tourist',
        tag: 'Tourist Experience',
        title: 'Hands-On Plucking with Traditional Bamboo Baskets',
        desc: 'Visitors discovering authentic Ceylon tea plucking, smelling fresh tender two leaves and a bud on our scenic hillside slopes.',
        enabled: true
    },
    {
        id: 'tp_02',
        src: 'images/Tour/web/IMG_6683.HEIC.webp',
        category: 'mountain',
        tag: 'Mountain Landscape',
        title: 'Sunbeams Over Misty Uva Medium Slopes',
        desc: 'High-elevation montane landscape overlooking our single-estate sanctuary in Ettampitiya.',
        enabled: true
    },
    {
        id: 'tp_03',
        src: 'images/Tour/web/IMG_7503.HEIC.webp',
        category: 'mountain',
        tag: 'Tea Terroir',
        title: 'Lush Terraced Slopes of Rock One Tea Garden',
        desc: 'Sloping contours nurtured by mineral-rich soil and cool mountain mist at 3,000–5,000 ft.',
        enabled: true
    },
    {
        id: 'tp_04',
        src: 'images/Tour/web/IMG_3433.webp',
        category: 'mountain',
        tag: 'Estate Landmark',
        title: 'Rock One Cliff Summit Vista (1,320m)',
        desc: 'The iconic mountain cliff overlooking the deep valley that gives our wild tea its name.',
        enabled: true
    },
    {
        id: 'tp_05',
        src: 'images/Tour/web/IMG_6711.HEIC.webp',
        category: 'harvest',
        tag: 'Imperial Pluck',
        title: 'Two Leaves and a Bud',
        desc: 'The golden standard of handcrafted Ceylon tea: selecting only the youngest tender shoot.',
        enabled: true
    },
    {
        id: 'tp_06',
        src: 'images/Tour/web/IMG_3787.HEIC.webp',
        category: 'harvest',
        tag: 'Artisan Harvest',
        title: 'Fresh Harvest in Traditional Bamboo Basket',
        desc: 'Hand-picked whole emerald leaves resting in a woven bamboo tattuwa prior to withering.',
        enabled: true
    },
    {
        id: 'tp_07',
        src: 'images/Tour/web/IMG_3816.HEIC.webp',
        category: 'craft',
        tag: 'Traditional Processing',
        title: 'Bamboo Withering Trays',
        desc: 'Slow, natural ambient withering allowing leaves to soften and develop complex floral precursors.',
        enabled: true
    },
    {
        id: 'tp_08',
        src: 'images/Tour/web/IMG_4723.HEIC.webp',
        category: 'cupping',
        tag: 'Tea Ceremony',
        title: 'Ceremonial Gongfu Teaware Setup',
        desc: 'Porcelain gaiwans, aroma cups, and bamboo tea tray ready for multi-infusion tasting.',
        enabled: true
    },
    {
        id: 'tp_09',
        src: 'images/Tour/web/IMG_7663.HEIC.webp',
        category: 'cupping',
        tag: 'Sensory Cupping',
        title: 'Golden Amber Ceylon Tea Infusion',
        desc: 'Clear, luminous liquor poured into tasting cups, revealing floral sweetness and deep honey notes.',
        enabled: true
    },
    {
        id: 'tp_10',
        src: 'images/Tour/web/IMG_3955.HEIC.webp',
        category: 'cupping',
        tag: 'Golden Hour Ritual',
        title: 'Sunset Toast with Glass Teapot',
        desc: 'Savoring handcrafted hot black tea against glowing mountain clouds over the valley.',
        enabled: true
    },
    {
        id: 'tp_11',
        src: 'images/Tour/web/IMG_7619.HEIC.webp',
        category: 'cupping',
        tag: 'Tea Host Welcome',
        title: 'Warm Hospitality in the Tea Pavilion',
        desc: 'Guided conversation, cupping techniques, and questions answered by our family tea makers.',
        enabled: true
    }
];

function setTourNoCacheHeaders(res) {
    return setPrivateNoStoreHeaders(res);
}

function formatTourGalleryRow(r, dehydrate = false) {
    if (!r) return null;
    const rawSrc = r.src || 'images/Tour/web/IMG_6683.HEIC.webp';
    const srcOut = dehydrate ? toMediaProxyUrl('tour_gallery', r.id, 'primary', rawSrc) : rawSrc;
    return {
        id: String(r.id),
        sort_order: Number(r.sort_order ?? 0),
        src: srcOut,
        category: String(r.category || 'mountain').toLowerCase(),
        tag: r.tag || 'Mountain Landscape',
        title: r.title || 'Estate Moment',
        desc: r.description !== undefined ? (r.description || '') : (r.desc || ''),
        enabled: r.enabled === undefined ? true : Boolean(r.enabled === true || r.enabled === 1 || r.enabled === '1'),
        created_at: r.created_at || null,
        updated_at: r.updated_at || null
    };
}

const CREATE_TOUR_GALLERY_SQL = `
    CREATE TABLE IF NOT EXISTS tour_gallery_images (
        id TEXT PRIMARY KEY,
        sort_order INTEGER DEFAULT 0,
        src TEXT NOT NULL,
        category TEXT DEFAULT 'mountain',
        tag TEXT DEFAULT 'Mountain Landscape',
        title TEXT NOT NULL,
        description TEXT DEFAULT '',
        enabled INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`;

const UPSERT_TOUR_GALLERY_SQL = `
    INSERT INTO tour_gallery_images (id, sort_order, src, category, tag, title, description, enabled, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
        sort_order = excluded.sort_order,
        src = excluded.src,
        category = excluded.category,
        tag = excluded.tag,
        title = excluded.title,
        description = excluded.description,
        enabled = excluded.enabled,
        updated_at = excluded.updated_at
`;

let tourGallerySeededVerified = false;

async function ensureTourGallerySeeded() {
    if (tourGallerySeededVerified) return;
    const now = new Date().toISOString();
    try {
        db.prepare(CREATE_TOUR_GALLERY_SQL).run();
    } catch (_) {}

    if (isTursoAvailable()) {
        try {
            await executeTurso(CREATE_TOUR_GALLERY_SQL);
            await executeTurso('CREATE TABLE IF NOT EXISTS tour_settings (key TEXT PRIMARY KEY, value TEXT, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP)');
            const flagRows = await queryTurso('SELECT value FROM tour_settings WHERE key = ?', ['tour_gallery_seeded_v1']);
            if (!Array.isArray(flagRows) || flagRows.length === 0) {
                const countRows = await queryTurso('SELECT COUNT(*) as cnt FROM tour_gallery_images');
                const existingCnt = Number(countRows?.[0]?.cnt || 0);
                if (existingCnt === 0) {
                    const stmts = DEFAULT_TOUR_GALLERY_ITEMS.map((item, idx) => ({
                        sql: UPSERT_TOUR_GALLERY_SQL,
                        args: [item.id, idx + 1, item.src, item.category, item.tag, item.title, item.desc, 1, now, now]
                    }));
                    await batchTurso(stmts, 'write');
                }
                await executeTurso('INSERT OR REPLACE INTO tour_settings (key, value, updated_at) VALUES (?, ?, ?)', ['tour_gallery_seeded_v1', now, now]);
            }
            tourGallerySeededVerified = true;
        } catch (e) {
            console.warn('ℹ️ [Turso] Tour gallery seed note:', e.message);
        }
    } else {
        tourGallerySeededVerified = true;
    }

    try {
        const localCnt = db.prepare('SELECT COUNT(*) as cnt FROM tour_gallery_images').get();
        if (localCnt && Number(localCnt.cnt || 0) === 0) {
            const stmt = db.prepare(UPSERT_TOUR_GALLERY_SQL);
            db.exec('BEGIN');
            DEFAULT_TOUR_GALLERY_ITEMS.forEach((item, idx) => {
                stmt.run(item.id, idx + 1, item.src, item.category, item.tag, item.title, item.desc, 1, now, now);
            });
            db.exec('COMMIT');
        }
    } catch (_) {
        try { db.exec('ROLLBACK'); } catch (__) {}
    }
}

async function fetchOrderedTourGallery(dehydrate = false) {
    await ensureTourGallerySeeded();
    if (isTursoAvailable()) {
        const rows = await queryTurso('SELECT * FROM tour_gallery_images ORDER BY sort_order ASC, created_at ASC');
        if (Array.isArray(rows)) {
            return { rows: rows.map(r => formatTourGalleryRow(r, dehydrate)), source: 'turso' };
        }
    }
    const rows = db.prepare('SELECT * FROM tour_gallery_images ORDER BY sort_order ASC, created_at ASC').all();
    return { rows: rows.map(r => formatTourGalleryRow(r, dehydrate)), source: 'sqlite' };
}

/**
 * GET /api/tours/gallery
 */
router.get('/gallery', async (req, res) => {
    setPublicCacheHeaders(req, res, 120, 600);
    try {
        const includeRaw = req.query && req.query.include_raw === '1';
        const { rows, source } = await fetchOrderedTourGallery(!includeRaw);
        return res.json({ success: true, count: rows.length, data: rows, source });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * POST /api/tours/gallery
 */
router.post('/gallery', async (req, res) => {
    setTourNoCacheHeaders(res);
    try {
        await ensureTourGallerySeeded();
        const raw = req.body && req.body.photo ? req.body.photo : req.body;
        const src = raw && raw.src ? String(raw.src).trim() : '';
        const title = raw && raw.title ? String(raw.title).trim() : '';
        if (!src || !title) {
            return res.status(400).json({ success: false, error: 'Photo source and title are required.' });
        }

        const { rows: existing } = await fetchOrderedTourGallery(false);
        const maxOrder = existing.reduce((mx, item) => Math.max(mx, Number(item.sort_order ?? 0)), 0);
        const now = new Date().toISOString();
        const photoId = raw.id ? String(raw.id).trim() : ('tp_' + Date.now());
        const existingItem = existing.find(p => String(p.id) === photoId);
        const resolvedSrc = rehydrateMediaValue(src, existingItem ? [existingItem.src] : [], existingItem ? existingItem.src : '');
        const item = {
            id: photoId,
            sort_order: raw.sort_order !== undefined ? Number(raw.sort_order) : (maxOrder + 1),
            src: resolvedSrc,
            category: String(raw.category || 'mountain').trim().toLowerCase(),
            tag: String(raw.tag || 'Estate Moment').trim(),
            title,
            description: String(raw.desc !== undefined ? raw.desc : (raw.description || '')).trim(),
            enabled: raw.enabled === false ? 0 : 1,
            created_at: now,
            updated_at: now
        };

        if (isTursoAvailable()) {
            const tursoRes = await executeTurso(UPSERT_TOUR_GALLERY_SQL, [
                item.id, item.sort_order, item.src, item.category, item.tag, item.title, item.description, item.enabled, item.created_at, item.updated_at
            ]);
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not save Tea Experience photo to Turso cloud database.' });
            }
        }

        try {
            db.prepare(UPSERT_TOUR_GALLERY_SQL).run(
                item.id, item.sort_order, item.src, item.category, item.tag, item.title, item.description, item.enabled, item.created_at, item.updated_at
            );
        } catch (e) {
            console.warn('⚠️ [SQLite] Tour gallery insert notice:', e.message);
        }

        const { rows } = await fetchOrderedTourGallery(true);
        return res.status(201).json({ success: true, item: formatTourGalleryRow(item, true), count: rows.length, data: rows });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * PUT /api/tours/gallery/sync
 */
router.put('/gallery/sync', async (req, res) => {
    setTourNoCacheHeaders(res);
    try {
        await ensureTourGallerySeeded();
        const { rows: existingSyncRows } = await fetchOrderedTourGallery(false);
        const existingById = new Map(existingSyncRows.map(p => [String(p.id), p.src]));
        const items = Array.isArray(req.body?.items) ? req.body.items : [];
        const now = new Date().toISOString();

        const normalized = items
            .filter(it => it && it.src && (it.title || it.caption))
            .map((it, idx) => {
                const pid = String(it.id || `tp_${Date.now()}_${idx}`).trim();
                const prevSrc = existingById.get(pid) || '';
                const resolvedSrc = rehydrateMediaValue(String(it.src).trim(), prevSrc ? [prevSrc] : [], prevSrc);
                return {
                    id: pid,
                    sort_order: idx + 1,
                    src: resolvedSrc,
                    category: String(it.category || 'mountain').trim().toLowerCase(),
                    tag: String(it.tag || 'Estate Moment').trim(),
                    title: String(it.title || it.caption || 'Estate Moment').trim(),
                    description: String(it.desc !== undefined ? it.desc : (it.description || '')).trim(),
                    enabled: it.enabled === false ? 0 : 1,
                    created_at: it.created_at || now,
                    updated_at: now
                };
            });

        if (isTursoAvailable()) {
            const stmts = [
                { sql: 'DELETE FROM tour_gallery_images', args: [] },
                ...normalized.map(it => ({
                    sql: UPSERT_TOUR_GALLERY_SQL,
                    args: [it.id, it.sort_order, it.src, it.category, it.tag, it.title, it.description, it.enabled, it.created_at, it.updated_at]
                }))
            ];
            const ok = await batchTurso(stmts, 'write');
            if (!ok) {
                return res.status(503).json({ success: false, error: 'Could not sync Tea Experience photos to Turso cloud database.' });
            }
        }

        try {
            db.exec('BEGIN');
            db.prepare('DELETE FROM tour_gallery_images').run();
            const stmt = db.prepare(UPSERT_TOUR_GALLERY_SQL);
            normalized.forEach(it => {
                stmt.run(it.id, it.sort_order, it.src, it.category, it.tag, it.title, it.description, it.enabled, it.created_at, it.updated_at);
            });
            db.exec('COMMIT');
        } catch (e) {
            try { db.exec('ROLLBACK'); } catch (_) {}
            console.warn('⚠️ [SQLite] Tour gallery sync notice:', e.message);
        }

        const { rows } = await fetchOrderedTourGallery(true);
        return res.json({ success: true, count: rows.length, data: rows });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * PUT /api/tours/gallery/:id
 */
router.put('/gallery/:id', async (req, res) => {
    setTourNoCacheHeaders(res);
    try {
        await ensureTourGallerySeeded();
        const photoId = String(req.params.id || '').trim();
        const raw = req.body && req.body.photo ? req.body.photo : req.body;
        if (!photoId || !raw) {
            return res.status(400).json({ success: false, error: 'Photo id and payload are required.' });
        }

        const { rows: existingList } = await fetchOrderedTourGallery(false);
        const idx = existingList.findIndex(p => String(p.id) === photoId);
        const cur = idx !== -1 ? existingList[idx] : {};
        const now = new Date().toISOString();
        const incomingSrc = String(raw.src || cur.src || '').trim();
        const resolvedSrc = rehydrateMediaValue(incomingSrc, cur.src ? [cur.src] : [], cur.src || '');

        const merged = {
            id: photoId,
            sort_order: raw.sort_order !== undefined ? Number(raw.sort_order) : (cur.sort_order !== undefined ? Number(cur.sort_order) : existingList.length + 1),
            src: resolvedSrc,
            category: String(raw.category || cur.category || 'mountain').trim().toLowerCase(),
            tag: String(raw.tag !== undefined ? raw.tag : (cur.tag || 'Estate Moment')).trim(),
            title: String(raw.title !== undefined ? raw.title : (cur.title || 'Estate Moment')).trim(),
            description: String(raw.desc !== undefined ? raw.desc : (raw.description !== undefined ? raw.description : (cur.desc || ''))).trim(),
            enabled: (raw.enabled !== undefined ? raw.enabled !== false : cur.enabled !== false) ? 1 : 0,
            created_at: cur.created_at || now,
            updated_at: now
        };

        if (!merged.src || !merged.title) {
            return res.status(400).json({ success: false, error: 'Photo source and title are required.' });
        }

        if (isTursoAvailable()) {
            const tursoRes = await executeTurso(UPSERT_TOUR_GALLERY_SQL, [
                merged.id, merged.sort_order, merged.src, merged.category, merged.tag, merged.title, merged.description, merged.enabled, merged.created_at, merged.updated_at
            ]);
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not update Tea Experience photo in Turso cloud database.' });
            }
        }

        try {
            db.prepare(UPSERT_TOUR_GALLERY_SQL).run(
                merged.id, merged.sort_order, merged.src, merged.category, merged.tag, merged.title, merged.description, merged.enabled, merged.created_at, merged.updated_at
            );
        } catch (e) {
            console.warn('⚠️ [SQLite] Tour gallery update notice:', e.message);
        }

        const { rows } = await fetchOrderedTourGallery(true);
        return res.json({ success: true, item: formatTourGalleryRow(merged, true), count: rows.length, data: rows });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * DELETE /api/tours/gallery/:id
 */
router.delete('/gallery/:id', async (req, res) => {
    setTourNoCacheHeaders(res);
    try {
        const photoId = String(req.params.id || '').trim();
        if (!photoId) {
            return res.status(400).json({ success: false, error: 'Photo id is required.' });
        }
        await ensureTourGallerySeeded();

        if (isTursoAvailable()) {
            const tursoRes = await executeTurso('DELETE FROM tour_gallery_images WHERE id = ?', [photoId]);
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not delete Tea Experience photo from Turso cloud database.' });
            }
        }

        try {
            db.prepare('DELETE FROM tour_gallery_images WHERE id = ?').run(photoId);
        } catch (e) {
            console.warn('⚠️ [SQLite] Tour gallery delete notice:', e.message);
        }

        const { rows } = await fetchOrderedTourGallery(true);
        return res.json({ success: true, count: rows.length, data: rows });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
