/**
 * Shared One-Group-Per-Day serialization lock & date helpers for Tour Bookings.
 * Ensures concurrent requests (via /api/tours/book or /api/paycorp/init) for the
 * same calendar date are processed sequentially.
 */

const dateLockQueues = new Map();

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
    getSriLankaTodayIso,
    isValidTourIsoDate,
    withTourDateLock
};
