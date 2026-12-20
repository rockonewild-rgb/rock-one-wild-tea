const { db } = require('../db/database');
const { isTursoAvailable, queryTurso, executeTurso } = require('../db/turso');

const UAT_MIGRATION_KEY = 'cleanup_uat_before_live_20261220_v1';
const PRESERVED_LIVE_ORDER_ID = 'ORD-CART-808295';
// 2026-12-20 11:05 AM +05:30 = 2026-12-20T05:35:00Z
const UAT_CUTOFF_ISO = '2026-12-20T05:35:00Z';

let inFlightPromise = null;
let completedThisProcess = false;

async function ensureUatCleanupApplied() {
    if (completedThisProcess) return true;
    if (inFlightPromise) return inFlightPromise;

    inFlightPromise = (async () => {
        const nowIso = new Date().toISOString();

        // 1. Turso Cloud cleanup (once)
        if (isTursoAvailable()) {
            try {
                await executeTurso(
                    'CREATE TABLE IF NOT EXISTS system_migrations (key TEXT PRIMARY KEY, applied_at TEXT)'
                );
                const existing = await queryTurso(
                    'SELECT key FROM system_migrations WHERE key = ? LIMIT 1',
                    [UAT_MIGRATION_KEY]
                );

                if (!Array.isArray(existing) || existing.length === 0) {
                    const statements = [
                        {
                            sql: `DELETE FROM order_items WHERE order_id != ? AND order_id IN (SELECT id FROM orders WHERE id != ? AND (created_at IS NULL OR datetime(created_at) <= datetime(?)))`,
                            args: [PRESERVED_LIVE_ORDER_ID, PRESERVED_LIVE_ORDER_ID, UAT_CUTOFF_ISO]
                        },
                        {
                            sql: `DELETE FROM order_consents WHERE order_number != ? AND order_number IN (SELECT id FROM orders WHERE id != ? AND (created_at IS NULL OR datetime(created_at) <= datetime(?)))`,
                            args: [PRESERVED_LIVE_ORDER_ID, PRESERVED_LIVE_ORDER_ID, UAT_CUTOFF_ISO]
                        },
                        {
                            sql: `DELETE FROM paycorp_sessions WHERE order_id != ? AND (created_at IS NULL OR datetime(created_at) <= datetime(?))`,
                            args: [PRESERVED_LIVE_ORDER_ID, UAT_CUTOFF_ISO]
                        },
                        {
                            sql: `DELETE FROM orders WHERE id != ? AND (created_at IS NULL OR datetime(created_at) <= datetime(?))`,
                            args: [PRESERVED_LIVE_ORDER_ID, UAT_CUTOFF_ISO]
                        },
                        {
                            sql: `DELETE FROM tour_bookings WHERE id != ? AND (created_at IS NULL OR datetime(created_at) <= datetime(?))`,
                            args: [PRESERVED_LIVE_ORDER_ID, UAT_CUTOFF_ISO]
                        }
                    ];
                    for (const st of statements) {
                        try {
                            await executeTurso(st.sql, st.args);
                        } catch (_) {}
                    }
                    await executeTurso(
                        'INSERT OR IGNORE INTO system_migrations (key, applied_at) VALUES (?, ?)',
                        [UAT_MIGRATION_KEY, nowIso]
                    );
                }
            } catch (e) {
                console.warn('⚠️ [UAT Cleanup Turso] Warning:', e.message);
            }
        }

        // 2. Local SQLite cleanup (once)
        try {
            db.prepare('CREATE TABLE IF NOT EXISTS system_migrations (key TEXT PRIMARY KEY, applied_at TEXT)').run();
            const localRow = db.prepare('SELECT key FROM system_migrations WHERE key = ? LIMIT 1').get(UAT_MIGRATION_KEY);
            if (!localRow) {
                try {
                    db.prepare(
                        `DELETE FROM order_items WHERE order_id != ? AND order_id IN (SELECT id FROM orders WHERE id != ? AND (created_at IS NULL OR datetime(created_at) <= datetime(?)))`
                    ).run(PRESERVED_LIVE_ORDER_ID, PRESERVED_LIVE_ORDER_ID, UAT_CUTOFF_ISO);
                } catch (_) {}
                try {
                    db.prepare(
                        `DELETE FROM order_consents WHERE order_number != ? AND order_number IN (SELECT id FROM orders WHERE id != ? AND (created_at IS NULL OR datetime(created_at) <= datetime(?)))`
                    ).run(PRESERVED_LIVE_ORDER_ID, PRESERVED_LIVE_ORDER_ID, UAT_CUTOFF_ISO);
                } catch (_) {}
                try {
                    db.prepare(
                        `DELETE FROM paycorp_sessions WHERE order_id != ? AND (created_at IS NULL OR datetime(created_at) <= datetime(?))`
                    ).run(PRESERVED_LIVE_ORDER_ID, UAT_CUTOFF_ISO);
                } catch (_) {}
                try {
                    db.prepare(
                        `DELETE FROM orders WHERE id != ? AND (created_at IS NULL OR datetime(created_at) <= datetime(?))`
                    ).run(PRESERVED_LIVE_ORDER_ID, UAT_CUTOFF_ISO);
                } catch (_) {}
                try {
                    db.prepare(
                        `DELETE FROM tour_bookings WHERE id != ? AND (created_at IS NULL OR datetime(created_at) <= datetime(?))`
                    ).run(PRESERVED_LIVE_ORDER_ID, UAT_CUTOFF_ISO);
                } catch (_) {}

                db.prepare('INSERT OR IGNORE INTO system_migrations (key, applied_at) VALUES (?, ?)').run(UAT_MIGRATION_KEY, nowIso);
            }
        } catch (e) {
            console.warn('⚠️ [UAT Cleanup SQLite] Warning:', e.message);
        }

        completedThisProcess = true;
        return true;
    })().finally(() => {
        inFlightPromise = null;
    });

    return inFlightPromise;
}

module.exports = {
    ensureUatCleanupApplied,
    UAT_MIGRATION_KEY,
    PRESERVED_LIVE_ORDER_ID
};
