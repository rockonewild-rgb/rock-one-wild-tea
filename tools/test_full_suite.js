require('dotenv').config();
const http = require('http');
const { queryTurso, pingTurso, executeTurso } = require('../server/db/turso');

async function testDatabase() {
    console.log('\n--- 1. Testing Turso Cloud Database ---');
    try {
        const ping = await pingTurso();
        console.log('Turso Ping Health:', ping);

        const tables = await queryTurso("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'");
        console.log('✅ Connected to Turso Cloud! Found tables:', tables.map(t => t.name));

        const orderCountBefore = await queryTurso("SELECT COUNT(*) as c FROM orders");
        const tourCountBefore = await queryTurso("SELECT COUNT(*) as c FROM tour_bookings");
        const orderCount = orderCountBefore[0]?.c || 0;
        const tourCount = tourCountBefore[0]?.c || 0;

        console.log(`Current orders in Turso: ${orderCount}`);
        console.log(`Current tour bookings in Turso: ${tourCount}`);
        return { orderCountBefore: orderCount, tourCountBefore: tourCount };
    } catch (err) {
        console.error('❌ Database error:', err.message);
        throw err;
    }
}

function postJson(urlPath, data) {
    return new Promise((resolve, reject) => {
        const payload = JSON.stringify(data);
        const req = http.request({
            hostname: 'localhost',
            port: 3000,
            path: urlPath,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload)
            }
        }, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(body);
                    resolve({ statusCode: res.statusCode, body: parsed });
                } catch (e) {
                    resolve({ statusCode: res.statusCode, raw: body });
                }
            });
        });
        req.on('error', reject);
        req.write(payload);
        req.end();
    });
}

function getJson(urlPath, headers = {}) {
    return new Promise((resolve, reject) => {
        const req = http.request({
            hostname: 'localhost',
            port: 3000,
            path: urlPath,
            method: 'GET',
            headers: headers
        }, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(body);
                    resolve({ statusCode: res.statusCode, body: parsed });
                } catch (e) {
                    resolve({ statusCode: res.statusCode, raw: body });
                }
            });
        });
        req.on('error', reject);
        req.end();
    });
}

async function runTests() {
    console.log('🚀 STARTING FULL SYSTEM INTEGRATION TEST');
    const { orderCountBefore, tourCountBefore } = await testDatabase();

    // 2. Test Order Creation & Turso Sync
    console.log('\n--- 2. Testing Product Purchase Flow (POST /api/orders) ---');
    const testOrderId = `TEST-ORD-${Date.now()}`;
    const testOrderPayload = {
        id: testOrderId,
        customer_name: 'Lord Arthur Hamilton',
        customer_email: 'rockonewild@gmail.com', // Concierge address for safe delivery
        customer_phone: '+94 77 320 9950',
        shipping_address: 'Suite 4B, Royal Ceylon Residency, Colombo 03, Sri Lanka',
        subtotal_usd: 120,
        shipping_usd: 0,
        discount_usd: 15,
        total_usd: 105,
        currency_code: 'USD',
        currency_rate: 1.0,
        total_in_currency: 105,
        payment_method: 'Direct Bank Transfer',
        payment_status: 'Pending Verification',
        fulfillment_status: 'Processing',
        bespoke_notes: 'Automated test purchase for Rock One Wild Silver Tips 100g',
        items: [
            {
                id: 'prod-rock-one-black-tea-4431',
                name: 'Imperial Silver Tips',
                weight: '100g',
                quantity: 1,
                price_usd: 120
            }
        ]
    };

    const orderRes = await postJson('/api/orders', testOrderPayload);
    console.log(`Order submission response status: ${orderRes.statusCode}`);
    console.log('Order submission response body:', JSON.stringify(orderRes.body, null, 2));

    if (orderRes.statusCode === 201 || orderRes.statusCode === 200) {
        console.log('✅ Order created successfully in API!');
    } else {
        console.error('❌ Order creation failed:', orderRes);
    }

    // Verify order in Turso DB directly
    const dbOrderRows = await queryTurso("SELECT * FROM orders WHERE id = ?", [testOrderId]);
    const dbOrder = dbOrderRows && dbOrderRows[0];
    if (dbOrder) {
        console.log(`✅ VERIFIED IN TURSO CLOUD! Order ${dbOrder.id} exists for customer: ${dbOrder.customer_name}, Total: $${dbOrder.total_usd}`);
    } else {
        console.error(`❌ Order ${testOrderId} not found in Turso Cloud!`);
    }

    // 3. Test Tour Booking Flow & Turso Sync
    console.log('\n--- 3. Testing Tour Booking Flow (POST /api/tours/book) ---');
    const testTourId = `TEST-TOUR-${Date.now()}`;
    const testTourPayload = {
        id: testTourId,
        tour_date: new Date(Date.now() + 86400000).toISOString().split('T')[0], // tomorrow
        time_slot: '09:30 AM',
        guest_name: 'Lady Genevieve Clark',
        guest_email: 'rockonewild@gmail.com',
        guest_phone: '+94 77 320 9950',
        guest_count: 2,
        notes: 'Vegetarian tasting snacks requested for Gongfu session',
        package_name: 'Ceylon Artisan Plucking & Gongfu Sensory Cupping',
        payment_method: 'bank',
        total_price: 150,
        currency_code: 'USD',
        total_in_currency: 150
    };

    const tourRes = await postJson('/api/tours/book', testTourPayload);
    console.log(`Tour booking response status: ${tourRes.statusCode}`);
    console.log('Tour booking response body:', JSON.stringify(tourRes.body, null, 2));

    if (tourRes.statusCode === 201 || tourRes.statusCode === 200) {
        console.log('✅ Tour booking created successfully in API!');
    } else {
        console.error('❌ Tour booking failed:', tourRes);
    }

    // Verify tour booking in Turso DB directly
    const dbTourRows = await queryTurso("SELECT * FROM tour_bookings WHERE id = ?", [testTourId]);
    const dbTour = dbTourRows && dbTourRows[0];
    if (dbTour) {
        console.log(`✅ VERIFIED IN TURSO CLOUD! Tour booking ${dbTour.id} exists for guest: ${dbTour.guest_name}, Slot: ${dbTour.time_slot} on ${dbTour.tour_date}`);
    } else {
        console.error(`❌ Tour booking ${testTourId} not found in Turso Cloud!`);
    }

    // 4. Test Email Service
    console.log('\n--- 4. Testing Email Dispatch Status ---');
    console.log('Order email delivery status:', orderRes.body ? orderRes.body.email_delivery : 'N/A');
    console.log('Tour email delivery status:', tourRes.body ? tourRes.body.email_delivery : 'N/A');

    // 5. Test Admin Operations API Endpoints
    console.log('\n--- 5. Testing Admin Operations API Endpoints ---');
    const ordersList = await getJson('/api/orders');
    console.log(`GET /api/orders status: ${ordersList.statusCode}, source: ${ordersList.body?.source}, count: ${ordersList.body?.count}`);
    const ordersArray = ordersList.body?.data || [];
    const foundOrderInList = ordersArray.some(o => o.id === testOrderId);
    console.log(`Admin orders list contains test order: ${foundOrderInList ? '✅ YES' : '❌ NO'}`);

    const toursList = await getJson('/api/tours/bookings');
    console.log(`GET /api/tours/bookings status: ${toursList.statusCode}, source: ${toursList.body?.source}, count: ${toursList.body?.count}`);
    const toursArray = toursList.body?.data || [];
    const foundTourInList = toursArray.some(t => t.id === testTourId);
    console.log(`Admin tours list contains test booking: ${foundTourInList ? '✅ YES' : '❌ NO'}`);

    // Clean up test records from Turso
    console.log('\n--- 6. Cleaning Up Test Records from Turso ---');
    await executeTurso("DELETE FROM orders WHERE id = ?", [testOrderId]);
    await executeTurso("DELETE FROM tour_bookings WHERE id = ?", [testTourId]);
    console.log(`Deleted temporary test records ${testOrderId} and ${testTourId} from Turso Cloud.`);

    // Verify final Turso DB counts
    const orderCountAfter = await queryTurso("SELECT COUNT(*) as c FROM orders");
    const tourCountAfter = await queryTurso("SELECT COUNT(*) as c FROM tour_bookings");
    console.log(`Final Orders count in Turso: ${orderCountAfter[0]?.c} (Started with ${orderCountBefore})`);
    console.log(`Final Tour Bookings count in Turso: ${tourCountAfter[0]?.c} (Started with ${tourCountBefore})`);

    console.log('\n========================================');
    console.log('🏁 BACKEND & TURSO INTEGRATION TEST COMPLETE');
    console.log('========================================');
}

runTests().catch(err => {
    console.error('Test suite failed:', err);
    process.exit(1);
});
