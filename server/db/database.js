const fs = require('fs');
const os = require('os');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

// Detect writable directory for local vs Vercel / AWS Lambda
let dbPath;
if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NODE_ENV === 'production') {
    const tmpDir = os.tmpdir() || '/tmp';
    dbPath = path.join(tmpDir, 'teafactory.db');
    
    // Copy bundled seed database to /tmp if it doesn't exist yet in /tmp
    const bundledDb = path.join(__dirname, '../../data/teafactory.db');
    if (fs.existsSync(bundledDb) && !fs.existsSync(dbPath)) {
        try {
            fs.copyFileSync(bundledDb, dbPath);
        } catch (e) {
            console.warn('Notice copying db to /tmp:', e.message);
        }
    }
} else {
    const dataDir = path.join(__dirname, '../../data');
    if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
    }
    dbPath = path.join(dataDir, 'teafactory.db');
}

const db = new DatabaseSync(dbPath);

// SQLite Performance Pragmas
try {
    db.exec(`
        PRAGMA foreign_keys = ON;
        PRAGMA journal_mode = WAL;
        PRAGMA synchronous = NORMAL;
        PRAGMA cache_size = 10000;
        PRAGMA temp_store = MEMORY;
    `);
} catch (e) {
    db.exec('PRAGMA foreign_keys = ON;');
}

/**
 * Initialize all database tables
 */
function initSchema() {
    db.exec(`
        -- 1. Products Table
        CREATE TABLE IF NOT EXISTS products (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            type TEXT NOT NULL,
            season TEXT,
            grade TEXT,
            elevation TEXT,
            price_usd REAL NOT NULL,
            shipping_fee_usd REAL DEFAULT 0.0,
            stock INTEGER DEFAULT 10,
            image TEXT,
            description TEXT,
            flavor_notes TEXT, -- JSON array of strings
            brewing_guide TEXT, -- JSON object
            is_reserve INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- 2. Numbered Collector Boxes (Allocations) Table
        CREATE TABLE IF NOT EXISTS boxes (
            number INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            reserve_flush TEXT NOT NULL,
            price_usd REAL NOT NULL,
            status TEXT DEFAULT 'available', -- 'available' | 'reserved' | 'sold'
            allocated_to TEXT,
            gold_seal_code TEXT,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- 3. Tour Slots Table
        CREATE TABLE IF NOT EXISTS tour_slots (
            id TEXT PRIMARY KEY,
            tour_date TEXT NOT NULL,
            time_slot TEXT NOT NULL,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            max_capacity INTEGER DEFAULT 12,
            booked_seats INTEGER DEFAULT 0,
            price_usd REAL DEFAULT 65.0,
            is_active INTEGER DEFAULT 1
        );

        -- 4. Tour Bookings Table
        CREATE TABLE IF NOT EXISTS tour_bookings (
            id TEXT PRIMARY KEY,
            tour_slot_id TEXT,
            tour_date TEXT NOT NULL,
            time_slot TEXT NOT NULL,
            guest_name TEXT NOT NULL,
            guest_email TEXT NOT NULL,
            guest_phone TEXT,
            guest_count INTEGER NOT NULL,
            notes TEXT,
            status TEXT DEFAULT 'confirmed', -- 'confirmed' | 'cancelled'
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- 5. Orders Table
        CREATE TABLE IF NOT EXISTS orders (
            id TEXT PRIMARY KEY,
            customer_name TEXT NOT NULL,
            customer_email TEXT NOT NULL,
            customer_phone TEXT,
            shipping_address TEXT NOT NULL,
            subtotal_usd REAL NOT NULL,
            shipping_usd REAL DEFAULT 0,
            discount_usd REAL DEFAULT 0,
            total_usd REAL NOT NULL,
            currency_code TEXT DEFAULT 'USD',
            currency_rate REAL DEFAULT 1.0,
            total_in_currency REAL NOT NULL,
            payment_method TEXT DEFAULT 'credit_card',
            payment_status TEXT DEFAULT 'paid',
            fulfillment_status TEXT DEFAULT 'processing',
            bespoke_notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- 6. Order Items Table
        CREATE TABLE IF NOT EXISTS order_items (
            id TEXT PRIMARY KEY,
            order_id TEXT NOT NULL,
            product_id TEXT NOT NULL,
            product_name TEXT NOT NULL,
            quantity INTEGER NOT NULL,
            unit_price_usd REAL NOT NULL,
            total_price_usd REAL NOT NULL,
            gift_options TEXT, -- JSON object
            FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS paycorp_sessions (
            reqid TEXT PRIMARY KEY,
            order_id TEXT NOT NULL,
            client_ref TEXT,
            client_id TEXT,
            amount_cents INTEGER NOT NULL,
            currency TEXT DEFAULT 'LKR',
            amount_usd REAL DEFAULT 0,
            customer_email TEXT,
            return_origin TEXT,
            status TEXT DEFAULT 'INITIATED',
            txn_reference TEXT,
            response_code TEXT,
            response_text TEXT,
            card_brand TEXT,
            card_masked TEXT,
            auth_code TEXT,
            result_json TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            completed_at TEXT,
            terms_accepted_at TEXT,
            terms_version TEXT
        );

        -- 6b. Immutable Checkout Terms & Conditions Consent Audit Table
        CREATE TABLE IF NOT EXISTS order_consents (
            order_number TEXT PRIMARY KEY,
            terms_accepted INTEGER NOT NULL DEFAULT 1,
            terms_version TEXT NOT NULL,
            terms_accepted_at TEXT NOT NULL,
            customer_ip TEXT,
            user_agent TEXT,
            checkout_channel TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- 7. Concierge Inquiries Table
        CREATE TABLE IF NOT EXISTS inquiries (
            id TEXT PRIMARY KEY,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT,
            service_interested TEXT,
            budget_range TEXT,
            message TEXT NOT NULL,
            status TEXT DEFAULT 'new', -- 'new' | 'in_review' | 'resolved'
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- 8. Customer Reviews Table
        CREATE TABLE IF NOT EXISTS reviews (
            id TEXT PRIMARY KEY,
            author TEXT NOT NULL,
            role TEXT,
            location TEXT,
            rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
            title TEXT,
            content TEXT NOT NULL,
            date_str TEXT,
            is_verified INTEGER DEFAULT 1,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- 9. Announcements & Bulletins Table
        CREATE TABLE IF NOT EXISTS announcements (
            id TEXT PRIMARY KEY,
            tag TEXT NOT NULL,
            date_str TEXT NOT NULL,
            heading TEXT NOT NULL,
            content TEXT NOT NULL,
            image TEXT,
            link TEXT,
            is_active INTEGER DEFAULT 1,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- 10. Newsletter Subscribers Table
        CREATE TABLE IF NOT EXISTS newsletter_subscribers (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            source TEXT DEFAULT 'website_banner',
            subscribed_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- 11. Customer Patron Accounts Table (Offline / Local Fallback alongside Turso Cloud)
        CREATE TABLE IF NOT EXISTS customer_users (
            id TEXT PRIMARY KEY,
            full_name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            phone TEXT DEFAULT '',
            password_hash TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- 12. Promotional Coupons & Vouchers Table
        CREATE TABLE IF NOT EXISTS coupons (
            id TEXT PRIMARY KEY,
            code TEXT UNIQUE NOT NULL,
            percent INTEGER NOT NULL,
            label TEXT NOT NULL,
            min_spend REAL DEFAULT 0,
            start_date TEXT,
            expiry_date TEXT,
            visibility TEXT DEFAULT 'private', -- 'private' | 'public'
            status TEXT DEFAULT 'active',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- 13. Tour Operations & Pricing Configuration Table
        CREATE TABLE IF NOT EXISTS tour_settings (
            key TEXT PRIMARY KEY,
            value TEXT,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- 14. Dynamic Product Traceability Batches Table
        CREATE TABLE IF NOT EXISTS traceability_batches (
            id TEXT PRIMARY KEY,
            batch_number TEXT UNIQUE NOT NULL,
            product_id TEXT NOT NULL,
            is_active_on_shop INTEGER DEFAULT 0,
            estate_name TEXT DEFAULT 'Rock One Wild Tea Estate',
            region TEXT DEFAULT 'Uva, Sri Lanka',
            gps_coordinates TEXT,
            garden_images TEXT,
            forest_connection_story TEXT,
            cultivation_area TEXT,
            tea_variety TEXT,
            cultivation_method TEXT,
            eco_friendly_practices TEXT,
            cultivation_image TEXT,
            plucking_date TEXT,
            plucking_method TEXT,
            harvested_quantity TEXT,
            plucking_image TEXT,
            harvest_temperature TEXT,
            harvest_humidity TEXT,
            harvest_rainfall TEXT,
            harvest_environmental_observations TEXT,
            harvest_env_image TEXT,
            manufacturing_date TEXT,
            manufacturing_process_overview TEXT,
            withering_details TEXT,
            hand_rolling_details TEXT,
            fermentation_details TEXT,
            drying_details TEXT,
            manufacturing_image TEXT,
            net_weight TEXT,
            packing_date TEXT,
            best_before_date TEXT,
            product_info_image TEXT,
            tasting_aroma TEXT,
            tasting_strength TEXT,
            tasting_finish TEXT,
            producer_story TEXT,
            family_photo_url TEXT,
            estate_family_story TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE INDEX IF NOT EXISTS idx_traceability_product_id ON traceability_batches(product_id);
        CREATE INDEX IF NOT EXISTS idx_traceability_batch_number ON traceability_batches(batch_number);

        -- 15. Hero Slideshow Configuration Table
        CREATE TABLE IF NOT EXISTS hero_slides (
            id TEXT PRIMARY KEY,
            sort_order INTEGER DEFAULT 0,
            image TEXT NOT NULL,
            subtitle TEXT,
            title TEXT,
            tagline TEXT,
            description TEXT,
            enabled INTEGER DEFAULT 1,
            is_heritage INTEGER DEFAULT 0,
            cta_primary_text TEXT,
            cta_primary_target TEXT,
            cta_secondary_text TEXT,
            cta_secondary_target TEXT,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- 16. Estate Photographic Gallery Table
        CREATE TABLE IF NOT EXISTS gallery_images (
            id TEXT PRIMARY KEY,
            sort_order INTEGER DEFAULT 0,
            src TEXT NOT NULL,
            caption TEXT,
            tag TEXT DEFAULT 'Estate & Harvest',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        -- 16b. Tea Experience (Real Estate Photography) Gallery Table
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
        );

        -- 17. Google Business Profile Reviews Cache & Archive Tables
        CREATE TABLE IF NOT EXISTS google_reviews_cache (
            id TEXT PRIMARY KEY,
            place_id TEXT NOT NULL,
            place_name TEXT,
            formatted_address TEXT,
            overall_rating REAL DEFAULT 0,
            user_rating_count INTEGER DEFAULT 0,
            google_maps_uri TEXT,
            write_review_uri TEXT,
            reviews_uri TEXT,
            reviews_json TEXT,
            last_synced_at TEXT
        );

        CREATE TABLE IF NOT EXISTS google_reviews (
            id TEXT PRIMARY KEY,
            place_id TEXT NOT NULL,
            author_name TEXT NOT NULL,
            author_photo_url TEXT,
            author_uri TEXT,
            rating INTEGER NOT NULL,
            text TEXT,
            original_text TEXT,
            language_code TEXT DEFAULT 'en',
            relative_time TEXT,
            publish_time TEXT,
            google_review_name TEXT,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `);

    // Seed initial promotional coupons if empty
    try {
        const cpnCount = db.prepare("SELECT COUNT(*) as count FROM coupons").get();
        if (cpnCount && cpnCount.count === 0) {
            const insertCpn = db.prepare("INSERT INTO coupons (id, code, percent, label, min_spend, visibility, status) VALUES (?, ?, ?, ?, ?, ?, ?)");
            insertCpn.run('cpn-1', 'ESTATE15', 15, '15% OFF Championship Reserve', 0, 'private', 'active');
            insertCpn.run('cpn-2', 'WILD10', 10, '10% OFF Single-Estate Harvest', 0, 'private', 'active');
            insertCpn.run('cpn-3', 'CEYLON20', 20, '20% OFF Highland Flush', 0, 'private', 'active');
            insertCpn.run('cpn-4', 'COLLECTOR', 10, '10% OFF Collector Allocation', 0, 'private', 'active');
            insertCpn.run('cpn-5', 'ROCKONE', 10, '10% OFF Welcome Privilege', 0, 'public', 'active');
        }
    } catch (e) {}

    // Safe migration checks for new columns
    try {
        const prodCols = db.prepare("PRAGMA table_info(products)").all().map(c => c.name);
        if (!prodCols.includes('shipping_fee_usd')) db.prepare("ALTER TABLE products ADD COLUMN shipping_fee_usd REAL DEFAULT 0.0").run();

        const orderCols = db.prepare("PRAGMA table_info(orders)").all().map(c => c.name);
        if (!orderCols.includes('shipping_usd')) db.prepare("ALTER TABLE orders ADD COLUMN shipping_usd REAL DEFAULT 0.0").run();
        if (!orderCols.includes('slip_image')) db.prepare("ALTER TABLE orders ADD COLUMN slip_image TEXT").run();
        if (!orderCols.includes('validated_at')) db.prepare("ALTER TABLE orders ADD COLUMN validated_at TEXT").run();
        if (!orderCols.includes('validation_note')) db.prepare("ALTER TABLE orders ADD COLUMN validation_note TEXT").run();
        if (!orderCols.includes('dispatch_courier')) db.prepare("ALTER TABLE orders ADD COLUMN dispatch_courier TEXT").run();
        if (!orderCols.includes('tracking_number')) db.prepare("ALTER TABLE orders ADD COLUMN tracking_number TEXT").run();
        if (!orderCols.includes('dispatched_at')) db.prepare("ALTER TABLE orders ADD COLUMN dispatched_at TEXT").run();
        if (!orderCols.includes('delivered_at')) db.prepare("ALTER TABLE orders ADD COLUMN delivered_at TEXT").run();
        if (!orderCols.includes('dispatch_note')) db.prepare("ALTER TABLE orders ADD COLUMN dispatch_note TEXT").run();
        if (!orderCols.includes('packed_by')) db.prepare("ALTER TABLE orders ADD COLUMN packed_by TEXT").run();
        if (!orderCols.includes('terms_accepted_at')) db.prepare("ALTER TABLE orders ADD COLUMN terms_accepted_at TEXT").run();
        if (!orderCols.includes('terms_version')) db.prepare("ALTER TABLE orders ADD COLUMN terms_version TEXT").run();
        if (!orderCols.includes('terms_accepted_ip')) db.prepare("ALTER TABLE orders ADD COLUMN terms_accepted_ip TEXT").run();
        if (!orderCols.includes('terms_user_agent')) db.prepare("ALTER TABLE orders ADD COLUMN terms_user_agent TEXT").run();

        try {
            const paycorpCols = db.prepare("PRAGMA table_info(paycorp_sessions)").all().map(c => c.name);
            if (!paycorpCols.includes('terms_accepted_at')) db.prepare("ALTER TABLE paycorp_sessions ADD COLUMN terms_accepted_at TEXT").run();
            if (!paycorpCols.includes('terms_version')) db.prepare("ALTER TABLE paycorp_sessions ADD COLUMN terms_version TEXT").run();
        } catch (_) {}

        const tourCols = db.prepare("PRAGMA table_info(tour_bookings)").all().map(c => c.name);
        if (!tourCols.includes('slip_image')) db.prepare("ALTER TABLE tour_bookings ADD COLUMN slip_image TEXT").run();
        if (!tourCols.includes('validated_at')) db.prepare("ALTER TABLE tour_bookings ADD COLUMN validated_at TEXT").run();
        if (!tourCols.includes('validation_note')) db.prepare("ALTER TABLE tour_bookings ADD COLUMN validation_note TEXT").run();
        if (!tourCols.includes('total_price')) db.prepare("ALTER TABLE tour_bookings ADD COLUMN total_price REAL DEFAULT 0.0").run();
        if (!tourCols.includes('currency_code')) db.prepare("ALTER TABLE tour_bookings ADD COLUMN currency_code TEXT DEFAULT 'USD'").run();
        if (!tourCols.includes('total_in_currency')) db.prepare("ALTER TABLE tour_bookings ADD COLUMN total_in_currency REAL DEFAULT 0.0").run();
        if (!tourCols.includes('package_name')) db.prepare("ALTER TABLE tour_bookings ADD COLUMN package_name TEXT").run();
        if (!tourCols.includes('payment_method')) db.prepare("ALTER TABLE tour_bookings ADD COLUMN payment_method TEXT DEFAULT 'bank'").run();

        const userCols = db.prepare("PRAGMA table_info(customer_users)").all().map(c => c.name);
        if (!userCols.includes('role')) db.prepare("ALTER TABLE customer_users ADD COLUMN role TEXT DEFAULT 'staff'").run();
        if (!userCols.includes('status')) db.prepare("ALTER TABLE customer_users ADD COLUMN status TEXT DEFAULT 'active'").run();
        if (!userCols.includes('last_login')) db.prepare("ALTER TABLE customer_users ADD COLUMN last_login TEXT").run();

        const cpnCols = db.prepare("PRAGMA table_info(coupons)").all().map(c => c.name);
        if (!cpnCols.includes('start_date')) db.prepare("ALTER TABLE coupons ADD COLUMN start_date TEXT").run();
        if (!cpnCols.includes('visibility')) db.prepare("ALTER TABLE coupons ADD COLUMN visibility TEXT DEFAULT 'private'").run();

        const traceCols = db.prepare("PRAGMA table_info(traceability_batches)").all().map(c => c.name);
        [
            'cultivation_image',
            'plucking_image',
            'harvest_temperature',
            'harvest_humidity',
            'harvest_rainfall',
            'harvest_environmental_observations',
            'harvest_env_image',
            'manufacturing_image',
            'product_info_image',
            'tasting_aroma',
            'tasting_strength',
            'tasting_finish'
        ].forEach(col => {
            if (!traceCols.includes(col)) {
                db.prepare(`ALTER TABLE traceability_batches ADD COLUMN ${col} TEXT`).run();
            }
        });
    } catch (e) {
        console.warn('SQLite schema column check notice:', e.message);
    }
}

/**
 * Seed initial database records if empty
 */
function seedInitialData() {
    // Clean out obsolete sample mock products if any exist
    try {
        db.prepare("DELETE FROM products WHERE id IN ('prod-01', 'prod-02', 'prod-03', 'prod-04')").run();
    } catch (_) {}

    // 1. Seed Products (Only client single real product)
    const prodCount = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
    if (prodCount === 0) {
        const insertProd = db.prepare(`
            INSERT INTO products (id, name, category, type, season, grade, elevation, price_usd, stock, image, description, flavor_notes, brewing_guide, is_reserve)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const defaultProducts = [
            {
                id: 'prod-rock-one-black-tea',
                name: 'Rock One Wild Tea – Premium Black Tea',
                category: 'Black Tea',
                type: 'Black Tea',
                season: 'Uva Seasonal Flush 2026',
                grade: 'TRI 2025 Hand-Rolled Whole Leaf',
                elevation: 'Uva Region (3,000–5,000 ft)',
                price_usd: 17.0,
                stock: 50,
                image: 'images/products/rock_one_black_tea_7.jpg',
                description: 'Artisan small-batch Ceylon black tea from our family-owned wild forest tea garden in Sri Lanka\'s Uva Medium region. Handcrafted from clone TRI 2025 to create a smooth, naturally sweet cup with delicate floral notes and gentle honey-like character.',
                flavor_notes: JSON.stringify(['Smooth & Sweet', 'Delicate Floral', 'Honey-Like Character', 'Wild Forest Terroir']),
                brewing_guide: JSON.stringify({
                    shipping_lkr: 500,
                    shippingCharge_lkr: 500,
                    shippingCharge: 19.0,
                    shipping_fee_usd: 19.0,
                    temp: '95°C - 100°C',
                    time: '3 - 4 mins',
                    leaves: '2.5g per 200ml',
                    weight: '50g Pack',
                    netWeight: '50g per Pack',
                    cultivar: 'TRI 2025',
                    origin: 'Uva Medium Growing Region, Sri Lanka',
                    images: [
                        'images/products/rock_one_black_tea_7.jpg',
                        'images/products/rock_one_black_tea_4.jpg',
                        'images/products/rock_one_black_tea_1.jpg',
                        'images/products/rock_one_black_tea_2.jpg',
                        'images/products/rock_one_black_tea_3.jpg',
                        'images/products/rock_one_black_tea_5.jpg',
                        'images/products/rock_one_black_tea_6.jpg'
                    ],
                    flavorProfile: 'Wintergreen Aroma • Balanced Strength • Elegant Snappy Finish',
                    tastingNotes: ['Wintergreen & Mint', 'Oak & Cedar', 'Edged with Honey', 'Balanced & Elegant'],
                    tastingAroma: 'Wintergreen opening into mint, oak and cedar, edged with honey.',
                    tastingStrength: 'Balanced, with modest astringency and a light, snappy character.',
                    tastingFinish: 'Elegant and rewarding, tapering swiftly on the palate.',
                    sensoryRadar: { floral: 92, malty: 78, sweetness: 88, astringency: 32, body: 82, aroma: 94 }
                }),
                is_reserve: 0
            }
        ];

        defaultProducts.forEach(p => {
            insertProd.run(
                p.id, p.name, p.category, p.type, p.season, p.grade,
                p.elevation, p.price_usd, p.stock, p.image, p.description,
                p.flavor_notes, p.brewing_guide, p.is_reserve
            );
        });
    }

    // 2. Seed Collector Boxes 1 to 10
    const boxCount = db.prepare('SELECT COUNT(*) as count FROM boxes').get().count;
    if (boxCount === 0) {
        const insertBox = db.prepare(`
            INSERT INTO boxes (number, name, reserve_flush, price_usd, status, allocated_to, gold_seal_code)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `);

        for (let i = 1; i <= 10; i++) {
            const status = i <= 2 ? 'sold' : (i === 3 ? 'reserved' : 'available');
            const allocatedTo = i === 1 ? 'Lord Sterling Cellars (UK)' : (i === 2 ? 'Kamei Tea Guild (Kyoto)' : (i === 3 ? 'Geneva Private Vault' : null));
            const goldCode = `RW-2026-BOX-${String(i).padStart(2, '0')}`;
            insertBox.run(
                i,
                `Collector Chest No. ${String(i).padStart(2, '0')}`,
                'Equinox Wild Single-Estate Flush',
                850.0,
                status,
                allocatedTo,
                goldCode
            );
        }
    }

    // 3. Seed Tour Slots (3 Daily Sessions: 9:30 AM, 11:30 AM, 2:00 PM; max 10 guests, 1 group/day)
    const tourCount = db.prepare('SELECT COUNT(*) as count FROM tour_slots').get().count;
    if (tourCount === 0) {
        const insertTour = db.prepare(`
            INSERT INTO tour_slots (id, tour_date, time_slot, name, category, max_capacity, booked_seats, price_usd, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const defaultTourSlots = [
            { id: 'tour-01', tour_date: 'Daily', time_slot: '9:30 AM', name: 'Gongfu-Style Black Tea Brewing Experience', category: 'gongfu_experience', max_capacity: 10, booked_seats: 0, price_usd: 4.75 },
            { id: 'tour-02', tour_date: 'Daily', time_slot: '11:30 AM', name: 'Gongfu-Style Black Tea Brewing Experience', category: 'gongfu_experience', max_capacity: 10, booked_seats: 0, price_usd: 4.75 },
            { id: 'tour-03', tour_date: 'Daily', time_slot: '2:00 PM', name: 'Gongfu-Style Black Tea Brewing Experience', category: 'gongfu_experience', max_capacity: 10, booked_seats: 0, price_usd: 4.75 }
        ];

        defaultTourSlots.forEach(t => {
            insertTour.run(t.id, t.tour_date, t.time_slot, t.name, t.category, t.max_capacity, t.booked_seats, t.price_usd, 1);
        });
    } else {
        // Migrate legacy 4-slot defaults cleanly to the 3 official daily time slots
        try {
            const legacySlot = db.prepare("SELECT id FROM tour_slots WHERE id IN ('tour-02','tour-03','tour-04') AND time_slot IN ('11:00 AM','01:30 PM','03:30 PM') LIMIT 1").get();
            if (legacySlot) {
                db.prepare("DELETE FROM tour_slots WHERE id IN ('tour-01','tour-02','tour-03','tour-04')").run();
                const insertMigrated = db.prepare(`
                    INSERT OR REPLACE INTO tour_slots (id, tour_date, time_slot, name, category, max_capacity, booked_seats, price_usd, is_active)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                `);
                [
                    { id: 'tour-01', tour_date: 'Daily', time_slot: '9:30 AM', name: 'Gongfu-Style Black Tea Brewing Experience', category: 'gongfu_experience', max_capacity: 10, booked_seats: 0, price_usd: 4.75 },
                    { id: 'tour-02', tour_date: 'Daily', time_slot: '11:30 AM', name: 'Gongfu-Style Black Tea Brewing Experience', category: 'gongfu_experience', max_capacity: 10, booked_seats: 0, price_usd: 4.75 },
                    { id: 'tour-03', tour_date: 'Daily', time_slot: '2:00 PM', name: 'Gongfu-Style Black Tea Brewing Experience', category: 'gongfu_experience', max_capacity: 10, booked_seats: 0, price_usd: 4.75 }
                ].forEach(t => {
                    insertMigrated.run(t.id, t.tour_date, t.time_slot, t.name, t.category, t.max_capacity, t.booked_seats, t.price_usd, 1);
                });
            }
        } catch (_) {}
    }

    // 4. Seed Reviews (Only on brand-new fresh database creation)
    const revCount = db.prepare('SELECT COUNT(*) as count FROM reviews').get().count;
    if (prodCount === 0 && revCount === 0) {
        const insertRev = db.prepare(`
            INSERT INTO reviews (id, author, role, location, rating, title, content, date_str, is_verified)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const defaultReviews = [
            {
                id: 'rev-01',
                author: 'Lord Julian Sterling',
                role: 'Tea Sommelier & Private Collector',
                location: 'London, United Kingdom',
                rating: 5,
                title: 'The purest Ceylon expression I have tasted in 30 years',
                content: 'The Wild Silver Tips offer a delicate, unpruned honey floral note that simply does not exist in commercial estate blends. The unhurried altitude craft of Ettampitiya is palpable in every steep.',
                date_str: 'August 14, 2026'
            },
            {
                id: 'rev-02',
                author: 'Kenji Takahashi',
                role: 'High-Mountain Tea Specialist',
                location: 'Kyoto, Japan',
                rating: 5,
                title: 'Exceptional liquor clarity and zero bitterness',
                content: 'Visited the Wellawela sanctuary for a private cupping flight. The wood-kiln roasting method developed by Master Bandara produces an orthodox black tea that rivals ancient Fujian mountain reserves.',
                date_str: 'August 22, 2026'
            },
            {
                id: 'rev-03',
                author: 'Eleanor Vance',
                role: 'Luxury Travel & Gastronomy Editor',
                location: 'Geneva, Switzerland',
                rating: 5,
                title: 'A true highlands sanctuary experience',
                content: 'The sunrise terroir walk amidst the cloud mist followed by fresh silver tips in the timber tasting room was the highlight of our journey through Sri Lanka. Unrivaled hospitality.',
                date_str: 'August 28, 2026'
            }
        ];

        defaultReviews.forEach(r => {
            insertRev.run(r.id, r.author, r.role, r.location, r.rating, r.title, r.content, r.date_str, 1);
        });
    }

    // 5. Seed Announcements
    const annCount = db.prepare('SELECT COUNT(*) as count FROM announcements').get().count;
    if (annCount === 0) {
        const insertAnn = db.prepare(`
            INSERT INTO announcements (id, tag, date_str, heading, content, image, link, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const defaultAnnouncements = [
            {
                id: 'ann-01',
                tag: 'SINGLE-ESTATE HARVEST',
                date_str: 'September 2026',
                heading: '2026 Autumn Reserve Teak Chests Released',
                content: 'Our autumn harvest yields only 10 individually numbered collector teak chests, hand-crafted by local artisans and sealed with the family estate stamp.',
                image: 'images/tea_box.png',
                link: '#gifts'
            },
            {
                id: 'ann-02',
                tag: 'ESTATE TOURS & TASTINGS',
                date_str: 'September 2026',
                heading: 'Sunrise Garden Plucking & Tea Tasting Tours Now Open',
                content: 'Join our guided dawn tea-plucking experience followed by orthodox factory processing walkthroughs and fresh cupping sessions in Ettampitiya.',
                image: 'images/luxury_tea_estate.jpg',
                link: '#tours'
            },
            {
                id: 'ann-03',
                tag: 'ORGANIC CERTIFICATION',
                date_str: 'August 2026',
                heading: '100% Chemical-Free & Natural Wild Garden Certified',
                content: 'Rock One Wild Tea garden is certified pesticide and synthetic fertilizer free, grown naturally in our mountain forest ecosystem at 1,240m elevation.',
                image: 'images/estate_terroir.png',
                link: '#about'
            }
        ];

        defaultAnnouncements.forEach(a => {
            insertAnn.run(a.id, a.tag, a.date_str, a.heading, a.content, a.image, a.link, 1);
        });
    }

    // 7. Seed System Users if empty
    try {
        const userCount = db.prepare('SELECT COUNT(*) as count FROM customer_users').get().count;
        if (userCount === 0) {
            const { hashPassword } = require('../services/auth_utils');
            const insertUser = db.prepare(`
                INSERT INTO customer_users (id, full_name, email, phone, password_hash, role, status)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `);
            const defaultUsers = [
                {
                    id: 'USR-ADMIN-01',
                    full_name: 'Rock One Wild Tea Estate Admin',
                    email: 'rockonewild@gmail.com',
                    phone: '+94 77 320 9950',
                    password: 'AdminPassword2026!',
                    role: 'admin',
                    status: 'active'
                },
                {
                    id: 'USR-STAFF-02',
                    full_name: 'Tharindu Wickramasinghe',
                    email: 'sommelier@rockonewild.com',
                    phone: '+94 76 789 7817',
                    password: 'SommelierPass2026!',
                    role: 'sommelier',
                    status: 'active'
                },
                {
                    id: 'USR-STAFF-03',
                    full_name: 'Dilshan Senanayake',
                    email: 'concierge@rockonewild.com',
                    phone: '+94 77 123 4567',
                    password: 'ConciergePass2026!',
                    role: 'concierge',
                    status: 'active'
                }
            ];
            defaultUsers.forEach(u => {
                insertUser.run(u.id, u.full_name, u.email, u.phone, hashPassword(u.password), u.role, u.status);
            });
        }
    } catch (e) {
        console.warn('SQLite user seed notice:', e.message);
    }

    // 8. Seed Default Traceability Batch on first-ever DB initialization
    try {
        const seededFlag = db.prepare("SELECT value FROM tour_settings WHERE key = ?").get('traceability_seeded_v1');
        if (!seededFlag) {
            const batchCount = db.prepare('SELECT COUNT(*) as count FROM traceability_batches').get().count;
            if (batchCount === 0) {
                const { getDefaultTraceabilitySeed } = require('../routes/traceability_defaults');
                const seed = getDefaultTraceabilitySeed();
                db.prepare(`
                    INSERT OR IGNORE INTO traceability_batches (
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
                `).run(
                    seed.id, seed.batch_number, seed.product_id, seed.is_active_on_shop ? 1 : 0,
                    seed.estate_name, seed.region, seed.gps_coordinates, JSON.stringify(seed.garden_images), seed.forest_connection_story,
                    seed.cultivation_area, seed.tea_variety, seed.cultivation_method, seed.eco_friendly_practices, seed.cultivation_image,
                    seed.plucking_date, seed.plucking_method, seed.harvested_quantity, seed.plucking_image,
                    seed.harvest_temperature, seed.harvest_humidity, seed.harvest_rainfall, seed.harvest_environmental_observations, seed.harvest_env_image,
                    seed.manufacturing_date, seed.manufacturing_process_overview, seed.withering_details, seed.hand_rolling_details, seed.fermentation_details, seed.drying_details, seed.manufacturing_image,
                    seed.net_weight, seed.packing_date, seed.best_before_date, seed.product_info_image,
                    seed.tasting_aroma, seed.tasting_strength, seed.tasting_finish,
                    seed.producer_story, seed.family_photo_url, seed.estate_family_story,
                    seed.created_at, seed.updated_at
                );
            }
            db.prepare("INSERT OR REPLACE INTO tour_settings (key, value) VALUES (?, ?)").run('traceability_seeded_v1', new Date().toISOString());
        }
    } catch (e) {
        console.warn('SQLite traceability seed notice:', e.message);
    }
}

// Execute schema and seeding on load
initSchema();
seedInitialData();

module.exports = {
    db,
    initSchema,
    seedInitialData
};
