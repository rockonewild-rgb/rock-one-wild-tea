const express = require('express');
const router = express.Router();
const { db } = require('../db/database');
const { isTursoAvailable, queryTurso, executeTurso } = require('../db/turso');
const { sendOrderPlacedEmails, sendOrderPaymentConfirmedEmail, sendTourGatePassEmail } = require('../services/email');

/**
 * POST /api/orders
 * Create a new order with items
 */
router.post('/', async (req, res) => {
    try {
        const {
            id: customOrderId,
            customer_name, customer_email, customer_phone = '',
            shipping_address, items = [],
            subtotal_usd, shipping_usd = 0, discount_usd = 0, total_usd,
            currency_code = 'USD', currency_rate = 1.0, total_in_currency,
            payment_method = 'bank', bespoke_notes = '', slip_image = ''
        } = req.body;

        if (!customer_name || !customer_email || !shipping_address || !items || items.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Customer name, email, shipping address, and at least one item are required.'
            });
        }

        const orderId = customOrderId || ('ORD-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(Math.random() * 900 + 100));
        const subtotal = Number(subtotal_usd || total_usd || 0);
        const shippingFee = Number(shipping_usd || 0);
        const discount = Number(discount_usd || 0);
        const total = Number(total_usd || (subtotal + shippingFee - discount) || 0);
        const currRate = Number(currency_rate || 1.0);
        const totalCurr = Number(total_in_currency || total || 0);

        const isInstantPaid = ['card', 'paypal'].includes(String(payment_method || '').toLowerCase()) ||
            ['paid', 'paid & confirmed'].includes(String(req.body.payment_status || '').toLowerCase());

        const orderRecord = {
            id: orderId,
            customer_name,
            customer_email,
            customer_phone,
            shipping_address,
            subtotal_usd: subtotal,
            shipping_usd: shippingFee,
            discount_usd: discount,
            total_usd: total,
            currency_code,
            currency_rate: currRate,
            total_in_currency: totalCurr,
            payment_method,
            payment_status: isInstantPaid ? 'paid' : (payment_method === 'cod' ? 'pending_cod' : 'pending_deposit'),
            fulfillment_status: 'processing',
            slip_image,
            bespoke_notes: bespoke_notes || ''
        };

        const itemRecords = items.map((it, idx) => ({
            id: `${orderId}-item-${idx + 1}`,
            order_id: orderId,
            product_id: it.id || it.product_id || ('prod-' + (idx + 1)),
            product_name: it.name || it.product_name || 'Artisanal Tea Item',
            quantity: Number(it.quantity) || 1,
            unit_price_usd: Number(it.unit_price_usd || it.price_usd || it.price) || 0,
            total_price_usd: (Number(it.unit_price_usd || it.price_usd || it.price) || 0) * (Number(it.quantity) || 1),
            gift_options: it.giftOptions || it.gift_options || {}
        }));

        // 1. Insert into Turso Cloud (Primary)
        if (isTursoAvailable()) {
            const tursoRes = await executeTurso(`
                INSERT OR REPLACE INTO orders (id, customer_name, customer_email, customer_phone, shipping_address, subtotal_usd, shipping_usd, discount_usd, total_usd, currency_code, currency_rate, total_in_currency, payment_method, payment_status, fulfillment_status, bespoke_notes, slip_image)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                orderId, customer_name, customer_email, customer_phone,
                shipping_address, subtotal, shippingFee, discount, total, currency_code,
                currRate, totalCurr, payment_method,
                orderRecord.payment_status, 'processing', bespoke_notes || '', slip_image || ''
            ]);
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not save order to Turso cloud database.' });
            }

            for (const it of itemRecords) {
                await executeTurso(`
                    INSERT OR REPLACE INTO order_items (id, order_id, product_id, product_name, quantity, unit_price_usd, total_price_usd, gift_options)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                `, [it.id, orderId, it.product_id, it.product_name, it.quantity, it.unit_price_usd, it.total_price_usd, JSON.stringify(it.gift_options)]);
            }
        }

        // 2. Local SQLite sync (Offline Fallback)
        try {
            const insertOrder = db.prepare(`
                INSERT OR REPLACE INTO orders (id, customer_name, customer_email, customer_phone, shipping_address, subtotal_usd, shipping_usd, discount_usd, total_usd, currency_code, currency_rate, total_in_currency, payment_method, payment_status, fulfillment_status, bespoke_notes)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `);
            insertOrder.run(
                orderId, customer_name, customer_email, customer_phone,
                shipping_address, subtotal, shippingFee, discount, total, currency_code,
                currRate, totalCurr, payment_method,
                orderRecord.payment_status, 'processing', bespoke_notes || ''
            );

            const insertItem = db.prepare(`
                INSERT OR REPLACE INTO order_items (id, order_id, product_id, product_name, quantity, unit_price_usd, total_price_usd, gift_options)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `);
            itemRecords.forEach(it => {
                insertItem.run(it.id, orderId, it.product_id, it.product_name, it.quantity, it.unit_price_usd, it.total_price_usd, JSON.stringify(it.gift_options));
            });
        } catch (e) {}

        // Dispatch 2-Step Emails: Step 1 (Order Placed) + if instantly paid by Card, Step 2 (Payment Confirmed)
        let emailStatus = { step1: null, step2: null };
        try {
            emailStatus.step1 = await sendOrderPlacedEmails({
                ...orderRecord,
                items: itemRecords
            });
            if (isInstantPaid && String(payment_method || '').toLowerCase() !== 'paypal') {
                emailStatus.step2 = await sendOrderPaymentConfirmedEmail({
                    ...orderRecord,
                    items: itemRecords
                });
            }
        } catch (mailErr) {
            console.error('⚠️ Order email dispatch error:', mailErr.message);
        }

        res.status(201).json({
            success: true,
            message: 'Order created successfully',
            order_id: orderId,
            data: {
                ...orderRecord,
                items: itemRecords
            },
            email_delivery: emailStatus
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * GET /api/orders
 */
router.get('/', async (req, res) => {
    try {
        // 1. Turso Cloud (Primary)
        if (isTursoAvailable()) {
            const tursoOrders = await queryTurso('SELECT * FROM orders ORDER BY created_at DESC');
            if (Array.isArray(tursoOrders)) {
                const tursoItems = (await queryTurso('SELECT * FROM order_items')) || [];
                const fullOrders = tursoOrders.map(ord => ({
                    ...ord,
                    order_items: tursoItems.filter(it => it.order_id === ord.id).map(it => ({
                        ...it,
                        gift_options: it.gift_options ? (typeof it.gift_options === 'string' ? JSON.parse(it.gift_options) : it.gift_options) : null
                    }))
                }));
                return res.json({ success: true, count: fullOrders.length, data: fullOrders, source: 'turso' });
            }
        }

        // 2. Local SQLite (Offline Fallback)
        const orders = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
        const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');

        const fullOrders = orders.map(ord => ({
            ...ord,
            order_items: getItems.all(ord.id).map(it => ({
                ...it,
                gift_options: it.gift_options ? JSON.parse(it.gift_options) : null
            }))
        }));

        res.json({ success: true, count: fullOrders.length, data: fullOrders, source: 'sqlite' });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * POST /api/orders/:id/confirm
 * Confirm payment on order / transaction. If associated with a tour booking, automatically dispatches Gate Pass email.
 */
router.post('/:id/confirm', async (req, res) => {
    try {
        const orderId = req.params.id;
        const { note = 'Deposit slip approved by Admin' } = req.body;
        const nowIso = new Date().toISOString();

        // 1. Check if this is or links to a tour booking
        const isTourRef = orderId.startsWith('TR-') || orderId.startsWith('TB-') || (req.body.category === 'tour');
        let tourBooking = null;

        if (isTourRef) {
            if (isTursoAvailable()) {
                try {
                    const rows = await queryTurso('SELECT * FROM tour_bookings WHERE id = ? LIMIT 1', [orderId]);
                    if (Array.isArray(rows) && rows[0]) tourBooking = rows[0];
                } catch (_) {}
            }
            if (!tourBooking) {
                try {
                    tourBooking = db.prepare('SELECT * FROM tour_bookings WHERE id = ?').get(orderId);
                } catch (e) {}
            }
        }

        // If it is a tour booking, update tour_bookings and dispatch Gate Pass
        let gatePassDelivery = null;
        if (tourBooking || isTourRef) {
            const bookingToConfirm = tourBooking || {
                id: orderId,
                guest_name: req.body.customerName || req.body.customer_name || 'Estate Guest',
                guest_email: req.body.email || req.body.customer_email || '',
                tour_date: req.body.tour_date || req.body.tourDate || 'Confirmed Date',
                time_slot: req.body.time_slot || req.body.timeSlot || '10:00 AM - 11:30 AM',
                guest_count: req.body.guest_count || req.body.guests || 1,
                package_name: req.body.packageName || req.body.package_name || 'Highland Estate Factory Tour & Cupping',
                status: 'confirmed'
            };

            if (isTursoAvailable()) {
                const tTourRes = await executeTurso(`
                    UPDATE tour_bookings 
                    SET status = 'confirmed', validated_at = ?, validation_note = ? 
                    WHERE id = ?
                `, [nowIso, note, orderId]);
                if (!tTourRes) {
                    return res.status(503).json({ success: false, error: 'Could not confirm tour booking in Turso cloud database.' });
                }
            }

            try {
                db.prepare(`
                    UPDATE tour_bookings 
                    SET status = 'confirmed', validated_at = ?, validation_note = ? 
                    WHERE id = ?
                `).run(nowIso, note, orderId);
            } catch (e) {}

            try {
                gatePassDelivery = await sendTourGatePassEmail(bookingToConfirm);
            } catch (mailErr) {
                console.error('❌ Tour Gate Pass email error in orders/confirm:', mailErr.message);
            }
        }

        // Fetch existing order + items before updating so we can email Step 2 Payment Confirmation to customer
        let existingOrder = null;
        let existingItems = [];
        if (!isTourRef) {
            if (isTursoAvailable()) {
                try {
                    const oRows = await queryTurso('SELECT * FROM orders WHERE id = ? LIMIT 1', [orderId]);
                    if (Array.isArray(oRows) && oRows[0]) existingOrder = oRows[0];
                    const iRows = await queryTurso('SELECT * FROM order_items WHERE order_id = ?', [orderId]);
                    if (Array.isArray(iRows)) existingItems = iRows;
                } catch (_) {}
            }
            if (!existingOrder) {
                try {
                    existingOrder = db.prepare('SELECT * FROM orders WHERE id = ? OR booking_id = ?').get(orderId, orderId);
                    if (existingOrder) {
                        existingItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(existingOrder.id || orderId);
                    }
                } catch (_) {}
            }
        }

        // Update orders table in Turso & SQLite
        if (isTursoAvailable()) {
            const tOrdRes = await executeTurso(`
                UPDATE orders 
                SET payment_status = 'paid', validated_at = ?, validation_note = ? 
                WHERE id = ?
            `, [nowIso, note, orderId]);
            if (!tOrdRes) {
                return res.status(503).json({ success: false, error: 'Could not confirm order payment in Turso cloud database.' });
            }
        }

        try {
            db.prepare(`
                UPDATE orders 
                SET payment_status = 'paid', validated_at = ?, validation_note = ? 
                WHERE id = ? OR booking_id = ?
            `).run(nowIso, note, orderId, orderId);
        } catch (e) {}

        // Dispatch Step 2 Payment Confirmation Email to Product Order Customer
        let orderEmailDelivery = null;
        if (!isTourRef) {
            try {
                const mergedOrderForEmail = {
                    ...(existingOrder || {}),
                    id: orderId,
                    customer_name: (existingOrder && existingOrder.customer_name) || req.body.customer_name || req.body.customerName || 'Valued Patron',
                    customer_email: (existingOrder && existingOrder.customer_email) || req.body.customer_email || req.body.email || '',
                    customer_phone: (existingOrder && existingOrder.customer_phone) || req.body.customer_phone || req.body.phone || '',
                    shipping_address: (existingOrder && existingOrder.shipping_address) || req.body.shipping_address || req.body.address || 'Standard International Delivery',
                    total_usd: (existingOrder && existingOrder.total_usd !== undefined) ? existingOrder.total_usd : (req.body.total_usd || 0),
                    total_in_currency: (existingOrder && existingOrder.total_in_currency !== undefined) ? existingOrder.total_in_currency : (req.body.total_in_currency || req.body.total_usd || 0),
                    currency_code: (existingOrder && existingOrder.currency_code) || req.body.currency_code || 'USD',
                    currency_rate: (existingOrder && existingOrder.currency_rate) || req.body.currency_rate || 1,
                    validation_note: note,
                    items: existingItems.length > 0 ? existingItems : (Array.isArray(req.body.items) ? req.body.items : [])
                };
                if (mergedOrderForEmail.customer_email) {
                    orderEmailDelivery = await sendOrderPaymentConfirmedEmail(mergedOrderForEmail);
                }
            } catch (mailErr) {
                console.error('❌ Order Payment Confirmation email error:', mailErr.message);
            }
        }

        res.json({
            success: true,
            message: `Payment confirmed for ${orderId}. ${isTourRef ? 'Official Gate Pass dispatched to guest.' : 'Payment confirmation email dispatched to customer.'}`,
            id: orderId,
            gate_pass_delivery: gatePassDelivery,
            email_delivery: orderEmailDelivery
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * DELETE /api/orders/:id
 */
router.delete('/:id', async (req, res) => {
    try {
        const orderId = req.params.id;
        if (isTursoAvailable()) {
            await executeTurso('DELETE FROM order_items WHERE order_id = ?', [orderId]);
            const delRes = await executeTurso('DELETE FROM orders WHERE id = ?', [orderId]);
            if (!delRes) {
                return res.status(503).json({ success: false, error: 'Could not delete order from Turso cloud database.' });
            }
        }

        try {
            db.prepare('DELETE FROM order_items WHERE order_id = ?').run(orderId);
            db.prepare('DELETE FROM orders WHERE id = ?').run(orderId);
        } catch (e) {}

        res.json({ success: true, message: 'Order deleted successfully', id: orderId });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
