const express = require('express');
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
const { getSriLankaTodayIso, isValidTourIsoDate, withTourDateLock } = require('../services/tourDateLock');
const { ensureUatCleanupApplied } = require('../services/uatCleanup');

const CANONICAL_TOUR_SLOTS = ['9:30 AM', '11:30 AM', '2:00 PM'];
const INACTIVE_TOUR_STATUSES = new Set(['cancelled', 'canceled', 'rejected', 'slip rejected', 'declined', 'pending_card', 'card declined']);

function normalizeTourSlotLabel(raw) {
    const clean = String(raw || '').trim().toUpperCase().replace(/^0/, '');
    if (clean.startsWith('9:30')) return '9:30 AM';
    if (clean.startsWith('11:30')) return '11:30 AM';
    if (clean.startsWith('2:00') || clean.startsWith('14:00')) return '2:00 PM';
    return String(raw || '').trim() || '9:30 AM';
}

function isTourBookingActive(row) {
    if (!row) return false;
    const st = String(row.status || '').trim().toLowerCase();
    return !INACTIVE_TOUR_STATUSES.has(st);
}

async function fetchAllTourBookingsForAvailability() {
    if (isTursoAvailable()) {
        try {
            const rows = await queryTurso('SELECT id, tour_date, time_slot, guest_count, status, guest_name, created_at FROM tour_bookings ORDER BY created_at DESC');
            if (Array.isArray(rows)) return rows;
        } catch (_) {}
    }
    try {
        return db.prepare('SELECT id, tour_date, time_slot, guest_count, status, guest_name, created_at FROM tour_bookings ORDER BY created_at DESC').all() || [];
    } catch (_) {
        return [];
    }
}

function buildReservedDatesMap(rows) {
    const reservedDates = {};
    (rows || []).forEach(r => {
        if (!r || !r.tour_date || !isTourBookingActive(r)) return;
        const dateKey = String(r.tour_date).trim();
        if (!reservedDates[dateKey]) {
            reservedDates[dateKey] = {
                date: dateKey,
                timeSlot: normalizeTourSlotLabel(r.time_slot),
                bookingId: r.id,
                status: r.status || 'deposit_pending',
                guestCount: Number(r.guest_count) || 1
            };
        }
    });
    return reservedDates;
}

/**
 * GET /api/tours/settings
 * Retrieves persisted tour operations & pricing configuration
 */
router.get('/settings', async (req, res) => {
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
    { id: 'tour-01', tour_date: 'Daily', time_slot: '9:30 AM', name: 'Gongfu-Style Black Tea Brewing Experience', category: 'gongfu_experience', max_capacity: 10, booked_seats: 0, price_usd: 4.75 },
    { id: 'tour-02', tour_date: 'Daily', time_slot: '11:30 AM', name: 'Gongfu-Style Black Tea Brewing Experience', category: 'gongfu_experience', max_capacity: 10, booked_seats: 0, price_usd: 4.75 },
    { id: 'tour-03', tour_date: 'Daily', time_slot: '2:00 PM', name: 'Gongfu-Style Black Tea Brewing Experience', category: 'gongfu_experience', max_capacity: 10, booked_seats: 0, price_usd: 4.75 }
];

function isLegacySampleSlotList(rows) {
    if (!Array.isArray(rows) || rows.length === 0) return false;
    const legacyTimes = new Set(['11:00 AM', '01:30 PM', '03:30 PM', '10:00 AM - 11:30 AM', '01:00 PM - 02:30 PM', '10:15 AM - 11:15 AM']);
    const hasLegacyTime = rows.some(s => legacyTimes.has(String(s.time_slot || '').trim()));
    const hasLegacyTour4 = rows.some(s => String(s.id || '') === 'tour-04');
    const allDefaultOldPrice = rows.every(s => ['tour-01', 'tour-02', 'tour-03', 'tour-04'].includes(String(s.id || '')) && Number(s.price_usd) === 65);
    return hasLegacyTime || hasLegacyTour4 || allDefaultOldPrice;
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
        const slotTime = normalizeTourSlotLabel(s.time_slot || '9:30 AM');
        return {
            ...s,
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
        const timeSlot = normalizeTourSlotLabel(body.time_slot || body.timeSlot || '9:30 AM');
        const pkgName = String(body.name || body.package || 'Gongfu-Style Black Tea Brewing Experience').replace(/^\s*0?1\.\s*/, '').trim();
        const maxCap = Math.max(1, Math.min(50, parseInt(body.max_capacity, 10) || 10));
        const bookedSeats = Math.max(0, parseInt(body.booked_seats, 10) || 0);
        const priceUsd = Number(body.price_usd ?? body.price ?? 4.75) || 4.75;
        const tourDate = String(body.tour_date || 'Daily').trim();

        if (isTursoAvailable()) {
            await executeTurso(`
                INSERT OR REPLACE INTO tour_slots (id, tour_date, time_slot, name, category, max_capacity, booked_seats, price_usd, is_active)
                VALUES (?, ?, ?, ?, 'gongfu_experience', ?, ?, ?, 1)
            `, [slotId, tourDate, timeSlot, pkgName, maxCap, bookedSeats, priceUsd]);
        }
        try {
            db.prepare(`
                INSERT OR REPLACE INTO tour_slots (id, tour_date, time_slot, name, category, max_capacity, booked_seats, price_usd, is_active)
                VALUES (?, ?, ?, ?, 'gongfu_experience', ?, ?, ?, 1)
            `).run(slotId, tourDate, timeSlot, pkgName, maxCap, bookedSeats, priceUsd);
        } catch (_) {}

        return res.json({
            success: true,
            data: { id: slotId, tour_date: tourDate, time_slot: timeSlot, name: pkgName, max_capacity: maxCap, booked_seats: bookedSeats, price_usd: priceUsd, is_active: 1 }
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
        const timeSlot = body.time_slot || body.timeSlot ? normalizeTourSlotLabel(body.time_slot || body.timeSlot) : undefined;
        const pkgName = body.name || body.package ? String(body.name || body.package).replace(/^\s*0?1\.\s*/, '').trim() : undefined;
        const maxCap = body.max_capacity !== undefined ? Math.max(1, Math.min(50, parseInt(body.max_capacity, 10) || 10)) : undefined;
        const bookedSeats = body.booked_seats !== undefined ? Math.max(0, parseInt(body.booked_seats, 10) || 0) : undefined;
        const priceUsd = body.price_usd !== undefined || body.price !== undefined ? Number(body.price_usd ?? body.price) : undefined;

        const rows = await fetchOrRepairTourSlots('');
        const cur = rows.find(r => String(r.id) === slotId) || { id: slotId, tour_date: 'Daily', time_slot: '9:30 AM', name: 'Gongfu-Style Black Tea Brewing Experience', max_capacity: 10, booked_seats: 0, price_usd: 4.75 };
        const merged = {
            id: slotId,
            tour_date: String(body.tour_date || cur.tour_date || 'Daily'),
            time_slot: timeSlot || cur.time_slot,
            name: pkgName || cur.name,
            max_capacity: maxCap !== undefined ? maxCap : cur.max_capacity,
            booked_seats: bookedSeats !== undefined ? bookedSeats : cur.booked_seats,
            price_usd: priceUsd !== undefined && !isNaN(priceUsd) ? priceUsd : cur.price_usd
        };

        if (isTursoAvailable()) {
            await executeTurso(`
                INSERT OR REPLACE INTO tour_slots (id, tour_date, time_slot, name, category, max_capacity, booked_seats, price_usd, is_active)
                VALUES (?, ?, ?, ?, 'gongfu_experience', ?, ?, ?, 1)
            `, [merged.id, merged.tour_date, merged.time_slot, merged.name, merged.max_capacity, merged.booked_seats, merged.price_usd]);
        }
        try {
            db.prepare(`
                INSERT OR REPLACE INTO tour_slots (id, tour_date, time_slot, name, category, max_capacity, booked_seats, price_usd, is_active)
                VALUES (?, ?, ?, ?, 'gongfu_experience', ?, ?, ?, 1)
            `).run(merged.id, merged.tour_date, merged.time_slot, merged.name, merged.max_capacity, merged.booked_seats, merged.price_usd);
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
    try {
        await ensureUatCleanupApplied();
        const rows = await fetchAllTourBookingsForAvailability();
        const reservedDates = buildReservedDatesMap(rows);
        const queryDate = req.query && req.query.date ? String(req.query.date).trim() : '';
        const reservedInfo = queryDate ? (reservedDates[queryDate] || null) : null;

        res.json({
            success: true,
            maxGroupSize: 10,
            oneGroupPerDay: true,
            slots: CANONICAL_TOUR_SLOTS,
            reservedDates,
            selectedDate: queryDate ? {
                date: queryDate,
                isDateReserved: Boolean(reservedInfo),
                reservedSlot: reservedInfo ? reservedInfo.timeSlot : null,
                status: reservedInfo ? reservedInfo.status : null,
                availableSlots: reservedInfo ? [] : [...CANONICAL_TOUR_SLOTS]
            } : null
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * POST /api/tours/book
 * Creates a tour booking with deposit and notifies rockonewild@gmail.com.
 * Enforces: 1..10 guests & strictly ONE booking/time-slot per date.
 */
router.post('/book', async (req, res) => {
    try {
        const {
            id: customId,
            tour_slot_id, tour_date, time_slot,
            guest_name, guest_email, guest_phone,
            guest_count = 1, notes = '', slip_image = '',
            package_name = '', total_price = 0,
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

        const normalizedSlot = normalizeTourSlotLabel(time_slot);
        if (!CANONICAL_TOUR_SLOTS.includes(normalizedSlot)) {
            return res.status(400).json({
                success: false,
                code: 'INVALID_TIME_SLOT',
                error: 'Invalid time slot. Only 9:30 AM, 11:30 AM, or 2:00 PM can be reserved (one time slot per day).'
            });
        }

        const count = Math.max(1, Math.min(10, Number(guest_count) || 1));
        const bookingId = customId || ('TB-' + Date.now().toString(36).toUpperCase());
        const isCard = payment_method === 'card';
        const initialStatus = isCard ? 'confirmed' : 'deposit_pending';

        const bookingRecord = {
            id: bookingId,
            tour_slot_id: tour_slot_id || null,
            tour_date: cleanDate,
            time_slot: normalizedSlot,
            guest_name,
            guest_email,
            guest_phone: guest_phone || '',
            guest_count: count,
            notes: notes || '',
            slip_image: slip_image || '',
            package_name: String(package_name || 'Gongfu-Style Black Tea Brewing Experience').replace(/^\s*0?1\.\s*/, '').trim(),
            total_price: Number(total_price) || (count * 4.75),
            currency_code: currency_code || 'USD',
            total_in_currency: Number(total_in_currency) || (currency_code === 'LKR' ? count * 1450 : (count * 4.75)),
            payment_method: payment_method || 'bank',
            status: initialStatus
        };

        const lockOutcome = await withTourDateLock(cleanDate, async () => {
            // Enforce One Group Per Day rule: only one time slot can be reserved per calendar day
            const allRows = await fetchAllTourBookingsForAvailability();
            let sqliteRows = [];
            try {
                sqliteRows = db.prepare('SELECT id, tour_date, time_slot, status FROM tour_bookings WHERE tour_date = ?').all(cleanDate) || [];
            } catch (_) {}

            const combinedRows = [...(Array.isArray(allRows) ? allRows : []), ...sqliteRows];
            const conflict = combinedRows.find(r =>
                r &&
                String(r.tour_date || '').trim() === cleanDate &&
                String(r.id || '') !== String(bookingId) &&
                isTourBookingActive(r)
            );
            if (conflict) {
                const bookedSlot = normalizeTourSlotLabel(conflict.time_slot);
                return {
                    status: 409,
                    body: {
                        success: false,
                        code: 'DATE_ALREADY_BOOKED',
                        error: `This date (${cleanDate}) already has a reserved session at ${bookedSlot}. Only one time slot can be booked per day; the remaining time slots are unavailable. Please select another date.`,
                        reservedDate: cleanDate,
                        reservedSlot: bookedSlot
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

                // Multi-instance atomic race check across serverless workers
                try {
                    const verifyRows = await queryTurso(
                        'SELECT id, time_slot, status, created_at FROM tour_bookings WHERE tour_date = ? ORDER BY created_at ASC, id ASC',
                        [cleanDate]
                    );
                    const activeForDate = (Array.isArray(verifyRows) ? verifyRows : []).filter(isTourBookingActive);
                    if (activeForDate.length > 1 && String(activeForDate[0].id) !== String(bookingId)) {
                        await executeTurso('DELETE FROM tour_bookings WHERE id = ?', [bookingId]);
                        const winnerSlot = normalizeTourSlotLabel(activeForDate[0].time_slot);
                        return {
                            status: 409,
                            body: {
                                success: false,
                                code: 'DATE_ALREADY_BOOKED',
                                error: `This date (${cleanDate}) was just reserved for ${winnerSlot}. Only one time slot can be booked per day. Please choose another date.`,
                                reservedDate: cleanDate,
                                reservedSlot: winnerSlot
                            }
                        };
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

        // Dispatch Step 1 (Admin + Customer Tour Booking Placed) + if instantly paid with card, Step 2 (Gate Pass)
        let emailStatus = { admin: null, customerStep1: null, customerStep2: null };
        try {
            emailStatus.admin = await sendTourDepositReceivedAdminAlert(bookingRecord);
            emailStatus.customerStep1 = await sendTourPlacedCustomerEmail(bookingRecord);
            if (isCard) {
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

        // Enforce One Group Per Day rule if confirming a dated booking
        const bookingDateStr = booking && booking.tour_date ? String(booking.tour_date).trim() : '';
        if (isValidTourIsoDate(bookingDateStr)) {
            const availRows = await fetchAllTourBookingsForAvailability();
            const otherActive = availRows.find(r =>
                r &&
                String(r.tour_date || '').trim() === bookingDateStr &&
                String(r.id || '') !== String(bookingId) &&
                isTourBookingActive(r)
            );
            if (otherActive) {
                return res.status(409).json({
                    success: false,
                    code: 'DATE_ALREADY_BOOKED',
                    error: `Cannot confirm ${bookingId}: ${bookingDateStr} already has another active booking (${otherActive.id} at ${normalizeTourSlotLabel(otherActive.time_slot)}).`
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
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');
}

function formatTourGalleryRow(r) {
    if (!r) return null;
    return {
        id: String(r.id),
        sort_order: Number(r.sort_order ?? 0),
        src: r.src || 'images/Tour/web/IMG_6683.HEIC.webp',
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

async function fetchOrderedTourGallery() {
    await ensureTourGallerySeeded();
    if (isTursoAvailable()) {
        const rows = await queryTurso('SELECT * FROM tour_gallery_images ORDER BY sort_order ASC, created_at ASC');
        if (Array.isArray(rows)) {
            return { rows: rows.map(formatTourGalleryRow), source: 'turso' };
        }
    }
    const rows = db.prepare('SELECT * FROM tour_gallery_images ORDER BY sort_order ASC, created_at ASC').all();
    return { rows: rows.map(formatTourGalleryRow), source: 'sqlite' };
}

/**
 * GET /api/tours/gallery
 */
router.get('/gallery', async (req, res) => {
    setTourNoCacheHeaders(res);
    try {
        const { rows, source } = await fetchOrderedTourGallery();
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

        const { rows: existing } = await fetchOrderedTourGallery();
        const maxOrder = existing.reduce((mx, item) => Math.max(mx, Number(item.sort_order ?? 0)), 0);
        const now = new Date().toISOString();
        const item = {
            id: raw.id ? String(raw.id).trim() : ('tp_' + Date.now()),
            sort_order: raw.sort_order !== undefined ? Number(raw.sort_order) : (maxOrder + 1),
            src,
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

        const { rows } = await fetchOrderedTourGallery();
        return res.status(201).json({ success: true, item: formatTourGalleryRow(item), count: rows.length, data: rows });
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
        const items = Array.isArray(req.body?.items) ? req.body.items : [];
        const now = new Date().toISOString();

        const normalized = items
            .filter(it => it && it.src && (it.title || it.caption))
            .map((it, idx) => ({
                id: String(it.id || `tp_${Date.now()}_${idx}`).trim(),
                sort_order: idx + 1,
                src: String(it.src).trim(),
                category: String(it.category || 'mountain').trim().toLowerCase(),
                tag: String(it.tag || 'Estate Moment').trim(),
                title: String(it.title || it.caption || 'Estate Moment').trim(),
                description: String(it.desc !== undefined ? it.desc : (it.description || '')).trim(),
                enabled: it.enabled === false ? 0 : 1,
                created_at: it.created_at || now,
                updated_at: now
            }));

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

        const { rows } = await fetchOrderedTourGallery();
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

        const { rows: existingList } = await fetchOrderedTourGallery();
        const idx = existingList.findIndex(p => String(p.id) === photoId);
        const cur = idx !== -1 ? existingList[idx] : {};
        const now = new Date().toISOString();

        const merged = {
            id: photoId,
            sort_order: raw.sort_order !== undefined ? Number(raw.sort_order) : (cur.sort_order !== undefined ? Number(cur.sort_order) : existingList.length + 1),
            src: String(raw.src || cur.src || '').trim(),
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

        const { rows } = await fetchOrderedTourGallery();
        return res.json({ success: true, item: formatTourGalleryRow(merged), count: rows.length, data: rows });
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

        const { rows } = await fetchOrderedTourGallery();
        return res.json({ success: true, count: rows.length, data: rows });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
