const express = require('express');
const router = express.Router();
const { findBatchByNumber, listAllBatches, sanitizeBatchSlug } = require('./traceability');

const CEYLON_LION_LOGO = {
    enabled: true,
    src: '/images/ceylon-tea-lion-logo.jpeg',
    alt: 'Sri Lanka Tea Board Lion Logo'
};

function renderTraceLionBadge(title = 'A Symbol of Authentic Ceylon Tea Quality', subtitle = 'Sri Lanka Tea Board • 100% Pure Ceylon Tea', variantClass = '') {
    if (!CEYLON_LION_LOGO.enabled) return '';
    return `
        <div class="trace-lion-badge ${variantClass}" data-ceylon-lion-badge="traceability">
            <div class="trace-lion-frame">
                <img src="${CEYLON_LION_LOGO.src}" alt="${CEYLON_LION_LOGO.alt}" loading="lazy" decoding="async">
            </div>
            <div class="trace-lion-copy">
                <div class="trace-lion-title">${escHtml(title)}</div>
                ${subtitle ? `<div class="trace-lion-sub">${escHtml(subtitle)}</div>` : ''}
            </div>
        </div>
    `;
}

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
        .trace-section-visual {
            position: relative;
            border-radius: 14px;
            overflow: hidden;
            border: 1px solid rgba(212, 175, 55, 0.3);
            background: #030b06;
            aspect-ratio: 16 / 9;
            max-height: 290px;
            width: 100%;
            margin-bottom: 1rem;
            cursor: zoom-in;
            box-shadow: 0 10px 26px rgba(0, 0, 0, 0.35);
        }
        .trace-section-visual img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
            transition: transform 0.35s ease;
        }
        .trace-section-visual:hover img { transform: scale(1.03); }
        .trace-section-visual-cap {
            position: absolute;
            left: 0;
            right: 0;
            bottom: 0;
            padding: 1.35rem 0.95rem 0.65rem 0.95rem;
            background: linear-gradient(0deg, rgba(2, 10, 5, 0.92) 0%, transparent 100%);
            color: var(--gold-light);
            font-size: 0.72rem;
            font-weight: 700;
            letter-spacing: 0.6px;
            pointer-events: none;
        }
        .trace-env-intro {
            color: var(--text-soft);
            font-size: 0.92rem;
            line-height: 1.7;
            margin: 0 0 1rem 0;
        }
        .trace-env-motto {
            margin-top: 0.95rem;
            padding: 0.85rem 1.05rem;
            border-radius: 12px;
            background: linear-gradient(135deg, rgba(212, 175, 55, 0.12), rgba(16, 185, 129, 0.08));
            border: 1px solid rgba(212, 175, 55, 0.32);
            text-align: center;
            font-family: 'Cormorant Garamond', serif;
            font-style: italic;
            font-size: 1.15rem;
            font-weight: 600;
            color: var(--gold-light);
            letter-spacing: 0.3px;
        }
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
        .trace-ritual-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
            gap: 0.85rem;
            margin-top: 1rem;
        }
        .trace-ritual-card {
            background: rgba(4, 14, 8, 0.76);
            border: 1px solid rgba(212, 175, 55, 0.25);
            border-top: 3px solid var(--gold);
            border-radius: 14px;
            padding: 1rem;
            display: flex;
            flex-direction: column;
            gap: 0.42rem;
        }
        .trace-ritual-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 0.45rem;
            flex-wrap: wrap;
        }
        .trace-ritual-time-pill {
            font-size: 0.66rem;
            font-weight: 700;
            color: #6ee7b7;
            background: rgba(16, 185, 129, 0.14);
            border: 1px solid rgba(52, 211, 153, 0.35);
            border-radius: 999px;
            padding: 0.14rem 0.55rem;
        }
        .trace-ritual-card h4 {
            font-family: 'Cormorant Garamond', serif;
            font-size: 1.15rem;
            color: var(--gold-light);
            margin: 0.1rem 0 0 0;
        }
        .trace-ritual-card p {
            margin: 0;
            font-size: 0.84rem;
            color: var(--text-soft);
            line-height: 1.58;
        }
        .trace-timer-panel {
            margin-top: 1rem;
            background: rgba(4, 14, 8, 0.78);
            border: 1px solid rgba(212, 175, 55, 0.35);
            border-radius: 16px;
            padding: 1.15rem;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 0.8rem;
        }
        .trace-preset-row {
            display: flex;
            flex-wrap: wrap;
            gap: 0.45rem;
            justify-content: center;
        }
        .trace-preset-btn {
            background: rgba(255, 255, 255, 0.06);
            color: var(--text);
            border: 1px solid rgba(212, 175, 55, 0.32);
            border-radius: 999px;
            padding: 0.34rem 0.78rem;
            font-size: 0.72rem;
            font-weight: 700;
            cursor: pointer;
        }
        .trace-preset-btn.active {
            background: linear-gradient(135deg, #e2c15a, #b8860b);
            color: #041009;
            border-color: transparent;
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
        .trace-lion-badge {
            display: inline-flex;
            align-items: center;
            gap: 0.8rem;
            padding: 0.62rem 1rem;
            background: linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgba(248, 251, 248, 0.96) 100%);
            border: 1.5px solid rgba(212, 175, 55, 0.55);
            border-radius: 12px;
            box-shadow: 0 8px 22px rgba(0, 0, 0, 0.28);
            text-align: left;
            max-width: 100%;
        }
        .trace-lion-badge--hero {
            margin: 0 auto 1rem auto;
        }
        .trace-lion-badge--product {
            display: flex;
            width: 100%;
            margin-top: 0.25rem;
        }
        .trace-lion-badge--footer {
            margin: 0 auto 1.15rem auto;
        }
        .trace-lion-frame {
            height: 48px;
            width: 52px;
            background: #ffffff;
            border: 1px solid rgba(21, 128, 61, 0.25);
            border-radius: 8px;
            padding: 4px 5px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }
        .trace-lion-frame img {
            display: block;
            width: auto;
            height: 100%;
            max-width: 100%;
            object-fit: contain;
        }
        .trace-lion-copy {
            display: flex;
            flex-direction: column;
            gap: 0.12rem;
            min-width: 0;
        }
        .trace-lion-title {
            font-family: 'Cormorant Garamond', serif;
            font-size: 1.02rem;
            font-weight: 700;
            color: #14532d;
            line-height: 1.2;
        }
        .trace-lion-sub {
            font-size: 0.74rem;
            font-weight: 600;
            color: #374151;
            line-height: 1.3;
        }
        @media (max-width: 720px) {
            .trace-family-layout { grid-template-columns: 1fr; }
            .trace-brand-label { font-size: 0.78rem; }
            .trace-brand-sub { font-size: 0.56rem; }
            .trace-lion-frame { height: 42px; width: 46px; }
            .trace-lion-title { font-size: 0.92rem; }
        }
        @media (max-width: 480px) {
            .trace-topbar-inner { flex-wrap: wrap; gap: 0.55rem; }
            .trace-nav-actions { width: 100%; justify-content: flex-start; flex-wrap: wrap; }
            .trace-hero { padding: 1.35rem 1rem; border-radius: 16px; }
            .trace-card { padding: 1.15rem 0.95rem; border-radius: 14px; }
            .trace-kv-grid, .trace-mfg-grid, .trace-ritual-grid { grid-template-columns: 1fr; }
            .trace-lion-badge { padding: 0.55rem 0.85rem; gap: 0.65rem; }
        }
    </style>
</head>
<body>
    ${bodyHtml}
    ${extraScript}
</body>
</html>`;
}

function renderSectionVisual(imgSrc, altText, caption) {
    if (!imgSrc) return '';
    return `
        <div class="trace-section-visual" data-lightbox-src="${escHtml(imgSrc)}">
            <img src="${escHtml(imgSrc)}" alt="${escHtml(altText)}" loading="lazy">
            ${caption ? `<div class="trace-section-visual-cap">${escHtml(caption)}</div>` : ''}
        </div>
    `;
}

function renderTraceabilityJourneyPage(batch) {
    const gardenImgs = Array.isArray(batch.garden_images) && batch.garden_images.length > 0
        ? batch.garden_images.map(src => normalizeAssetUrl(src))
        : ['/images/1 (1).jpeg', '/images/1 (5).jpeg'];
    const cultivationImg = normalizeAssetUrl(batch.cultivation_image, '/images/1 (1).jpeg');
    const pluckingImg = normalizeAssetUrl(batch.plucking_image, '/images/1 (20).jpeg');
    const harvestEnvImg = normalizeAssetUrl(batch.harvest_env_image, '/images/1 (7).jpeg');
    const manufacturingImg = normalizeAssetUrl(batch.manufacturing_image, '/images/Tour/web/IMG_3816.HEIC.jpg');
    const productInfoImg = normalizeAssetUrl(batch.product_info_image || batch.product_image, '/images/products/rock_one_black_tea_7.jpg');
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
                ${renderTraceLionBadge('A Symbol of Authentic Ceylon Tea Quality', 'Sri Lanka Tea Board • 100% Pure Ceylon Tea • Packed in Sri Lanka', 'trace-lion-badge--hero')}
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
                <a href="#sec-environment" class="trace-jump-chip">🌦️ 04. Harvest Weather</a>
                <a href="#sec-manufacturing" class="trace-jump-chip">🏭 05. Manufacturing</a>
                <a href="#sec-product" class="trace-jump-chip">📦 06. Product Specs</a>
                <a href="#sec-family" class="trace-jump-chip">👨‍🌾 07. Our Family</a>
                <a href="#sec-brewing" class="trace-jump-chip">🫖 08. Brewing Ritual</a>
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

                    ${renderSectionVisual(cultivationImg, 'Forest-Edge Tea Cultivation Sanctuary', 'Two-Acre Forest-Edge Tea Cultivation • Uva Medium Region')}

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

                    ${renderSectionVisual(pluckingImg, 'Hand-Plucked Tender Ceylon Tea Leaves', 'Morning Hand-Plucking of Tender Two Leaves and a Bud')}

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

                <!-- 04. Harvest Day Environmental Record -->
                <section id="sec-environment" class="trace-card">
                    <div class="trace-card-head">
                        <div class="trace-card-head-left">
                            <div class="trace-sec-icon">🌦️</div>
                            <div>
                                <span class="trace-sec-step">Section 04</span>
                                <h2 class="trace-sec-title">04. Harvest Day Environmental Record</h2>
                            </div>
                        </div>
                        <span class="trace-meta-pill">Harvested: ${escHtml(formatReadableDate(batch.plucking_date))}</span>
                    </div>

                    <p class="trace-env-intro">
                        Discover the natural conditions of our wild forest tea garden on the day of harvest, including temperature, humidity, rainfall and surrounding environmental observations.
                    </p>

                    ${renderSectionVisual(harvestEnvImg, 'Harvest Day Forest Canopy & Highland Climate Conditions', 'Natural Microclimate Around Our Wild Forest Tea Garden on Harvest Day')}

                    <div class="trace-kv-grid">
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">🌡️ Temperature</div>
                            <div class="trace-kv-val" style="color: var(--gold-light);">${escHtml(batch.harvest_temperature || '21°C – 24°C (Cool Highland Morning)')}</div>
                        </div>
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">💧 Humidity</div>
                            <div class="trace-kv-val" style="color: #a7f3d0;">${escHtml(batch.harvest_humidity || '78% – 85% Relative Humidity')}</div>
                        </div>
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">🌧️ Rainfall</div>
                            <div class="trace-kv-val">${escHtml(batch.harvest_rainfall || 'Light Overnight Dew • Clear Dry Morning')}</div>
                        </div>
                    </div>

                    <div class="trace-story-box" style="border-left-color: #34d399; background: rgba(16, 185, 129, 0.06);">
                        <strong style="color: #6ee7b7;">Surrounding Environmental Observations</strong>
                        ${escHtml(batch.harvest_environmental_observations || 'Soft highland mist clearing over our forest-edge tea garden at sunrise, fresh mountain breezes from surrounding woodland, and rich natural biodiversity.')}
                    </div>

                    <div class="trace-env-motto">
                        &ldquo;Every batch has its own story, shaped by nature.&rdquo;
                    </div>
                </section>

                <!-- 05. Manufacturing -->
                <section id="sec-manufacturing" class="trace-card">
                    <div class="trace-card-head">
                        <div class="trace-card-head-left">
                            <div class="trace-sec-icon">🏭</div>
                            <div>
                                <span class="trace-sec-step">Section 05</span>
                                <h2 class="trace-sec-title">05. Manufacturing</h2>
                            </div>
                        </div>
                        <span class="trace-meta-pill">Crafted: ${escHtml(formatReadableDate(batch.manufacturing_date))}</span>
                    </div>

                    ${renderSectionVisual(manufacturingImg, 'Small-Batch Family Factory Orthodox Processing', 'Traditional Handcrafted Orthodox Tea Production at Our Family Factory')}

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

                <!-- 06. Product Information -->
                <section id="sec-product" class="trace-card">
                    <div class="trace-card-head">
                        <div class="trace-card-head-left">
                            <div class="trace-sec-icon">📦</div>
                            <div>
                                <span class="trace-sec-step">Section 06</span>
                                <h2 class="trace-sec-title">06. Product Information</h2>
                            </div>
                        </div>
                    </div>

                    ${renderSectionVisual(productInfoImg, 'Packed Artisanal Ceylon Tea Reserve', `${batch.product_name || 'Rock One Wild Tea'} • Sealed at Estate (${batch.net_weight || '50g'})`)}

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

                    <div style="margin-top: 1rem; padding: 1.05rem 1.2rem; border-radius: 12px; background: rgba(255,255,255,0.035); border: 1px solid rgba(201,168,76,0.22);">
                        <div style="font-size: 0.72rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--gold-light); font-weight: 700; margin-bottom: 0.7rem;">
                            Tasting &amp; Sensory Profile
                        </div>
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.85rem;">
                            <div class="trace-kv-box" style="margin: 0;">
                                <div class="trace-kv-label">Aroma</div>
                                <div class="trace-kv-val" style="font-size: 0.92rem; line-height: 1.5; font-weight: 500;">${escHtml(batch.tasting_aroma || 'Wintergreen opening into mint, oak and cedar, edged with honey.')}</div>
                            </div>
                            <div class="trace-kv-box" style="margin: 0;">
                                <div class="trace-kv-label">Strength</div>
                                <div class="trace-kv-val" style="font-size: 0.92rem; line-height: 1.5; font-weight: 500;">${escHtml(batch.tasting_strength || 'Balanced, with modest astringency and a light, snappy character.')}</div>
                            </div>
                            <div class="trace-kv-box" style="margin: 0;">
                                <div class="trace-kv-label">Finish</div>
                                <div class="trace-kv-val" style="font-size: 0.92rem; line-height: 1.5; font-weight: 500;">${escHtml(batch.tasting_finish || 'Elegant and rewarding, tapering swiftly on the palate.')}</div>
                            </div>
                        </div>
                    </div>

                    ${renderTraceLionBadge('A Symbol of Authentic Ceylon Tea Quality', '100% Pure Ceylon Tea • Packed in Sri Lanka • Sri Lanka Tea Board', 'trace-lion-badge--product')}
                </section>

                <!-- 07. Our Family -->
                <section id="sec-family" class="trace-card">
                    <div class="trace-card-head">
                        <div class="trace-card-head-left">
                            <div class="trace-sec-icon">👨‍🌾</div>
                            <div>
                                <span class="trace-sec-step">Section 07</span>
                                <h2 class="trace-sec-title">07. Our Family</h2>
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

                <!-- 08. The Rock One Aromatic Tea Brewing Ritual -->
                <section id="sec-brewing" class="trace-card">
                    <div class="trace-card-head">
                        <div class="trace-card-head-left">
                            <div class="trace-sec-icon">🫖</div>
                            <div>
                                <span class="trace-sec-step">Section 08 &bull; Experience the Art of Tea</span>
                                <h2 class="trace-sec-title">08. THE ROCK ONE AROMATIC TEA BREWING RITUAL</h2>
                            </div>
                        </div>
                        <span class="trace-meta-pill">5g / 250ml &bull; 95&deg;C &bull; 3 Mins</span>
                    </div>

                    <p class="trace-env-intro">
                        <strong>ROCK ONE WILD TEA</strong> &mdash; Handcrafted Premium Ceylon Black Tea. Follow our step-by-step preparation ritual and calibrated timer below to awaken the wild forest aroma and savour every infusion of this batch.
                    </p>

                    ${renderSectionVisual('/images/products/rock_one_black_tea_3.jpg', 'The Rock One Aromatic Tea Brewing Ritual', '5g Tea Leaves • 5s Warm Rinse • 250ml Fresh Water at 95°C • 3 Minutes Brew')}

                    <div class="trace-kv-grid">
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">Measure &amp; Water</div>
                            <div class="trace-kv-val" style="color: var(--gold-light);">5g / 250ml</div>
                        </div>
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">Awaken Rinse (Step 02)</div>
                            <div class="trace-kv-val" style="color: #a7f3d0;">5 Seconds</div>
                        </div>
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">Water Temperature</div>
                            <div class="trace-kv-val" style="color: var(--gold-light);">95&deg;C</div>
                        </div>
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">Brewing Time (Step 04)</div>
                            <div class="trace-kv-val" style="color: #a7f3d0;" id="trace-brew-duration-stat">3 Minutes</div>
                        </div>
                        <div class="trace-kv-box">
                            <div class="trace-kv-label">Repeat Experience</div>
                            <div class="trace-kv-val">2&ndash;3 Infusions</div>
                        </div>
                    </div>

                    <!-- Interactive Batch Brewing Timer -->
                    <div class="trace-timer-panel">
                        <div class="trace-preset-row" role="group" aria-label="Brewing Stage Timer Presets">
                            <button type="button" class="trace-preset-btn" data-seconds="5" data-duration="5 Seconds" data-stage="Step 02 • Awaken Rinse (5s)">02. Rinse (5s)</button>
                            <button type="button" class="trace-preset-btn active" data-seconds="180" data-duration="3 Minutes" data-stage="Step 04 • 1st Brew (3 Min)">04. Brew (3:00)</button>
                            <button type="button" class="trace-preset-btn" data-seconds="210" data-duration="3m 30s" data-stage="Step 07 • 2nd Infusion (3m 30s)">07. 2nd Steep (3:30)</button>
                            <button type="button" class="trace-preset-btn" data-seconds="240" data-duration="4 Minutes" data-stage="Step 07 • 3rd Infusion (4 Min)">07. 3rd Steep (4:00)</button>
                        </div>
                        <div id="trace-timer-stage" style="font-size: 0.78rem; font-weight: 700; color: var(--gold-light); letter-spacing: 0.4px;">Step 04 &bull; 1st Brew (3 Min)</div>
                        <div style="display: flex; align-items: center; gap: 1.15rem; flex-wrap: wrap; justify-content: center;">
                            <div id="trace-timer-digits" style="font-family: monospace; font-size: 2.15rem; font-weight: 800; color: #ffffff; letter-spacing: 1px;">03:00</div>
                            <div style="display: flex; gap: 0.55rem; flex-wrap: wrap;">
                                <button type="button" id="trace-timer-start" class="trace-pill-btn primary">Start Timer</button>
                                <button type="button" id="trace-timer-reset" class="trace-pill-btn">Reset</button>
                            </div>
                        </div>
                        <div id="trace-timer-status" style="font-size: 0.7rem; font-weight: 800; letter-spacing: 1.6px; color: #6ee7b7; text-transform: uppercase;">STANDBY</div>
                    </div>

                    <!-- 7 Verbatim Preparation Steps -->
                    <div class="trace-ritual-grid">
                        <div class="trace-ritual-card">
                            <div class="trace-ritual-head">
                                <span class="trace-mfg-num">STEP 01</span>
                                <span class="trace-ritual-time-pill">5g Tea Leaves</span>
                            </div>
                            <h4>01. MEASURE</h4>
                            <p>Take 5g of Rock One Wild Tea leaves and place them in your brewing cup.</p>
                        </div>
                        <div class="trace-ritual-card">
                            <div class="trace-ritual-head">
                                <span class="trace-mfg-num">STEP 02</span>
                                <span class="trace-ritual-time-pill">⏱ 5 Seconds</span>
                            </div>
                            <h4>02. AWAKEN THE LEAVES</h4>
                            <p>Pour hot water over the tea leaves and rinse for 5 seconds. Discard the water.</p>
                        </div>
                        <div class="trace-ritual-card">
                            <div class="trace-ritual-head">
                                <span class="trace-mfg-num">STEP 03</span>
                                <span class="trace-ritual-time-pill">10% Lid Open</span>
                            </div>
                            <h4>03. INHALE THE FIRST AROMA</h4>
                            <p>Close the lid, leaving approximately 10% open. Bring the cup close to your nose and gently inhale the natural aroma released by the warmed tea leaves.</p>
                        </div>
                        <div class="trace-ritual-card">
                            <div class="trace-ritual-head">
                                <span class="trace-mfg-num">STEP 04</span>
                                <span class="trace-ritual-time-pill">⏱ 3 Minutes &bull; 95&deg;C</span>
                            </div>
                            <h4>04. BREW</h4>
                            <p>Pour 250ml of fresh water at 95&deg;C into the same cup.</p>
                            <p>Allow the tea to brew for 3 minutes.</p>
                        </div>
                        <div class="trace-ritual-card">
                            <div class="trace-ritual-head">
                                <span class="trace-mfg-num">STEP 05</span>
                                <span class="trace-ritual-time-pill">Strain &amp; Enjoy</span>
                            </div>
                            <h4>05. TASTE &amp; ENJOY</h4>
                            <p>Strain the tea into your drinking cup and enjoy its natural flavour, aroma and character.</p>
                        </div>
                        <div class="trace-ritual-card">
                            <div class="trace-ritual-head">
                                <span class="trace-mfg-num">STEP 06</span>
                                <span class="trace-ritual-time-pill">Evolved Aroma</span>
                            </div>
                            <h4>06. DISCOVER THE LEAVES AGAIN</h4>
                            <p>After pouring, gently open the brewing cup and inhale the aroma of the infused tea leaves once more.</p>
                            <p>Notice how their fragrance has evolved.</p>
                        </div>
                        <div class="trace-ritual-card">
                            <div class="trace-ritual-head">
                                <span class="trace-mfg-num">STEP 07</span>
                                <span class="trace-ritual-time-pill">⏱ 2&ndash;3 Infusions</span>
                            </div>
                            <h4>07. REPEAT THE EXPERIENCE</h4>
                            <p>Repeat the brewing process with the same tea leaves two or three times, discovering the changing character of each infusion.</p>
                        </div>
                    </div>

                    <div class="trace-story-box" style="margin-top: 1rem; border-left-color: #34d399; background: rgba(16, 185, 129, 0.06);">
                        <strong style="color: #6ee7b7;">💧 Use Fresh, Filtered Water</strong>
                        Always use fresh, clean, filtered water to bring out the natural flavour and delicate aroma of Rock One Wild Tea. Avoid chlorinated water, as it may affect the tea’s true character.
                    </div>

                    <div class="trace-env-motto">
                        &ldquo;Every infusion tells a different part of the story.&rdquo; &mdash; From Our Wild Forest Tea Garden to Your Cup. &bull; ROCK ONE WILD TEA | UVA, SRI LANKA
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
                ${renderTraceLionBadge('A Symbol of Authentic Ceylon Tea Quality', 'Sri Lanka Tea Board • 100% Pure Ceylon Tea', 'trace-lion-badge--footer')}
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

                // Brewing Ritual Timer on Traceability Page
                var timerDigits = document.getElementById('trace-timer-digits');
                var timerStatus = document.getElementById('trace-timer-status');
                var timerStage = document.getElementById('trace-timer-stage');
                var timerStart = document.getElementById('trace-timer-start');
                var timerReset = document.getElementById('trace-timer-reset');
                var durStat = document.getElementById('trace-brew-duration-stat');
                var presetBtns = document.querySelectorAll('.trace-preset-btn');
                var tTotal = 180;
                var tRemain = 180;
                var tInt = null;
                var tRunning = false;

                function renderTraceTimer() {
                    if (!timerDigits) return;
                    var m = String(Math.floor(tRemain / 60)).padStart(2, '0');
                    var s = String(tRemain % 60).padStart(2, '0');
                    timerDigits.textContent = m + ':' + s;
                }
                function stopTraceTimer() {
                    if (tInt) { clearInterval(tInt); tInt = null; }
                    tRunning = false;
                }
                if (timerStart && timerDigits) {
                    timerStart.addEventListener('click', function() {
                        if (tRunning) {
                            stopTraceTimer();
                            if (timerStatus) timerStatus.textContent = 'PAUSED';
                            timerStart.textContent = 'Resume Timer';
                            return;
                        }
                        if (tRemain <= 0) tRemain = tTotal;
                        tRunning = true;
                        if (timerStatus) timerStatus.textContent = (tTotal === 5 ? 'RINSING...' : 'STEEPING...');
                        timerStart.textContent = 'Pause';
                        tInt = setInterval(function() {
                            if (tRemain > 0) {
                                tRemain--;
                                renderTraceTimer();
                            } else {
                                stopTraceTimer();
                                if (timerStatus) timerStatus.textContent = 'READY TO ENJOY';
                                timerStart.textContent = 'Steep Again';
                            }
                        }, 1000);
                    });
                }
                if (timerReset && timerDigits) {
                    timerReset.addEventListener('click', function() {
                        stopTraceTimer();
                        tRemain = tTotal;
                        renderTraceTimer();
                        if (timerStatus) timerStatus.textContent = 'STANDBY';
                        if (timerStart) timerStart.textContent = 'Start Timer';
                    });
                }
                presetBtns.forEach(function(btn) {
                    btn.addEventListener('click', function() {
                        presetBtns.forEach(function(b) { b.classList.remove('active'); });
                        btn.classList.add('active');
                        stopTraceTimer();
                        tTotal = parseInt(btn.getAttribute('data-seconds'), 10) || 180;
                        tRemain = tTotal;
                        renderTraceTimer();
                        if (durStat) durStat.textContent = btn.getAttribute('data-duration') || '3 Minutes';
                        if (timerStage) timerStage.textContent = btn.getAttribute('data-stage') || 'Step 04 • 1st Brew (3 Min)';
                        if (timerStatus) timerStatus.textContent = 'STANDBY';
                        if (timerStart) timerStart.textContent = 'Start Timer';
                    });
                });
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
