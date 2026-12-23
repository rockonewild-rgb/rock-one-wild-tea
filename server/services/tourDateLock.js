/**
 * Shared Two-Experience Tour Schedule, Overlap & Date Serialization Service.
 * Single source of truth for:
 *  - 01 (Main): Gongfu-Style Black Tea Brewing Experience (8:30 AM – 7:00 PM, 1-hour slots)
 *  - 02 (Second): ONE FAMILY. ONE ESTATE. ONE SPECIAL EXPERIENCE. (9:30 AM / 11:30 AM / 2:00 PM, ~1.5–2h, 1 group/day)
 * Enforces cross-experience blocking so booking Experience 02 blocks overlapping Gongfu 1HR slots (and vice versa),
 * and ensures concurrent requests for the same date are processed sequentially.
 */

const dateLockQueues = new Map();

const TOUR_EXPERIENCE_GONGFU = 'gongfu';
const TOUR_EXPERIENCE_SPECIAL = 'special';

const GONGFU_PACKAGE_NAME = 'Gongfu-Style Black Tea Brewing Experience';
const SPECIAL_PACKAGE_NAME = 'ONE FAMILY. ONE ESTATE. ONE SPECIAL EXPERIENCE.';

const GONGFU_TOUR_SLOTS = [
    '8:30 AM - 9:30 AM',
    '9:30 AM - 10:30 AM',
    '10:30 AM - 11:30 AM',
    '11:30 AM - 12:30 PM',
    '12:30 PM - 1:30 PM',
    '1:30 PM - 2:30 PM',
    '2:30 PM - 3:30 PM',
    '3:30 PM - 4:30 PM',
    '4:30 PM - 5:30 PM',
    '5:30 PM - 6:30 PM'
];

const SPECIAL_TOUR_SLOTS = ['9:30 AM', '11:30 AM', '2:00 PM'];

const SPECIAL_SLOT_WINDOWS = {
    '9:30 AM': [570, 690],   // 9:30 AM – 11:30 AM
    '11:30 AM': [690, 810],  // 11:30 AM – 1:30 PM
    '2:00 PM': [840, 960]    // 2:00 PM – 4:00 PM
};

const INACTIVE_TOUR_STATUSES = new Set([
    'cancelled', 'canceled', 'rejected', 'slip rejected',
    'declined', 'pending_card', 'awaiting card payment', 'card declined'
]);

function getSriLankaTodayIso() {
    // Sri Lanka Standard Time is UTC+05:30
    return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().split('T')[0];
}

function isValidTourIsoDate(dateStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || '').trim())) return false;
    const [y, m, d] = String(dateStr).trim().split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && (dt.getUTCMonth() + 1) === m && dt.getUTCDate() === d;
}

function isTourBookingActive(row) {
    if (!row) return false;
    const st = String(row.status || '').trim().toLowerCase();
    return !INACTIVE_TOUR_STATUSES.has(st);
}

function resolveTourExperienceType(experienceOrPkg = '', timeSlot = '') {
    const raw = String(experienceOrPkg || '').trim().toLowerCase();
    const slotStr = String(timeSlot || '').trim().replace(/^0/, '');
    if (raw === TOUR_EXPERIENCE_SPECIAL || raw === 'family_special' || raw === 'special_experience' || /one\s*family|one\s*estate|one\s*special/.test(raw)) {
        return TOUR_EXPERIENCE_SPECIAL;
    }
    if (raw === TOUR_EXPERIENCE_GONGFU || raw === 'gongfu_experience') {
        return TOUR_EXPERIENCE_GONGFU;
    }
    if (GONGFU_TOUR_SLOTS.some(s => s.toLowerCase() === slotStr.toLowerCase()) || slotStr.includes('-')) {
        return TOUR_EXPERIENCE_GONGFU;
    }
    if (SPECIAL_TOUR_SLOTS.some(s => s.toLowerCase() === slotStr.toLowerCase())) {
        return TOUR_EXPERIENCE_SPECIAL;
    }
    return TOUR_EXPERIENCE_GONGFU;
}

function parseClockToMinutes(timeStr) {
    const clean = String(timeStr || '').trim().toUpperCase().replace(/\./g, ':');
    const match = clean.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
    if (!match) return null;
    let h = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const ampm = (match[3] || '').toUpperCase();
    if (isNaN(h) || isNaN(m) || m < 0 || m > 59) return null;
    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    return h * 60 + m;
}

function formatMinutesToClock(mins) {
    const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(mins)));
    const h24 = Math.floor(clamped / 60);
    const m = clamped % 60;
    const ampm = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : (h24 % 12);
    return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

function normalizeTourSlotLabel(raw, experienceType = '') {
    const clean = String(raw || '').trim().replace(/\s*[\u2013\u2014-]\s*/g, ' - ').replace(/^0/, '');
    const exp = resolveTourExperienceType(experienceType, clean);

    if (exp === TOUR_EXPERIENCE_GONGFU) {
        const matchedGongfu = GONGFU_TOUR_SLOTS.find(s => s.toLowerCase() === clean.toLowerCase());
        if (matchedGongfu) return matchedGongfu;
        // If bare start time was supplied for Gongfu (e.g. "8:30 AM" or "10:30 AM"), match start prefix
        const upper = clean.toUpperCase();
        const prefixMatch = GONGFU_TOUR_SLOTS.find(s => s.toUpperCase().startsWith(upper + ' '));
        if (prefixMatch) return prefixMatch;
        if (clean.includes(' - ')) {
            const [sPart, ePart] = clean.split(' - ');
            const sMin = parseClockToMinutes(sPart);
            const eMin = parseClockToMinutes(ePart);
            if (sMin !== null && eMin !== null && eMin > sMin) {
                return `${formatMinutesToClock(sMin)} - ${formatMinutesToClock(eMin)}`;
            }
        }
        const singleMin = parseClockToMinutes(clean);
        if (singleMin !== null && singleMin >= 510 && singleMin <= 1080) {
            const exact = GONGFU_TOUR_SLOTS.find(s => parseClockToMinutes(s.split(' - ')[0]) === singleMin);
            if (exact) return exact;
            return `${formatMinutesToClock(singleMin)} - ${formatMinutesToClock(singleMin + 60)}`;
        }
        return clean || GONGFU_TOUR_SLOTS[0];
    }

    const upper = clean.toUpperCase().replace(/^0/, '');
    if (upper.startsWith('9:30')) return '9:30 AM';
    if (upper.startsWith('11:30')) return '11:30 AM';
    if (upper.startsWith('2:00') || upper.startsWith('14:00')) return '2:00 PM';
    return clean || '9:30 AM';
}

function parseTourSlotWindow(timeSlot, experienceType = '', packageName = '') {
    const exp = resolveTourExperienceType(experienceType || packageName, timeSlot);
    const norm = normalizeTourSlotLabel(timeSlot, exp);

    if (exp === TOUR_EXPERIENCE_SPECIAL || SPECIAL_SLOT_WINDOWS[norm]) {
        if (SPECIAL_SLOT_WINDOWS[norm]) return SPECIAL_SLOT_WINDOWS[norm];
        const start = parseClockToMinutes(norm);
        if (start !== null) return [start, start + 120];
        return [570, 690];
    }

    if (norm.includes(' - ')) {
        const [sPart, ePart] = norm.split(' - ');
        const sMin = parseClockToMinutes(sPart);
        const eMin = parseClockToMinutes(ePart);
        if (sMin !== null && eMin !== null && eMin > sMin) {
            return [sMin, eMin];
        }
    }

    const start = parseClockToMinutes(norm);
    if (start !== null) {
        return [start, start + 60];
    }
    return [510, 570];
}

function slotWindowsOverlap(winA, winB) {
    if (!Array.isArray(winA) || !Array.isArray(winB)) return false;
    return winA[0] < winB[1] && winB[0] < winA[1];
}

/**
 * Computes whether a proposed booking (date, experienceType, timeSlot) conflicts
 * with existing active bookings on that date.
 */
function checkTourBookingConflict({
    existingRows = [],
    targetDate = '',
    targetSlot = '',
    targetExperienceType = '',
    targetPackageName = '',
    excludeBookingId = ''
}) {
    const cleanDate = String(targetDate || '').trim();
    if (!cleanDate || cleanDate === 'Daily') return null;

    const targetExp = resolveTourExperienceType(targetExperienceType || targetPackageName, targetSlot);
    const normTargetSlot = normalizeTourSlotLabel(targetSlot, targetExp);
    const targetWin = parseTourSlotWindow(normTargetSlot, targetExp, targetPackageName);

    for (const row of (existingRows || [])) {
        if (!row) continue;
        if (excludeBookingId && String(row.id || '') === String(excludeBookingId)) continue;
        if (String(row.tour_date || '').trim() !== cleanDate) continue;
        if (!isTourBookingActive(row)) continue;

        const rowExp = resolveTourExperienceType(row.experience_type || row.package_name, row.time_slot);
        const normRowSlot = normalizeTourSlotLabel(row.time_slot, rowExp);
        const rowWin = parseTourSlotWindow(normRowSlot, rowExp, row.package_name);

        // Rule A: ONE FAMILY. ONE ESTATE. ONE SPECIAL EXPERIENCE. permits only 1 group per day
        if (targetExp === TOUR_EXPERIENCE_SPECIAL && rowExp === TOUR_EXPERIENCE_SPECIAL) {
            return {
                code: 'DATE_ALREADY_BOOKED',
                conflictExperience: rowExp,
                reservedDate: cleanDate,
                reservedSlot: normRowSlot,
                bookingId: row.id,
                error: `This date (${cleanDate}) already has a reserved "${SPECIAL_PACKAGE_NAME}" session at ${normRowSlot}. Only one group per day is welcomed for this experience. Please select another date.`
            };
        }

        // Rule B: Time window overlap across experiences or exact slot collision within Gongfu
        if (slotWindowsOverlap(targetWin, rowWin)) {
            if (targetExp === TOUR_EXPERIENCE_GONGFU && rowExp === TOUR_EXPERIENCE_SPECIAL) {
                return {
                    code: 'TIME_SLOT_CONFLICT',
                    conflictExperience: rowExp,
                    reservedDate: cleanDate,
                    reservedSlot: normRowSlot,
                    bookingId: row.id,
                    error: `The ${normTargetSlot} slot on ${cleanDate} is blocked because "${SPECIAL_PACKAGE_NAME}" is reserved at ${normRowSlot}. Please select a non-overlapping Gongfu time slot.`
                };
            }
            if (targetExp === TOUR_EXPERIENCE_SPECIAL && rowExp === TOUR_EXPERIENCE_GONGFU) {
                return {
                    code: 'TIME_SLOT_CONFLICT',
                    conflictExperience: rowExp,
                    reservedDate: cleanDate,
                    reservedSlot: normRowSlot,
                    bookingId: row.id,
                    error: `The ${normTargetSlot} session on ${cleanDate} conflicts with a reserved "${GONGFU_PACKAGE_NAME}" booking at ${normRowSlot}. Please select another available session or date.`
                };
            }
            return {
                code: 'TIME_SLOT_CONFLICT',
                conflictExperience: rowExp,
                reservedDate: cleanDate,
                reservedSlot: normRowSlot,
                bookingId: row.id,
                error: `The ${normTargetSlot} slot on ${cleanDate} is already reserved. Please choose another available 1-hour session.`
            };
        }
    }

    return null;
}

/**
 * Builds full availability summary for a given date across both experiences.
 */
function buildDateAvailabilitySummary(existingRows = [], dateStr = '', customGongfuSlots = null, customSpecialSlots = null) {
    const cleanDate = String(dateStr || '').trim();
    const activeOnDate = (existingRows || []).filter(r =>
        r && String(r.tour_date || '').trim() === cleanDate && isTourBookingActive(r)
    );

    const gongfuList = Array.isArray(customGongfuSlots) && customGongfuSlots.length > 0 ? customGongfuSlots : GONGFU_TOUR_SLOTS;
    const specialList = Array.isArray(customSpecialSlots) && customSpecialSlots.length > 0 ? customSpecialSlots : SPECIAL_TOUR_SLOTS;

    const gongfuSlots = gongfuList.map(slot => {
        const conflict = checkTourBookingConflict({
            existingRows: activeOnDate,
            targetDate: cleanDate,
            targetSlot: slot,
            targetExperienceType: TOUR_EXPERIENCE_GONGFU
        });
        return {
            slot,
            available: !conflict,
            blockedByExperience: conflict ? conflict.conflictExperience : null,
            blockedBySlot: conflict ? conflict.reservedSlot : null,
            blockedById: conflict ? conflict.bookingId : null,
            reason: conflict ? conflict.error : null
        };
    });

    const specialSlots = specialList.map(slot => {
        const conflict = checkTourBookingConflict({
            existingRows: activeOnDate,
            targetDate: cleanDate,
            targetSlot: slot,
            targetExperienceType: TOUR_EXPERIENCE_SPECIAL
        });
        return {
            slot,
            available: !conflict,
            blockedByExperience: conflict ? conflict.conflictExperience : null,
            blockedBySlot: conflict ? conflict.reservedSlot : null,
            blockedById: conflict ? conflict.bookingId : null,
            reason: conflict ? conflict.error : null
        };
    });

    const specialBookingRow = activeOnDate.find(r =>
        resolveTourExperienceType(r.experience_type || r.package_name, r.time_slot) === TOUR_EXPERIENCE_SPECIAL
    ) || null;

    return {
        date: cleanDate,
        specialBooked: Boolean(specialBookingRow),
        specialBookedSlot: specialBookingRow ? normalizeTourSlotLabel(specialBookingRow.time_slot, TOUR_EXPERIENCE_SPECIAL) : null,
        gongfuSlots,
        specialSlots,
        activeBookings: activeOnDate.map(r => {
            const exp = resolveTourExperienceType(r.experience_type || r.package_name, r.time_slot);
            return {
                id: r.id,
                experienceType: exp,
                packageName: r.package_name || (exp === TOUR_EXPERIENCE_SPECIAL ? SPECIAL_PACKAGE_NAME : GONGFU_PACKAGE_NAME),
                timeSlot: normalizeTourSlotLabel(r.time_slot, exp),
                guestCount: Number(r.guest_count) || 1,
                status: r.status || 'deposit_pending'
            };
        })
    };
}

async function withTourDateLock(dateKey, fn) {
    const key = String(dateKey || 'default').trim() || 'default';
    const previous = dateLockQueues.get(key) || Promise.resolve();
    let release;
    const next = new Promise((resolve) => {
        release = resolve;
    });
    dateLockQueues.set(key, previous.then(() => next, () => next));

    try {
        await previous;
        return await fn();
    } finally {
        release();
        if (dateLockQueues.get(key) === next) {
            dateLockQueues.delete(key);
        }
    }
}

module.exports = {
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
    parseTourSlotWindow,
    slotWindowsOverlap,
    checkTourBookingConflict,
    buildDateAvailabilitySummary,
    withTourDateLock
};
