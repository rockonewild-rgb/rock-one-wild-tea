const express = require('express');
const router = express.Router();
const { db } = require('../db/database');
const { isTursoAvailable, queryTurso } = require('../db/turso');
const { ensureUatCleanupApplied } = require('../services/uatCleanup');

/**
 * GET /api/stats
 * Aggregate dashboard metrics (Turso Cloud Primary)
 */
router.get('/', async (req, res) => {
    try {
        await ensureUatCleanupApplied();
        // 1. Turso Cloud (Primary)
        if (isTursoAvailable()) {
            try {
                const [prods, ords, books, inqs, subs, boxes] = await Promise.all([
                    queryTurso('SELECT COUNT(*) as c FROM products'),
                    queryTurso("SELECT COALESCE(SUM(CASE WHEN LOWER(COALESCE(payment_status, '')) = 'paid' THEN total_usd ELSE 0 END), 0) as rev, COUNT(CASE WHEN LOWER(COALESCE(payment_status, '')) = 'paid' THEN 1 END) as c FROM orders"),
                    queryTurso('SELECT COUNT(*) as c FROM tour_bookings'),
                    queryTurso('SELECT COUNT(*) as c FROM inquiries'),
                    queryTurso('SELECT COUNT(*) as c FROM newsletter_subscribers'),
                    queryTurso('SELECT status, COUNT(*) as c FROM boxes GROUP BY status')
                ]);

                if (prods && ords && books && inqs && subs && boxes) {
                    const boxStats = { available: 0, reserved: 0, sold: 0 };
                    boxes.forEach(b => {
                        const st = (b.status || 'available').toLowerCase();
                        boxStats[st] = (boxStats[st] || 0) + Number(b.c || 0);
                    });

                    return res.json({
                        success: true,
                        source: 'turso',
                        data: {
                            total_products: Number(prods[0]?.c || 0),
                            total_orders: Number(ords[0]?.c || 0),
                            total_revenue_usd: Number(ords[0]?.rev || 0),
                            total_tour_bookings: Number(books[0]?.c || 0),
                            total_inquiries: Number(inqs[0]?.c || 0),
                            total_subscribers: Number(subs[0]?.c || 0),
                            collector_boxes: boxStats,
                            server_time: new Date().toISOString()
                        }
                    });
                }
            } catch (te) {
                console.warn('⚠️ [Turso] Stats aggregation error:', te.message);
            }
        }

        // 2. Local SQLite (Offline Fallback)
        const totalProducts = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
        const totalOrders = db.prepare("SELECT COUNT(*) as count FROM orders WHERE LOWER(COALESCE(payment_status, '')) = 'paid'").get().count;
        const revenue = db.prepare("SELECT COALESCE(SUM(CASE WHEN LOWER(COALESCE(payment_status, '')) = 'paid' THEN total_usd ELSE 0 END), 0) as total FROM orders").get().total;
        const totalBookings = db.prepare('SELECT COUNT(*) as count FROM tour_bookings').get().count;
        const totalInquiries = db.prepare('SELECT COUNT(*) as count FROM inquiries').get().count;
        const totalSubscribers = db.prepare('SELECT COUNT(*) as count FROM newsletter_subscribers').get().count;

        const boxes = db.prepare('SELECT status, COUNT(*) as count FROM boxes GROUP BY status').all();
        const boxStats = { available: 0, reserved: 0, sold: 0 };
        boxes.forEach(b => {
            boxStats[b.status] = b.count;
        });

        res.json({
            success: true,
            source: 'sqlite',
            data: {
                total_products: totalProducts,
                total_orders: totalOrders,
                total_revenue_usd: revenue,
                total_tour_bookings: totalBookings,
                total_inquiries: totalInquiries,
                total_subscribers: totalSubscribers,
                collector_boxes: boxStats,
                server_time: new Date().toISOString()
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
