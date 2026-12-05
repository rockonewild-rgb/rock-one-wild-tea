const express = require('express');
const router = express.Router();
const { findBatchByNumber, listAllBatches, sanitizeBatchSlug } = require('./traceability');

function escHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function normalizeAssetUrl(raw, fallback = '/images/1 (1).jpeg') {
    const val = String(raw || '').trim();
    if (!val) return fallback;
    if (/^(data:|https?:\/\/|\/)/i.test(val)) return val;
    return '/' + val.replace(/^\.?\//, '');
}

function formatReadableDate(raw) {
    const s = String(raw || '').trim();
    if (!s) return 'Seasonal Batch Record';
    const d = new Date(s);
    if (!isNaN(d.getTime())) {
        return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    }
    return s;
}

function buildMapsHref(gps) {
    const raw = String(gps || '').trim();
    if (!raw || raw === '6.931839, 80.958369' || raw === '6.9824, 80.9632') {
        return 'https://maps.app.goo.gl/bPVKkBG4C4BTdd4Q7';
    }
    if (/^https?:\/\//i.test(raw)) return raw;
    const cleaned = raw.replace(/[°NSEW]/gi, '').replace(/\s+/g, ' ').trim();
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleaned || '6.931839, 80.958369')}`;
}

function buildGreenMapEmbedSrc(gps) {
    const raw = String(gps || '').trim();
    const cleaned = (!raw || raw === '6.9824, 80.9632' || /^https?:\/\//i.test(raw))
        ? '6.931839,80.958369'
        : raw.replace(/[°NSEW]/gi, '').replace(/\s+/g, '');
    return `https://maps.google.com/maps?q=${encodeURIComponent(cleaned || '6.931839,80.958369')}&t=h&z=17&ie=UTF8&iwloc=&output=embed`;
}

function renderSharedPageShell({ title, description, bodyHtml, extraScript = '' }) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escHtml(title)}</title>
    <meta name="description" content="${escHtml(description)}">
    <link rel="icon" type="image/png" sizes="32x32" href="/images/favicon-32x32.png">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap">
    <style>
        :root {
            --bg-deep: #040e08;
            --bg-card: #091c11;
            --bg-card-soft: rgba(12, 34, 21, 0.88);
            --gold: #d4af37;
            --gold-light: #f3d98b;
            --gold-border: rgba(212, 175, 55, 0.28);
            --text-main: #f8f5ec;
            --text-soft: #cfd8d1;
            --text-muted: #93a79a;
            --emerald: #34d399;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        html { scroll-behavior: smooth; }
        body {
            background: radial-gradient(circle at top center, #0e2b1a 0%, #040e08 55%, #020805 100%);
            color: var(--text-main);
            font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.65;
            min-height: 100vh;
            -webkit-font-smoothing: antialiased;
        }
        a { color: inherit; }
        .trace-topbar {
            position: sticky;
            top: 0;
            z-index: 40;
            background: rgba(4, 14, 8, 0.9);
            backdrop-filter: blur(14px);
            -webkit-backdrop-filter: blur(14px);
            border-bottom: 1px solid var(--gold-border);
            padding: 0.75rem 1rem;
        }
        .trace-topbar-inner {
            max-width: 920px;
            margin: 0 auto;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 0.75rem;
        }
        .trace-brand {
            display: flex;
            align-items: center;
            gap: 0.65rem;
            text-decoration: none;
            min-width: 0;
        }
        .trace-brand img {
            width: 34px;
            height: 34px;
            object-fit: contain;
            flex-shrink: 0;
        }
        .trace-brand-label {
            font-family: 'Cormorant Garamond', serif;
            font-size: 0.92rem;
            font-weight: 700;
            letter-spacing: 1px;
            color: var(--gold-light);
            line-height: 1.15;
            text-transform: uppercase;
        }
        .trace-brand-sub {
            display: block;
            font-family: 'Plus Jakarta Sans', sans-serif;
            font-size: 0.62rem;
            letter-spacing: 1.6px;
            color: var(--text-muted);
            font-weight: 600;
        }
        .trace-nav-actions {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            flex-shrink: 0;
        }
        .trace-pill-btn {
            display: inline-flex;
            align-items: center;
            gap: 0.35rem;
            padding: 0.44rem 0.85rem;
            border-radius: 999px;
            font-size: 0.74rem;
            font-weight: 700;
            text-decoration: none;
            border: 1px solid var(--gold-border);
            background: rgba(212, 175, 55, 0.12);
            color: var(--gold-light);
            cursor: pointer;
            transition: transform 0.2s ease, background 0.2s ease;
        }
        .trace-pill-btn:hover { background: rgba(212, 175, 55, 0.22); transform: translateY(-1px); }
        .trace-pill-btn.primary {
            background: linear-gradient(135deg, #e2c15a, #b8860b);
            color: #041009;
            border-color: transparent;
        }
        .trace-wrap {
            max-width: 860px;
            margin: 0 auto;
            padding: 1.4rem 1rem 4rem 1rem;
        }
        .trace-hero {
            background: linear-gradient(160deg, rgba(16, 44, 27, 0.95) 0%, rgba(6, 20, 12, 0.98) 100%);
            border: 1px solid rgba(212, 175, 55, 0.38);
            border-radius: 22px;
            padding: 1.85rem 1.4rem;
            text-align: center;
            position: relative;
            overflow: hidden;
            box-shadow: 0 22px 55px rgba(0, 0, 0, 0.45);
            margin-bottom: 1.5rem;
        }
        .trace-hero::before {
            content: '';
            position: absolute;
            inset: 0;
            background: radial-gradient(circle at 50% 0%, rgba(212, 175, 55, 0.14), transparent 62%);
            pointer-events: none;
        }
        .trace-verified-chip {
            display: inline-flex;
            align-items: center;
            gap: 0.45rem;
            padding: 0.34rem 0.9rem;
            border-radius: 999px;
            background: rgba(16, 185, 129, 0.14);
            border: 1px solid rgba(52, 211, 153, 0.42);
            color: #a7f3d0;
            font-size: 0.7rem;
            font-weight: 800;
            letter-spacing: 1.3px;
            text-transform: uppercase;
            margin-bottom: 0.9rem;
        }
        .trace-verified-dot {
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: #34d399;
            box-shadow: 0 0 10px #34d399;
        }
        .trace-kicker {
            font-size: 0.72rem;
            font-weight: 700;
            letter-spacing: 2.2px;
            text-transform: uppercase;
            color: var(--gold);
            margin-bottom: 0.45rem;
        }
        .trace-title {
            font-family: 'Cormorant Garamond', serif;
            font-size: clamp(1.75rem, 5vw, 2.75rem);
            font-weight: 700;
            color: #ffffff;
            line-height: 1.15;
            margin-bottom: 0.75rem;
        }
        .trace-batch-row {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.6rem;
            flex-wrap: wrap;
            margin-bottom: 1rem;
        }
        .trace-batch-badge {
            display: inline-flex;
            align-items: center;
            gap: 0.4rem;
            background: linear-gradient(135deg, rgba(212, 175, 55, 0.22), rgba(184, 134, 11, 0.12));
            border: 1px solid rgba(212, 175, 55, 0.55);
            color: var(--gold-light);
            font-size: 0.85rem;
            font-weight: 800;
            padding: 0.42rem 1rem;
            border-radius: 999px;
            letter-spacing: 0.8px;
        }
        .trace-meta-pill {
            display: inline-flex;
            align-items: center;
            gap: 0.35rem;
            background: rgba(255, 255, 255, 0.06);
            border: 1px solid rgba(255, 255, 255, 0.14);
            color: var(--text-soft);
            font-size: 0.78rem;
            font-weight: 600;
            padding: 0.4rem 0.85rem;
            border-radius: 999px;
        }
        .trace-jump-bar {
            display: flex;
            gap: 0.45rem;
            overflow-x: auto;
            padding: 0.25rem 0.1rem 0.8rem 0.1rem;
            margin-bottom: 1rem;
            scrollbar-width: none;
        }
        .trace-jump-bar::-webkit-scrollbar { display: none; }
        .trace-jump-chip {
            flex-shrink: 0;
            font-size: 0.72rem;
            font-weight: 700;
            color: var(--text-soft);
            background: rgba(255, 255, 255, 0.05);
            border: 1px solid rgba(212, 175, 55, 0.22);
            padding: 0.42rem 0.85rem;
            border-radius: 999px;
            text-decoration: none;
        }
        .trace-jump-chip:hover {
            border-color: var(--gold);
            color: var(--gold-light);
        }
        .trace-timeline {
            display: flex;
            flex-direction: column;
            gap: 1.25rem;
        }
        .trace-card {
            background: var(--bg-card-soft);
            border: 1px solid var(--gold-border);
            border-radius: 18px;
            padding: 1.45rem 1.3rem;
            box-shadow: 0 14px 35px rgba(0, 0, 0, 0.32);
        }
        .trace-card-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 0.75rem;
            padding-bottom: 0.9rem;
            margin-bottom: 1rem;
            border-bottom: 1px solid rgba(212, 175, 55, 0.16);
        }
        .trace-card-head-left {
            display: flex;
            align-items: center;
            gap: 0.7rem;
        }
        .trace-sec-icon {
            width: 38px;
            height: 38px;
            border-radius: 11px;
            background: rgba(212, 175, 55, 0.14);
            border: 1px solid rgba(212, 175, 55, 0.35);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.15rem;
            flex-shrink: 0;
        }
        .trace-sec-step {
            display: block;
            font-size: 0.65rem;
            font-weight: 800;
            letter-spacing: 1.6px;
            text-transform: uppercase;
            color: var(--gold);
        }
        .trace-sec-title {
            font-family: 'Cormorant Garamond', serif;
            font-size: 1.45rem;
            font-weight: 700;
            color: #ffffff;
            line-height: 1.15;
        }
        .trace-kv-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
            gap: 0.75rem;
            margin-bottom: 1rem;
        }
        .trace-kv-box {
            background: rgba(4, 14, 8, 0.68);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 12px;
            padding: 0.8rem 0.95rem;
        }
        .trace-kv-label {
            font-size: 0.66rem;
            text-transform: uppercase;
            letter-spacing: 1.1px;
            color: var(--text-muted);
            font-weight: 700;
            margin-bottom: 0.2rem;
        }
        .trace-kv-val {
            font-size: 0.92rem;
            font-weight: 700;
            color: #ffffff;
            word-break: break-word;
        }
        .trace-story-box {
            background: rgba(255, 255, 255, 0.03);
            border: 1px solid rgba(212, 175, 55, 0.18);
            border-left: 3px solid var(--gold);
            border-radius: 12px;
            padding: 1rem 1.1rem;
            color: var(--text-soft);
            font-size: 0.92rem;
            line-height: 1.7;
        }
        .trace-story-box strong {
            display: block;
            font-size: 0.74rem;
            text-transform: uppercase;
            letter-spacing: 1.1px;
            color: var(--gold-light);
            margin-bottom: 0.35rem;
        }
        .trace-gps-strip {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 0.75rem;
            flex-wrap: wrap;
            background: rgba(16, 185, 129, 0.08);
            border: 1px solid rgba(52, 211, 153, 0.28);
            border-radius: 12px;
            padding: 0.85rem 1rem;
            margin-bottom: 1rem;
        }
        .trace-gallery-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
            gap: 0.7rem;
            margin-bottom: 1rem;
        }
        .trace-gallery-item {
            aspect-ratio: 4 / 3;
            border-radius: 12px;
            overflow: hidden;
            border: 1px solid rgba(212, 175, 55, 0.25);
            background: #030b06;
            cursor: zoom-in;
            position: relative;
        }
        .trace-gallery-item img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
            transition: transform 0.35s ease;
        }
        .trace-gallery-item:hover img { transform: scale(1.04); }
        .trace-mfg-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
            gap: 0.8rem;
            margin-top: 1rem;
        }
        .trace-mfg-step {
            background: rgba(4, 14, 8, 0.72);
            border: 1px solid rgba(212, 175, 55, 0.22);
            border-radius: 14px;
            padding: 1rem;
        }
        .trace-mfg-num {
            display: inline-block;
            font-size: 0.65rem;
            font-weight: 800;
            letter-spacing: 1.2px;
            text-transform: uppercase;
            color: #041009;
            background: linear-gradient(135deg, #e2c15a, #b8860b);
            padding: 0.18rem 0.55rem;
            border-radius: 6px;
            margin-bottom: 0.45rem;
        }
        .trace-mfg-step h4 {
            font-family: 'Cormorant Garamond', serif;
            font-size: 1.22rem;
            color: #ffffff;
            margin-bottom: 0.3rem;
        }
        .trace-mfg-step p {
            font-size: 0.84rem;
            color: var(--text-soft);
            line-height: 1.55;
        }
        .trace-family-layout {
            display: grid;
            grid-template-columns: 280px 1fr;
            gap: 1.35rem;
            align-items: start;
        }
        .trace-family-photo {
            border-radius: 16px;
            overflow: hidden;
            border: 1.5px solid rgba(212, 175, 55, 0.45);
            background: #030b06;
            aspect-ratio: 4 / 3;
            box-shadow: 0 12px 30px rgba(0, 0, 0, 0.4);
        }
        .trace-family-photo img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
        }
        .trace-footer {
            margin-top: 2.2rem;
            text-align: center;
            padding: 1.65rem 1.25rem;
            border: 1px solid var(--gold-border);
            border-radius: 18px;
            background: rgba(9, 28, 17, 0.72);
        }
        .trace-lightbox {
            position: fixed;
            inset: 0;
            z-index: 9999;
            background: rgba(2, 8, 4, 0.94);
            backdrop-filter: blur(12px);
            display: none;
            align-items: center;
            justify-content: center;
            padding: 1.25rem;
        }
        .trace-lightbox.open { display: flex; }
        .trace-lightbox img {
            max-width: 96vw;
            max-height: 88vh;
            border-radius: 12px;
            border: 1px solid var(--gold-border);
            object-fit: contain;
        }
        .trace-lightbox-close {
            position: fixed;
            top: 16px;
            right: 16px;
            width: 42px;
            height: 42px;
            border-radius: 50%;
            border: 1px solid var(--gold);
            background: rgba(4, 14, 8, 0.85);
            color: var(--gold-light);
            font-size: 1.5rem;
            cursor: pointer;
        }
        @media (max-width: 720px) {
            .trace-family-layout { grid-template-columns: 1fr; }
            .trace-brand-label { font-size: 0.78rem; }
            .trace-brand-sub { font-size: 0.56rem; }
        }
    </style>
</head>
<body>
    ${bodyHtml}
    ${extraScript}
</body>
</html>`;
}

function renderTraceabilityJourneyPage(batch) {
    const gardenImgs = Array.isArray(batch.garden_images) && batch.garden_images.length > 0
        ? batch.garden_images.map(src => normalizeAssetUrl(src))
        : ['/images/1 (1).jpeg', '/images/1 (5).jpeg'];
    const familyImg = normalizeAssetUrl(batch.family_photo_url, '/images/hero_slide_1.jpg');
    const mapsHref = buildMapsHref(batch.gps_coordinates);
    const greenMapEmbedSrc = buildGreenMapEmbedSrc(batch.gps_coordinates);

    const bodyHtml = `
        <header class="trace-topbar">
            <div class="trace-topbar-inner">
                <a href="/" class="trace-brand">
                    <img src="/images/logo-gold.png" alt="Rock One Wild Tea Logo">
                    <div>
                        <div class="trace-brand-label">Rock One Wild Tea</div>
                        <span class="trace-brand-sub">Product Traceability Ledger</span>
                    </div>
                </a>
                <div class="trace-nav-actions">
                    <a href="/#catalog" class="trace-pill-btn primary">Shop Now</a>
                    <a href="/#about" class="trace-pill-btn">Our Story</a>
                </div>
            </div>
        </header>

        <main class="trace-wrap">
            <!-- Header Hero Card -->
            <section class="trace-hero">
                <div class="trace-verified-chip">
                    <span class="trace-verified-dot"></span>
                    <span>Verified Estate Provenance</span>
                </div>
                <div class="trace-kicker">ROCK ONE WILD TEA &ndash; PRODUCT TRACEABILITY</div>
                <h1 class="trace-title">${escHtml(batch.product_name || 'Rock One Wild Tea Reserve')}</h1>
                <div class="trace-batch-row">
                    <span class="trace-batch-badge">Batch #${escHtml(batch.batch_number)}</span>
                    <span class="trace-meta-pill">📦 ${escHtml(batch.net_weight || '50g')} Net Weight</span>
                    <span class="trace-meta-pill">🏔️ ${escHtml(batch.region || 'Uva, Sri Lanka')}</span>
                </div>
                <p style="color: var(--text-soft); font-size: 0.92rem; max-width: 640px; margin: 0 auto 1.1rem auto;">
                    From our wild forest tea garden to your cup. Explore the authentic small-batch journey behind this sealed pack.
                </p>
                <div style="display: flex; justify-content: center; gap: 0.65rem; flex-wrap: wrap;">
                    <a href="/#catalog" class="trace-pill-btn primary">Order This Tea in Shop Now &rarr;</a>
                    <button type="button" id="trace-share-btn" class="trace-pill-btn">Share Batch Record</button>
                </div>
            </section>

            <!-- Mobile-friendly Section Jump Bar -->
            <nav class="trace-jump-bar" aria-label="Journey Sections">
                <a href="#sec-garden" class="trace-jump-chip">🌿 01. Tea Garden</a>
                <a href="#sec-cultivation" class="trace-jump-chip">🌱 02. Cultivation</a>
                <a href="#sec-plucking" class="trace-jump-chip">🍃 03. Plucking</a>
                <a href="#sec-manufacturing" class="trace-jump-chip">🏭 04. Manufacturing</a>
                <a href="#sec-product" class="trace-jump-chip">📦 05. Product Specs</a>
                <a href="#sec-family" class="trace-jump-chip">👨‍🌾 06. Our Family</a>
            </nav>

            <div class="trace-timeline">
                <!-- 01. Our Tea Garden -->
                <section id="sec-garden" class="trace-card">
                    <div class="trace-card-head">
                        <div class="trace-card-head-left">
                            <div class="trace-sec-icon">🌿</div>
                            <div>
                                <span class="trace-sec-step">Section 01</span>
                                <h2 class="trace-sec-title">01. Our Tea Garden</h2>
                            </div>
                        </div>
                    </div>

                    <div class="trace-kv-grid">
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">Estate Name</div>
                            <div class="trace-kv-val">${escHtml(batch.estate_name || 'Rock One Wild Tea Estate')}</div>
                        </div>
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">Region &amp; Terroir</div>
                            <div class="trace-kv-val">${escHtml(batch.region || 'Uva, Sri Lanka')}</div>
                        </div>
                    </div>

                    <div class="trace-gps-strip">
                        <div>
                            <div class="trace-kv-label" style="color: #6ee7b7;">Estate GPS Coordinates</div>
                            <div style="font-size: 0.9rem; font-weight: 700; color: #ffffff;">📍 ${escHtml((!batch.gps_coordinates || batch.gps_coordinates === '6.9824, 80.9632') ? '6.931839, 80.958369' : batch.gps_coordinates)}</div>
                        </div>
                        <a href="${escHtml(mapsHref)}" target="_blank" rel="noopener noreferrer" class="trace-pill-btn">
                            Open Green Estate Map &nearr;
                        </a>
                    </div>

                    <div style="margin: 0.9rem 0 1.25rem; border-radius: 14px; overflow: hidden; border: 1.5px solid rgba(52, 211, 153, 0.38); background: #04190d; box-shadow: 0 8px 24px rgba(0,0,0,0.3);">
                        <iframe
                            src="${escHtml(greenMapEmbedSrc)}"
                            width="100%"
                            height="250"
                            style="border: 0; display: block; width: 100%; height: 250px; filter: contrast(1.04) saturate(1.16);"
                            loading="lazy"
                            referrerpolicy="no-referrer-when-downgrade"
                            title="Rock One Wild Tea Estate Green Satellite Map">
                        </iframe>
                    </div>

                    <div class="trace-gallery-grid">
                        ${gardenImgs.map((imgUrl, idx) => `
                            <div class="trace-gallery-item" data-lightbox-src="${escHtml(imgUrl)}">
                                <img src="${escHtml(imgUrl)}" alt="Tea Garden View ${idx + 1}" loading="lazy">
                            </div>
                        `).join('')}
                    </div>

                    <div class="trace-story-box">
                        <strong>Forest-Edge Sanctuary Connection</strong>
                        ${escHtml(batch.forest_connection_story || 'Grown beside natural forest canopy in Uva Medium, Sri Lanka.')}
                    </div>
                </section>

                <!-- 02. Tea Cultivation -->
                <section id="sec-cultivation" class="trace-card">
                    <div class="trace-card-head">
                        <div class="trace-card-head-left">
                            <div class="trace-sec-icon">🌱</div>
                            <div>
                                <span class="trace-sec-step">Section 02</span>
                                <h2 class="trace-sec-title">02. Tea Cultivation</h2>
                            </div>
                        </div>
                    </div>

                    <div class="trace-kv-grid">
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">Cultivation Area</div>
                            <div class="trace-kv-val">${escHtml(batch.cultivation_area || 'Wellawela, Ettampitiya Sanctuary')}</div>
                        </div>
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">Tea Variety / Cultivar</div>
                            <div class="trace-kv-val" style="color: var(--gold-light);">${escHtml(batch.tea_variety || 'TRI 2025')}</div>
                        </div>
                    </div>

                    <div style="display: grid; gap: 0.85rem;">
                        <div class="trace-story-box">
                            <strong>Cultivation Approach</strong>
                            ${escHtml(batch.cultivation_method || 'Small-batch wild forest-edge cultivation.')}
                        </div>
                        <div class="trace-story-box" style="border-left-color: #34d399; background: rgba(16, 185, 129, 0.06);">
                            <strong style="color: #6ee7b7;">Eco-Friendly &amp; Natural Practices</strong>
                            ${escHtml(batch.eco_friendly_practices || 'Zero synthetic pesticides or artificial chemical sprays.')}
                        </div>
                    </div>
                </section>

                <!-- 03. Tea Plucking -->
                <section id="sec-plucking" class="trace-card">
                    <div class="trace-card-head">
                        <div class="trace-card-head-left">
                            <div class="trace-sec-icon">🍃</div>
                            <div>
                                <span class="trace-sec-step">Section 03</span>
                                <h2 class="trace-sec-title">03. Tea Plucking</h2>
                            </div>
                        </div>
                    </div>

                    <div class="trace-kv-grid">
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">Plucking Date</div>
                            <div class="trace-kv-val" style="color: var(--gold-light);">${escHtml(formatReadableDate(batch.plucking_date))}</div>
                        </div>
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">Plucking Method</div>
                            <div class="trace-kv-val">${escHtml(batch.plucking_method || 'Hand-plucked two leaves and a bud')}</div>
                        </div>
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">Harvested Green Leaf Quantity</div>
                            <div class="trace-kv-val" style="color: #a7f3d0;">${escHtml(batch.harvested_quantity || 'Small artisanal harvest')}</div>
                        </div>
                    </div>
                </section>

                <!-- 04. Manufacturing -->
                <section id="sec-manufacturing" class="trace-card">
                    <div class="trace-card-head">
                        <div class="trace-card-head-left">
                            <div class="trace-sec-icon">🏭</div>
                            <div>
                                <span class="trace-sec-step">Section 04</span>
                                <h2 class="trace-sec-title">04. Manufacturing</h2>
                            </div>
                        </div>
                        <span class="trace-meta-pill">Crafted: ${escHtml(formatReadableDate(batch.manufacturing_date))}</span>
                    </div>

                    ${batch.manufacturing_process_overview ? `
                        <div class="trace-story-box" style="margin-bottom: 0.35rem;">
                            <strong>Artisanal Processing Overview</strong>
                            ${escHtml(batch.manufacturing_process_overview)}
                        </div>
                    ` : ''}

                    <div class="trace-mfg-grid">
                        <div class="trace-mfg-step">
                            <span class="trace-mfg-num">Step 01</span>
                            <h4>Withering</h4>
                            <p>${escHtml(batch.withering_details || 'Natural trough withering under cool mountain breezes.')}</p>
                        </div>
                        <div class="trace-mfg-step">
                            <span class="trace-mfg-num">Step 02</span>
                            <h4>Hand Rolling</h4>
                            <p>${escHtml(batch.hand_rolling_details || 'Gentle small-batch artisanal rolling preserving whole leaves.')}</p>
                        </div>
                        <div class="trace-mfg-step">
                            <span class="trace-mfg-num">Step 03</span>
                            <h4>Fermentation</h4>
                            <p>${escHtml(batch.fermentation_details || 'Monitored ambient oxidation for floral and honeyed depth.')}</p>
                        </div>
                        <div class="trace-mfg-step">
                            <span class="trace-mfg-num">Step 04</span>
                            <h4>Drying</h4>
                            <p>${escHtml(batch.drying_details || 'Controlled gentle firing to seal crisp mountain aromatics.')}</p>
                        </div>
                    </div>
                </section>

                <!-- 05. Product Information -->
                <section id="sec-product" class="trace-card">
                    <div class="trace-card-head">
                        <div class="trace-card-head-left">
                            <div class="trace-sec-icon">📦</div>
                            <div>
                                <span class="trace-sec-step">Section 05</span>
                                <h2 class="trace-sec-title">05. Product Information</h2>
                            </div>
                        </div>
                    </div>

                    <div class="trace-kv-grid">
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">Product Name</div>
                            <div class="trace-kv-val">${escHtml(batch.product_name || 'Rock One Wild Tea')}</div>
                        </div>
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">Batch Number</div>
                            <div class="trace-kv-val" style="color: var(--gold-light);">${escHtml(batch.batch_number)}</div>
                        </div>
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">Net Weight</div>
                            <div class="trace-kv-val">${escHtml(batch.net_weight || '50g')}</div>
                        </div>
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">Packing Date</div>
                            <div class="trace-kv-val">${escHtml(formatReadableDate(batch.packing_date))}</div>
                        </div>
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">Best Before Date</div>
                            <div class="trace-kv-val" style="color: #a7f3d0;">${escHtml(formatReadableDate(batch.best_before_date))}</div>
                        </div>
                    </div>
                </section>

                <!-- 06. Our Family -->
                <section id="sec-family" class="trace-card">
                    <div class="trace-card-head">
                        <div class="trace-card-head-left">
                            <div class="trace-sec-icon">👨‍🌾</div>
                            <div>
                                <span class="trace-sec-step">Section 06</span>
                                <h2 class="trace-sec-title">06. Our Family</h2>
                            </div>
                        </div>
                    </div>

                    <div class="trace-family-layout">
                        <div class="trace-family-photo">
                            <img src="${escHtml(familyImg)}" alt="Rock One Wild Tea Founding Family">
                        </div>
                        <div style="display: flex; flex-direction: column; gap: 0.9rem;">
                            <div class="trace-story-box">
                                <strong>Producer's Note</strong>
                                &ldquo;${escHtml(batch.producer_story || 'Handcrafted personally by our family in Ettampitiya.')}&rdquo;
                            </div>
                            <div class="trace-story-box" style="border-left-color: #d4af37;">
                                <strong>Our Family Tea Garden Story</strong>
                                ${escHtml(batch.estate_family_story || 'Two family members tending our wild two-acre tea garden in the Uva highlands.')}
                            </div>
                        </div>
                    </div>
                </section>
            </div>

            <!-- Footer CTA -->
            <footer class="trace-footer">
                <div style="font-size: 0.72rem; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; color: var(--gold); margin-bottom: 0.4rem;">
                    Know Your Tea. Know Its Origin.
                </div>
                <h3 style="font-family: 'Cormorant Garamond', serif; font-size: 1.6rem; color: #ffffff; margin-bottom: 0.5rem;">
                    Rock One Wild Tea (Pvt) Limited
                </h3>
                <p style="font-size: 0.85rem; color: var(--text-soft); margin-bottom: 1.1rem;">
                    Gannilawaththa, Wellawela, Ettampitiya 90140, Uva Province, Sri Lanka
                </p>
                <div style="display: flex; justify-content: center; gap: 0.75rem; flex-wrap: wrap;">
                    <a href="/#catalog" class="trace-pill-btn primary">Explore Shop Now</a>
                    <a href="/#tours" class="trace-pill-btn">Book Estate Tea Experience</a>
                    <a href="/#about" class="trace-pill-btn">Read Our Full Story</a>
                </div>
            </footer>
        </main>

        <div id="trace-lightbox" class="trace-lightbox" role="dialog" aria-modal="true" aria-label="Image Zoom">
            <button type="button" id="trace-lightbox-close" class="trace-lightbox-close" aria-label="Close Image">&times;</button>
            <img id="trace-lightbox-img" src="" alt="Tea Garden Zoom">
        </div>
    `;

    const extraScript = `
        <script>
            (function() {
                var lb = document.getElementById('trace-lightbox');
                var lbImg = document.getElementById('trace-lightbox-img');
                var lbClose = document.getElementById('trace-lightbox-close');
                document.querySelectorAll('[data-lightbox-src]').forEach(function(el) {
                    el.addEventListener('click', function() {
                        if (!lb || !lbImg) return;
                        lbImg.src = el.getAttribute('data-lightbox-src');
                        lb.classList.add('open');
                    });
                });
                function closeLb() { if (lb) lb.classList.remove('open'); }
                if (lbClose) lbClose.addEventListener('click', closeLb);
                if (lb) lb.addEventListener('click', function(e) { if (e.target === lb) closeLb(); });

                var shareBtn = document.getElementById('trace-share-btn');
                if (shareBtn) {
                    shareBtn.addEventListener('click', function() {
                        var url = window.location.href;
                        if (navigator.share) {
                            navigator.share({ title: document.title, url: url }).catch(function(){});
                        } else if (navigator.clipboard) {
                            navigator.clipboard.writeText(url).then(function() {
                                shareBtn.textContent = 'Link Copied!';
                                setTimeout(function() { shareBtn.textContent = 'Share Batch Record'; }, 2000);
                            });
                        }
                    });
                }
            })();
        </script>
    `;

    return renderSharedPageShell({
        title: `Batch ${batch.batch_number} Traceability | Rock One Wild Tea`,
        description: `Verified farm-to-cup provenance for Rock One Wild Tea Batch ${batch.batch_number} — grown and handcrafted in Uva, Sri Lanka.`,
        bodyHtml,
        extraScript
    });
}

function renderNotFoundPage(requestedBatch, activeBatch = null) {
    const bodyHtml = `
        <header class="trace-topbar">
            <div class="trace-topbar-inner">
                <a href="/" class="trace-brand">
                    <img src="/images/logo-gold.png" alt="Rock One Wild Tea Logo">
                    <div>
                        <div class="trace-brand-label">Rock One Wild Tea</div>
                        <span class="trace-brand-sub">Product Traceability Ledger</span>
                    </div>
                </a>
                <div class="trace-nav-actions">
                    <a href="/#catalog" class="trace-pill-btn primary">Shop Now</a>
                </div>
            </div>
        </header>

        <main class="trace-wrap" style="max-width: 640px; padding-top: 3rem;">
            <section class="trace-hero">
                <div class="trace-kicker">ESTATE TRACEABILITY LEDGER</div>
                <h1 class="trace-title">${requestedBatch ? 'Batch Record Not Found' : 'Scan Your Tea Batch QR Code'}</h1>
                ${requestedBatch ? `<div class="trace-batch-row"><span class="trace-batch-badge">Requested: ${escHtml(requestedBatch)}</span></div>` : ''}
                <p style="color: var(--text-soft); font-size: 0.94rem; margin-bottom: 1.5rem;">
                    ${requestedBatch
                        ? 'We could not locate a matching harvest record for that batch code. Please check the number printed on your tin or pouch, or explore our current harvest in Shop Now.'
                        : 'Each Rock One Wild Tea harvest batch carries a unique QR code on its package linking directly to its farm-to-cup journey.'}
                </p>
                <div style="display: flex; justify-content: center; gap: 0.75rem; flex-wrap: wrap;">
                    <a href="/#catalog" class="trace-pill-btn primary">Explore Shop Now &rarr;</a>
                    <a href="/#about" class="trace-pill-btn">Read Our Estate Story</a>
                    ${activeBatch ? `<a href="/traceability/${encodeURIComponent(activeBatch.batch_number)}" class="trace-pill-btn">View Active Batch (${escHtml(activeBatch.batch_number)})</a>` : ''}
                </div>
            </section>
        </main>
    `;

    return renderSharedPageShell({
        title: 'Batch Not Found | Rock One Wild Tea Traceability',
        description: 'Rock One Wild Tea Product Traceability & Provenance Verification.',
        bodyHtml
    });
}

router.get('/', async (req, res) => {
    try {
        const all = await listAllBatches();
        const active = (all || []).find(b => b.is_active_on_shop) || (all || [])[0] || null;
        if (active) {
            return res.redirect(302, `/traceability/${encodeURIComponent(active.batch_number)}`);
        }
        res.status(404).send(renderNotFoundPage('', null));
    } catch (err) {
        res.status(500).send(renderNotFoundPage('', null));
    }
});

router.get('/:batch_number', async (req, res) => {
    try {
        const slug = sanitizeBatchSlug(req.params.batch_number);
        const batch = await findBatchByNumber(slug);
        if (!batch) {
            const all = await listAllBatches();
            const active = (all || []).find(b => b.is_active_on_shop) || null;
            return res.status(404).send(renderNotFoundPage(slug || req.params.batch_number, active));
        }
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, must-revalidate');
        return res.send(renderTraceabilityJourneyPage(batch));
    } catch (err) {
        return res.status(404).send(renderNotFoundPage(req.params.batch_number || '', null));
    }
});

module.exports = router;
