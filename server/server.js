const path = require('path');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const compression = require('compression');
require('dotenv').config();

// Initialize Turso Cloud database client
const { isTursoAvailable, initTursoSchema, pingTurso } = require('./db/turso');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable Gzip/Brotli Compression for all text, JSON, JS, CSS, and HTML responses
app.use(compression({
    threshold: 1024, // only compress responses above 1KB
    filter: (req, res) => {
        if (req.headers['x-no-compression']) {
            return false;
        }
        return compression.filter(req, res);
    }
}));

// Middleware
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));
app.use(morgan('dev'));

// Ensure Turso schema is initialized even on serverless cold starts (e.g. Vercel /api/index.js)
let tursoSchemaInitPromise = null;
function ensureTursoSchemaInitialized() {
    if (!isTursoAvailable()) return Promise.resolve(false);
    if (!tursoSchemaInitPromise) {
        tursoSchemaInitPromise = initTursoSchema().catch(err => {
            tursoSchemaInitPromise = null;
            console.warn('⚠️ [Turso] Deferred schema init warning:', err.message);
            return false;
        });
    }
    return tursoSchemaInitPromise;
}

const PUBLIC_CDN_API_PREFIXES = [
    '/media',
    '/products',
    '/hero-slides',
    '/gallery',
    '/announcements',
    '/themes',
    '/reviews',
    '/coupons',
    '/tours/gallery',
    '/tours/settings',
    '/traceability'
];

app.use(['/api', '/traceability'], async (req, res, next) => {
    const isPublicRead = req.method === 'GET' && (
        req.baseUrl === '/traceability' ||
        PUBLIC_CDN_API_PREFIXES.some(prefix => req.path === prefix || req.path.startsWith(prefix + '/'))
    );
    if (!isPublicRead || (req.query && (req.query.fresh === '1' || req.query._t || req.query.include_raw === '1'))) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
    }
    await ensureTursoSchemaInitialized();
    next();
});

// Static files when running locally (Vercel Edge CDN serves static assets natively without serverless overhead)
if (!process.env.VERCEL) {
    app.use(express.static(path.join(__dirname, '..'), {
        maxAge: 0,
        etag: true,
        lastModified: true,
        setHeaders: (res, filePath) => {
            if (filePath.endsWith('.html')) {
                res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
                res.setHeader('Pragma', 'no-cache');
                res.setHeader('Expires', '0');
                res.setHeader('Content-Type', 'text/html; charset=utf-8');
            } else if (filePath.match(/\.(jpg|jpeg|png|webp|svg|gif|ico|mp3|wav|ogg|mp4|webm)$/i)) {
                res.setHeader('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400');
            } else if (filePath.match(/\.(css|js)$/i)) {
                res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
                if (filePath.endsWith('.js')) {
                    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
                } else if (filePath.endsWith('.css')) {
                    res.setHeader('Content-Type', 'text/css; charset=utf-8');
                }
            }
        }
    }));
}

// API Healthcheck with Turso Cloud database status
app.get('/api/health', async (req, res) => {
    const tursoStatus = typeof pingTurso === 'function' ? await pingTurso() : { connected: false };

    res.json({
        status: 'online',
        service: 'Rock One Wild Tea Estate REST API',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        database: {
            provider: 'Turso Cloud (libSQL)',
            status: tursoStatus.connected ? 'connected' : (tursoStatus.error ? `offline (${tursoStatus.error})` : 'not-configured'),
            url: (process.env.TURSO_DATABASE_URL || '').trim(),
            tursoHealth: tursoStatus
        }
    });
});

// Mount Routes
app.use('/api/media', require('./routes/media'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/products', require('./routes/products'));
app.use('/api/boxes', require('./routes/boxes'));
app.use('/api/tours', require('./routes/tours'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/inquiries', require('./routes/inquiries'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/announcements', require('./routes/announcements'));
app.use('/api/newsletter', require('./routes/newsletter'));
app.use('/api/stats', require('./routes/stats'));
app.use('/api/paypal', require('./routes/paypal'));
app.use('/api/paycorp', require('./routes/paycorp'));
app.use('/api/coupons', require('./routes/coupons'));
app.use('/api/traceability', require('./routes/traceability').router);
app.use('/api/hero-slides', require('./routes/hero_slides'));
app.use('/api/gallery', require('./routes/gallery'));
app.use('/api/themes', require('./routes/themes'));

// Public Product Traceability Route (/traceability/:batch_number)
app.use('/traceability', require('./routes/traceability_page'));

// Public Legal & Compliance Pages (/terms-and-conditions, /privacy-policy)
app.use('/', require('./routes/legal_pages'));

// 404 Handler for undefined API routes
app.use('/api', (req, res) => {
    res.status(404).json({ success: false, error: 'Endpoint not found' });
});

// SPA Fallback: Serve index.html for all other non-API routes
app.use((req, res) => {
    res.sendFile(path.join(__dirname, '..', 'index.html'));
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({ success: false, error: err.message || 'Internal Server Error' });
});

// Start Server
if (require.main === module) {
    app.listen(PORT, async () => {
        console.log(`\n🌿 Rock One Wild Tea REST API Server running on port ${PORT}`);
        console.log(`   Local URL:       http://localhost:${PORT}`);
        console.log(`   API Health:      http://localhost:${PORT}/api/health?ping=1`);
        console.log(`   Database:        🌿 Turso Cloud (libSQL) — EXCLUSIVE (Always Connected)`);

        if (isTursoAvailable()) {
            console.log(`   Turso Status:    🌿 CONNECTED (${process.env.TURSO_DATABASE_URL})`);
            try {
                await initTursoSchema();
            } catch (e) {
                console.warn('   Turso Init Note:', e.message);
            }
        } else {
            console.log(`   Turso Status:    ❌ NOT CONFIGURED (Set TURSO_DATABASE_URL & TURSO_AUTH_TOKEN in .env)`);
        }
        console.log('');
    });
}

module.exports = app;
