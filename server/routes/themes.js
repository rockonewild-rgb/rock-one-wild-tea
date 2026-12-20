const express = require('express');
const router = express.Router();
const { db } = require('../db/database');
const { isTursoAvailable, queryTurso, executeTurso } = require('../db/turso');

const THEME_SETTINGS_KEY = 'seasonal_theme_config';

function setNoCache(res) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
}

async function ensureSiteSettingsTable() {
    if (isTursoAvailable()) {
        try {
            await executeTurso(
                'CREATE TABLE IF NOT EXISTS site_settings (key TEXT PRIMARY KEY, value TEXT, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP)'
            );
        } catch (_) {}
    }
    try {
        db.prepare(
            'CREATE TABLE IF NOT EXISTS site_settings (key TEXT PRIMARY KEY, value TEXT, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP)'
        ).run();
    } catch (_) {}
}

function buildDefaultThemePayload() {
    return {
        activeThemeId: 'classic',
        themeSettings: {
            activeThemeId: 'classic',
            bannerEnabled: true,
            customBannerText: '',
            effectsEnabled: true
        },
        themeGreetings: {}
    };
}

function normalizeThemePayload(raw = {}) {
    const activeId = String(raw.activeThemeId || (raw.themeSettings && raw.themeSettings.activeThemeId) || 'classic').trim() || 'classic';
    const settingsObj = raw.themeSettings && typeof raw.themeSettings === 'object' ? raw.themeSettings : {};
    const greetingsObj = raw.themeGreetings && typeof raw.themeGreetings === 'object' ? raw.themeGreetings : {};
    return {
        activeThemeId: activeId,
        themeSettings: {
            activeThemeId: activeId,
            bannerEnabled: settingsObj.bannerEnabled !== false,
            customBannerText: typeof settingsObj.customBannerText === 'string' ? settingsObj.customBannerText : '',
            effectsEnabled: settingsObj.effectsEnabled !== false
        },
        themeGreetings: greetingsObj,
        updatedAt: raw.updatedAt || new Date().toISOString()
    };
}

/**
 * GET /api/themes
 * Retrieves global active seasonal theme, banner, greeting & ambient effect config
 */
router.get('/', async (req, res) => {
    setNoCache(res);
    try {
        await ensureSiteSettingsTable();
        let row = null;
        let source = 'default';

        if (isTursoAvailable()) {
            try {
                const tRows = await queryTurso('SELECT value, updated_at FROM site_settings WHERE key = ? LIMIT 1', [THEME_SETTINGS_KEY]);
                if (Array.isArray(tRows) && tRows[0] && tRows[0].value) {
                    row = tRows[0];
                    source = 'turso';
                }
            } catch (_) {}
        }

        if (!row) {
            try {
                const lRow = db.prepare('SELECT value, updated_at FROM site_settings WHERE key = ? LIMIT 1').get(THEME_SETTINGS_KEY);
                if (lRow && lRow.value) {
                    row = lRow;
                    source = 'sqlite';
                }
            } catch (_) {}
        }

        if (row && row.value) {
            try {
                const parsed = typeof row.value === 'string' ? JSON.parse(row.value) : row.value;
                return res.json({
                    success: true,
                    configured: true,
                    source,
                    data: normalizeThemePayload(parsed)
                });
            } catch (_) {}
        }

        return res.json({
            success: true,
            configured: false,
            source: isTursoAvailable() ? 'turso' : 'default',
            data: buildDefaultThemePayload()
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

async function handleSaveThemeConfig(req, res) {
    setNoCache(res);
    try {
        await ensureSiteSettingsTable();
        const payload = normalizeThemePayload(req.body || {});
        const valStr = JSON.stringify(payload);
        const nowIso = new Date().toISOString();

        try {
            db.prepare('INSERT OR REPLACE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)').run(THEME_SETTINGS_KEY, valStr, nowIso);
        } catch (e) {
            console.warn('SQLite site_settings save notice:', e.message);
        }

        if (isTursoAvailable()) {
            const tursoRes = await executeTurso(
                'INSERT OR REPLACE INTO site_settings (key, value, updated_at) VALUES (?, ?, ?)',
                [THEME_SETTINGS_KEY, valStr, nowIso]
            );
            if (!tursoRes) {
                return res.status(503).json({
                    success: false,
                    error: 'Could not save seasonal theme settings to Turso cloud database.'
                });
            }
        }

        return res.json({
            success: true,
            source: isTursoAvailable() ? 'turso' : 'sqlite',
            data: payload,
            message: 'Seasonal theme configuration saved across all devices.'
        });
    } catch (err) {
        return res.status(500).json({ success: false, error: err.message });
    }
}

router.post('/', handleSaveThemeConfig);
router.put('/', handleSaveThemeConfig);

module.exports = router;
