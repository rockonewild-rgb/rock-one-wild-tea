const crypto = require('crypto');

function isDataUri(val) {
    return typeof val === 'string' && val.trim().startsWith('data:image/');
}

function isMediaProxyUrl(val) {
    return typeof val === 'string' && val.trim().startsWith('/api/media/');
}

function getMediaHash(dataUri) {
    return crypto.createHash('sha1').update(String(dataUri || '')).digest('hex').slice(0, 12);
}

function parseDataUri(dataUri) {
    if (!isDataUri(dataUri)) return null;
    const trimmed = dataUri.trim();
    const commaIdx = trimmed.indexOf(',');
    if (commaIdx === -1) return null;
    const header = trimmed.slice(5, commaIdx); // after "data:"
    const semiIdx = header.indexOf(';');
    const mimeType = (semiIdx !== -1 ? header.slice(0, semiIdx) : header) || 'image/jpeg';
    const b64 = trimmed.slice(commaIdx + 1).replace(/\s+/g, '');
    try {
        const buffer = Buffer.from(b64, 'base64');
        if (!buffer || buffer.length === 0) return null;
        return { mimeType, buffer, hash: getMediaHash(trimmed) };
    } catch (_) {
        return null;
    }
}

function toMediaProxyUrl(source, id, slot, rawVal) {
    if (!isDataUri(rawVal)) return rawVal;
    const trimmed = rawVal.trim();
    const v = getMediaHash(trimmed);
    return `/api/media/${encodeURIComponent(String(source))}/${encodeURIComponent(String(id))}/${encodeURIComponent(String(slot))}?v=${v}`;
}

function dehydrateProductObject(prodObj, req) {
    if (!prodObj || (req && req.query && req.query.include_raw === '1')) {
        return prodObj;
    }
    const id = prodObj.id || 'prod';
    const slotByHash = new Map();

    const dehydrateSlot = (val, fallbackSlot) => {
        if (!isDataUri(val)) return val;
        const h = getMediaHash(val.trim());
        const slot = slotByHash.get(h) || fallbackSlot;
        slotByHash.set(h, slot);
        return toMediaProxyUrl('products', id, slot, val);
    };

    const next = { ...prodObj };
    next.image = dehydrateSlot(next.image, 'primary');

    if (Array.isArray(next.images)) {
        next.images = next.images.map((item, idx) => dehydrateSlot(item, `img_${idx}`));
    }
    if (Array.isArray(next.gallery)) {
        next.gallery = next.gallery.map((item, idx) => dehydrateSlot(item, `img_${idx}`));
    }
    if (next.brewing_guide && typeof next.brewing_guide === 'object' && Array.isArray(next.brewing_guide.images)) {
        next.brewing_guide = {
            ...next.brewing_guide,
            images: next.brewing_guide.images.map((item, idx) => dehydrateSlot(item, `img_${idx}`))
        };
    }
    return next;
}

function extractProductCandidateDataUris(row) {
    const candidates = [];
    if (!row) return candidates;
    if (isDataUri(row.image)) candidates.push(row.image);
    const bg = typeof row.brewing_guide === 'string'
        ? (() => { try { return JSON.parse(row.brewing_guide); } catch (_) { return {}; } })()
        : (row.brewing_guide || {});
    if (Array.isArray(bg.images)) {
        bg.images.forEach(img => {
            if (isDataUri(img)) candidates.push(img);
        });
    }
    if (Array.isArray(row.images)) {
        row.images.forEach(img => {
            if (isDataUri(img)) candidates.push(img);
        });
    }
    return candidates;
}

function rehydrateMediaValue(incomingVal, existingDataUris = [], fallbackVal = '') {
    if (!isMediaProxyUrl(incomingVal)) return incomingVal;
    const matchV = incomingVal.match(/[?&]v=([a-f0-9]+)/i);
    if (matchV && matchV[1]) {
        const targetHash = matchV[1].toLowerCase();
        const found = (existingDataUris || []).find(d => isDataUri(d) && getMediaHash(d.trim()).toLowerCase() === targetHash);
        if (found) return found;
    }
    if (isDataUri(fallbackVal)) return fallbackVal;
    const first = (existingDataUris || []).find(isDataUri);
    return first || incomingVal;
}

function setPrivateNoStoreHeaders(res) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');
}

function setPublicCacheHeaders(req, res, edgeSeconds = 120, swrSeconds = 600) {
    const q = (req && req.query) || {};
    if (q.fresh === '1' || q._t || q.include_raw === '1') {
        return setPrivateNoStoreHeaders(res);
    }
    res.removeHeader('Pragma');
    res.removeHeader('Expires');
    res.removeHeader('Surrogate-Control');
    res.setHeader('Cache-Control', `public, max-age=15, s-maxage=${edgeSeconds}, stale-while-revalidate=${swrSeconds}`);
    res.setHeader('CDN-Cache-Control', `public, s-maxage=${edgeSeconds}, stale-while-revalidate=${swrSeconds}`);
}

module.exports = {
    isDataUri,
    isMediaProxyUrl,
    getMediaHash,
    parseDataUri,
    toMediaProxyUrl,
    dehydrateProductObject,
    extractProductCandidateDataUris,
    rehydrateMediaValue,
    setPrivateNoStoreHeaders,
    setPublicCacheHeaders
};
