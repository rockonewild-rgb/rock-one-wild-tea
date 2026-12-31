const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { db } = require('../db/database');
const { isTursoAvailable, queryTurso, executeTurso } = require('../db/turso');
const { setPublicCacheHeaders } = require('../services/mediaStore');

const DEFAULT_GOOGLE_PLACE_ID = 'ChIJu8y8EwBj5DoRv6N-RywIPUU';
const DEFAULT_GOOGLE_MAPS_URI = 'https://maps.google.com/?cid=4989152948467442623';
const GOOGLE_CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes auto-refresh cache

let googleTablesEnsured = false;
async function ensureGoogleTables() {
    if (googleTablesEnsured) return;
    const createCacheSql = `CREATE TABLE IF NOT EXISTS google_reviews_cache (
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
    )`;
    const createItemsSql = `CREATE TABLE IF NOT EXISTS google_reviews (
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
    )`;
    try {
        if (isTursoAvailable()) {
            await executeTurso(createCacheSql);
            await executeTurso(createItemsSql);
        }
    } catch (e) {
        console.warn('⚠️ [Turso] ensureGoogleTables warning:', e.message);
    }
    try {
        db.exec(createCacheSql + '; ' + createItemsSql + ';');
    } catch (e) {}
    googleTablesEnsured = true;
}

function getGoogleConfig() {
    const apiKey = (process.env.GOOGLE_PLACES_API_KEY || '').trim();
    const placeId = (process.env.GOOGLE_PLACE_ID || DEFAULT_GOOGLE_PLACE_ID).trim() || DEFAULT_GOOGLE_PLACE_ID;
    const writeReviewFallback = (process.env.GOOGLE_REVIEW_LINK || `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`).trim();
    const mapsFallback = (process.env.GOOGLE_MAPS_PLACE_URL || DEFAULT_GOOGLE_MAPS_URI).trim();
    return { apiKey, placeId, writeReviewFallback, mapsFallback };
}

function makeGoogleReviewId(placeId, rev) {
    const author = rev.authorAttribution?.displayName || 'Google Reviewer';
    const publish = rev.publishTime || rev.name || '';
    const seed = `${placeId}|${rev.name || ''}|${author}|${publish}`;
    return 'GOOG-' + crypto.createHash('sha1').update(seed).digest('hex').slice(0, 14).toUpperCase();
}

function computeStarDistribution(reviews = [], overallRating = 0, userRatingCount = 0) {
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    if (Array.isArray(reviews) && reviews.length > 0) {
        reviews.forEach(r => {
            const star = Math.min(5, Math.max(1, Math.round(Number(r.rating || 5))));
            distribution[star] = (distribution[star] || 0) + 1;
        });
    } else if (Number(userRatingCount || 0) > 0 && Number(overallRating || 0) > 0) {
        const approxStar = Math.min(5, Math.max(1, Math.round(Number(overallRating))));
        distribution[approxStar] = Number(userRatingCount);
    }
    return distribution;
}

function formatGoogleReviewRow(row) {
    const publishIso = row.publish_time || row.publishTime || '';
    let formattedDate = row.relative_time || row.relativeTime || '';
    if (publishIso) {
        try {
            formattedDate = new Date(publishIso).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        } catch (_) {}
    }
    return {
        id: row.id,
        placeId: row.place_id || row.placeId || DEFAULT_GOOGLE_PLACE_ID,
        source: 'google',
        author: row.author_name || row.authorName || 'Google Reviewer',
        authorName: row.author_name || row.authorName || 'Google Reviewer',
        authorPhotoUrl: row.author_photo_url || row.authorPhotoUrl || '',
        authorUri: row.author_uri || row.authorUri || '',
        rating: Math.min(5, Math.max(1, Number(row.rating) || 5)),
        text: row.text || '',
        originalText: row.original_text || row.originalText || row.text || '',
        languageCode: row.language_code || row.languageCode || 'en',
        relativeTime: row.relative_time || row.relativeTime || '',
        publishTime: publishIso,
        date: formattedDate || 'Verified Google Review',
        googleReviewName: row.google_review_name || row.googleReviewName || ''
    };
}

async function readCachedGoogleState(placeId) {
    await ensureGoogleTables();
    let meta = null;
    let items = [];
    let storageSource = 'none';

    if (isTursoAvailable()) {
        try {
            const [metaRows, revRows] = await Promise.all([
                queryTurso('SELECT * FROM google_reviews_cache WHERE id = ? LIMIT 1', [placeId]),
                queryTurso('SELECT * FROM google_reviews WHERE place_id = ? ORDER BY publish_time DESC, updated_at DESC', [placeId])
            ]);
            if (Array.isArray(metaRows) && metaRows.length > 0) {
                meta = metaRows[0];
                storageSource = 'turso-cache';
            }
            if (Array.isArray(revRows)) {
                items = revRows.map(formatGoogleReviewRow);
                if (!storageSource || storageSource === 'none') storageSource = 'turso-cache';
            }
        } catch (e) {
            console.warn('⚠️ [Turso] readCachedGoogleState error:', e.message);
        }
    }

    if (!meta) {
        try {
            const localMeta = db.prepare('SELECT * FROM google_reviews_cache WHERE id = ? LIMIT 1').get(placeId);
            if (localMeta) {
                meta = localMeta;
                storageSource = 'sqlite-cache';
            }
            if (items.length === 0) {
                const localRevs = db.prepare('SELECT * FROM google_reviews WHERE place_id = ? ORDER BY publish_time DESC, updated_at DESC').all(placeId);
                if (Array.isArray(localRevs)) {
                    items = localRevs.map(formatGoogleReviewRow);
                }
            }
        } catch (e) {}
    }

    return { meta, items, storageSource };
}

async function persistGoogleSyncResult(data) {
    await ensureGoogleTables();
    const {
        placeId,
        placeName,
        formattedAddress,
        rating,
        userRatingCount,
        googleMapsUri,
        writeReviewUri,
        reviewsUri,
        reviews,
        lastSyncedAt
    } = data;

    const reviewsJson = JSON.stringify(reviews || []);

    if (isTursoAvailable()) {
        try {
            await executeTurso(`
                INSERT OR REPLACE INTO google_reviews_cache
                (id, place_id, place_name, formatted_address, overall_rating, user_rating_count, google_maps_uri, write_review_uri, reviews_uri, reviews_json, last_synced_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                placeId,
                placeId,
                placeName,
                formattedAddress,
                Number(rating || 0),
                Number(userRatingCount || 0),
                googleMapsUri,
                writeReviewUri,
                reviewsUri,
                reviewsJson,
                lastSyncedAt
            ]);

            for (const rev of (reviews || [])) {
                await executeTurso(`
                    INSERT OR REPLACE INTO google_reviews
                    (id, place_id, author_name, author_photo_url, author_uri, rating, text, original_text, language_code, relative_time, publish_time, google_review_name, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `, [
                    rev.id,
                    placeId,
                    rev.authorName,
                    rev.authorPhotoUrl,
                    rev.authorUri,
                    rev.rating,
                    rev.text,
                    rev.originalText,
                    rev.languageCode,
                    rev.relativeTime,
                    rev.publishTime,
                    rev.googleReviewName,
                    lastSyncedAt
                ]);
            }
        } catch (e) {
            console.warn('⚠️ [Turso] persistGoogleSyncResult error:', e.message);
        }
    }

    try {
        db.prepare(`
            INSERT OR REPLACE INTO google_reviews_cache
            (id, place_id, place_name, formatted_address, overall_rating, user_rating_count, google_maps_uri, write_review_uri, reviews_uri, reviews_json, last_synced_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            placeId,
            placeId,
            placeName,
            formattedAddress,
            Number(rating || 0),
            Number(userRatingCount || 0),
            googleMapsUri,
            writeReviewUri,
            reviewsUri,
            reviewsJson,
            lastSyncedAt
        );

        const upsertRev = db.prepare(`
            INSERT OR REPLACE INTO google_reviews
            (id, place_id, author_name, author_photo_url, author_uri, rating, text, original_text, language_code, relative_time, publish_time, google_review_name, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        for (const rev of (reviews || [])) {
            upsertRev.run(
                rev.id,
                placeId,
                rev.authorName,
                rev.authorPhotoUrl,
                rev.authorUri,
                rev.rating,
                rev.text,
                rev.originalText,
                rev.languageCode,
                rev.relativeTime,
                rev.publishTime,
                rev.googleReviewName,
                lastSyncedAt
            );
        }
    } catch (e) {
        console.warn('⚠️ [SQLite] persistGoogleSyncResult error:', e.message);
    }
}

async function fetchAndSyncGooglePlaces(forceRefresh = false) {
    const cfg = getGoogleConfig();
    const cached = await readCachedGoogleState(cfg.placeId);

    const lastSyncMs = cached.meta && cached.meta.last_synced_at
        ? Date.parse(cached.meta.last_synced_at)
        : 0;
    const cacheIsFresh = lastSyncMs > 0 && (Date.now() - lastSyncMs) < GOOGLE_CACHE_TTL_MS;

    if (!forceRefresh && cached.meta && cacheIsFresh) {
        return {
            success: true,
            configured: Boolean(cfg.apiKey),
            placeId: cfg.placeId,
            placeName: cached.meta.place_name || 'Rock One Wild Tea (Pvt) Ltd',
            formattedAddress: cached.meta.formatted_address || 'Wellawela, Gannilawaththa, Ettampitiya, Sri Lanka',
            rating: Number(cached.meta.overall_rating || 0),
            userRatingCount: Number(cached.meta.user_rating_count || 0),
            googleMapsUri: cached.meta.google_maps_uri || cfg.mapsFallback,
            writeReviewUri: cached.meta.write_review_uri || cfg.writeReviewFallback,
            reviewsUri: cached.meta.reviews_uri || cfg.mapsFallback,
            lastSyncedAt: cached.meta.last_synced_at,
            source: cached.storageSource || 'cache',
            distribution: computeStarDistribution(cached.items, cached.meta.overall_rating, cached.meta.user_rating_count),
            reviews: cached.items
        };
    }

    if (!cfg.apiKey) {
        return {
            success: true,
            configured: false,
            placeId: cfg.placeId,
            placeName: cached.meta?.place_name || 'Rock One Wild Tea (Pvt) Ltd',
            formattedAddress: cached.meta?.formatted_address || 'Wellawela, Gannilawaththa, Ettampitiya, Sri Lanka',
            rating: Number(cached.meta?.overall_rating || 0),
            userRatingCount: Number(cached.meta?.user_rating_count || 0),
            googleMapsUri: cached.meta?.google_maps_uri || cfg.mapsFallback,
            writeReviewUri: cached.meta?.write_review_uri || cfg.writeReviewFallback,
            reviewsUri: cached.meta?.reviews_uri || cfg.mapsFallback,
            lastSyncedAt: cached.meta?.last_synced_at || null,
            source: cached.storageSource || 'not-configured',
            warning: 'GOOGLE_PLACES_API_KEY is not configured in server environment variables.',
            distribution: computeStarDistribution(cached.items, cached.meta?.overall_rating, cached.meta?.user_rating_count),
            reviews: cached.items
        };
    }

    const endpoint = `https://places.googleapis.com/v1/places/${encodeURIComponent(cfg.placeId)}`;
    const fieldMask = 'id,displayName,formattedAddress,rating,userRatingCount,googleMapsUri,googleMapsLinks,reviews';
    const apiRes = await fetch(endpoint, {
        method: 'GET',
        headers: {
            'X-Goog-Api-Key': cfg.apiKey,
            'X-Goog-FieldMask': fieldMask
        }
    });

    if (!apiRes.ok) {
        const errText = await apiRes.text();
        console.warn('⚠️ [Google Places API] Fetch failed:', apiRes.status, errText);
        if (cached.meta || cached.items.length > 0) {
            return {
                success: true,
                configured: true,
                placeId: cfg.placeId,
                placeName: cached.meta?.place_name || 'Rock One Wild Tea (Pvt) Ltd',
                formattedAddress: cached.meta?.formatted_address || 'Wellawela, Gannilawaththa, Ettampitiya, Sri Lanka',
                rating: Number(cached.meta?.overall_rating || 0),
                userRatingCount: Number(cached.meta?.user_rating_count || 0),
                googleMapsUri: cached.meta?.google_maps_uri || cfg.mapsFallback,
                writeReviewUri: cached.meta?.write_review_uri || cfg.writeReviewFallback,
                reviewsUri: cached.meta?.reviews_uri || cfg.mapsFallback,
                lastSyncedAt: cached.meta?.last_synced_at || null,
                source: cached.storageSource || 'stale-cache',
                warning: `Google Places API returned HTTP ${apiRes.status}`,
                distribution: computeStarDistribution(cached.items, cached.meta?.overall_rating, cached.meta?.user_rating_count),
                reviews: cached.items
            };
        }
        throw new Error(`Google Places API error (${apiRes.status}): ${errText.slice(0, 220)}`);
    }

    const place = await apiRes.json();
    const nowIso = new Date().toISOString();
    const normalizedReviews = Array.isArray(place.reviews)
        ? place.reviews.map(rev => {
            const formatted = formatGoogleReviewRow({
                id: makeGoogleReviewId(cfg.placeId, rev),
                place_id: cfg.placeId,
                author_name: rev.authorAttribution?.displayName || 'Google Reviewer',
                author_photo_url: rev.authorAttribution?.photoUri || '',
                author_uri: rev.authorAttribution?.uri || '',
                rating: Number(rev.rating) || 5,
                text: rev.text?.text || rev.originalText?.text || '',
                original_text: rev.originalText?.text || rev.text?.text || '',
                language_code: rev.text?.languageCode || rev.originalText?.languageCode || 'en',
                relative_time: rev.relativePublishTimeDescription || '',
                publish_time: rev.publishTime || '',
                google_review_name: rev.name || ''
            });
            return formatted;
        })
        : [];

    const payloadToPersist = {
        placeId: cfg.placeId,
        placeName: place.displayName?.text || 'Rock One Wild Tea (Pvt) Ltd',
        formattedAddress: place.formattedAddress || 'Wellawela, Gannilawaththa, Ettampitiya, Sri Lanka',
        rating: Number(place.rating || 0),
        userRatingCount: Number(place.userRatingCount || normalizedReviews.length || 0),
        googleMapsUri: place.googleMapsUri || cfg.mapsFallback,
        writeReviewUri: place.googleMapsLinks?.writeAReviewUri || cfg.writeReviewFallback,
        reviewsUri: place.googleMapsLinks?.reviewsUri || place.googleMapsUri || cfg.mapsFallback,
        reviews: normalizedReviews,
        lastSyncedAt: nowIso
    };

    await persistGoogleSyncResult(payloadToPersist);

    // Re-read merged persistent archive from DB so previously synced reviews beyond Google's 5-review window stay included
    const mergedState = await readCachedGoogleState(cfg.placeId);
    const finalReviews = mergedState.items && mergedState.items.length > 0 ? mergedState.items : normalizedReviews;

    return {
        success: true,
        configured: true,
        placeId: payloadToPersist.placeId,
        placeName: payloadToPersist.placeName,
        formattedAddress: payloadToPersist.formattedAddress,
        rating: payloadToPersist.rating,
        userRatingCount: payloadToPersist.userRatingCount,
        googleMapsUri: payloadToPersist.googleMapsUri,
        writeReviewUri: payloadToPersist.writeReviewUri,
        reviewsUri: payloadToPersist.reviewsUri,
        lastSyncedAt: nowIso,
        fetchedCount: normalizedReviews.length,
        source: 'google-places-v1',
        distribution: computeStarDistribution(finalReviews, payloadToPersist.rating, payloadToPersist.userRatingCount),
        reviews: finalReviews
    };
}

/**
 * GET /api/reviews/google
 * Returns Google Business Profile rating & synced reviews (auto-refreshes cache every 10 minutes or on ?refresh=1).
 */
router.get('/google', async (req, res) => {
    setPublicCacheHeaders(req, res, 120, 600);
    try {
        const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
        const data = await fetchAndSyncGooglePlaces(forceRefresh);
        res.json(data);
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * POST /api/reviews/google/sync
 * Admin / manual trigger to pull the latest reviews immediately from Google Places API (New).
 */
router.post('/google/sync', async (req, res) => {
    try {
        const data = await fetchAndSyncGooglePlaces(true);
        res.json(data);
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * GET /api/reviews
 * Fetch all customer reviews and computed ratings summary.
 * Authoritative primary database is Turso Cloud.
 */
router.get('/', async (req, res) => {
    setPublicCacheHeaders(req, res, 120, 600);
    try {
        let reviews = [];
        let fetched = false;

        // 1. Turso Cloud (Primary)
        if (isTursoAvailable()) {
            try {
                const tursoRows = await queryTurso('SELECT * FROM reviews ORDER BY created_at DESC');
                if (Array.isArray(tursoRows)) {
                    reviews = tursoRows;
                    fetched = true;
                }
            } catch (e) {
                console.warn('⚠️ [Turso Cloud] reviews query error:', e.message);
            }
        }

        // 2. Local SQLite (Offline Fallback - only if Turso was unreachable)
        if (!fetched) {
            try {
                reviews = db.prepare('SELECT * FROM reviews ORDER BY created_at DESC').all();
            } catch (e) {
                console.warn('⚠️ [SQLite] reviews query error:', e.message);
            }
        }

        const total = reviews.length;
        const avg = total > 0 ? (reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / total) : 0;
        const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        reviews.forEach(r => {
            const star = Math.min(5, Math.max(1, Math.round(Number(r.rating || 5))));
            if (distribution[star] !== undefined) {
                distribution[star]++;
            }
        });

        res.json({
            success: true,
            count: total,
            stats: {
                average: total > 0 ? Number(avg.toFixed(1)) : 0,
                total,
                distribution
            },
            data: reviews,
            source: fetched ? 'turso' : 'sqlite'
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * POST /api/reviews
 * Submit a customer review and synchronize across all databases.
 */
router.post('/', async (req, res) => {
    try {
        const {
            author, role = 'Estate Visitor', location = 'Sri Lanka',
            rating = 5, title = '', content
        } = req.body;

        if (!author || !content) {
            return res.status(400).json({
                success: false,
                error: 'Author name and review content are required.'
            });
        }

        const id = 'REV-' + Date.now().toString(36).toUpperCase();
        const dateStr = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
        const cleanRating = Math.min(5, Math.max(1, Number(rating) || 5));
        const record = {
            id,
            author,
            role,
            location,
            rating: cleanRating,
            title: title || '',
            content,
            date_str: dateStr,
            is_verified: 1
        };

        // 1. Turso Cloud (Primary)
        if (isTursoAvailable()) {
            const tursoRes = await executeTurso(`
                INSERT OR REPLACE INTO reviews (id, author, role, location, rating, title, content, date_str, is_verified)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
            `, [id, author, role, location, cleanRating, title || '', content, dateStr]);
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not save review to Turso cloud database.' });
            }
        }

        // 2. Local SQLite (Offline Cache)
        try {
            const insert = db.prepare(`
                INSERT OR REPLACE INTO reviews (id, author, role, location, rating, title, content, date_str, is_verified)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
            `);
            insert.run(id, author, role, location, cleanRating, title || '', content, dateStr);
        } catch (le) {
            console.warn('⚠️ [SQLite] insert review error:', le.message);
        }

        res.status(201).json({ success: true, message: 'Review submitted successfully', data: record });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * DELETE /api/reviews/:id
 * Permanently delete a review by ID across all databases.
 */
router.delete('/:id', async (req, res) => {
    try {
        const reviewId = req.params.id;

        // 1. Turso Cloud (Primary)
        if (isTursoAvailable()) {
            const tursoRes = await executeTurso('DELETE FROM reviews WHERE id = ?', [reviewId]);
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not delete review from Turso cloud database.' });
            }
        }

        // 2. Local SQLite
        try {
            db.prepare('DELETE FROM reviews WHERE id = ?').run(reviewId);
        } catch (le) {
            console.warn('⚠️ [SQLite] delete review error:', le.message);
        }

        res.json({ success: true, message: 'Review deleted successfully', id: reviewId });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

/**
 * DELETE /api/reviews
 * Clear all reviews across all databases (Admin utility).
 */
router.delete('/', async (req, res) => {
    try {
        if (isTursoAvailable()) {
            const tursoRes = await executeTurso('DELETE FROM reviews');
            if (!tursoRes) {
                return res.status(503).json({ success: false, error: 'Could not clear reviews in Turso cloud database.' });
            }
        }
        try {
            db.prepare('DELETE FROM reviews').run();
        } catch (le) {}

        res.json({ success: true, message: 'All reviews cleared successfully' });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
