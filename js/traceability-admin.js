/**
 * Product Traceability & Batch QR Code Admin Desk
 * Renders Batch List View, 7-Section Composer Form, and Printable Packaging Label / QR Generator
 */
(function(global) {
    'use strict';

    function esc(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function compressImageFile(file, maxW = 1200, maxH = 900, quality = 0.8) {
        return new Promise((resolve, reject) => {
            if (!file) return reject(new Error('No file selected.'));
            if (file.size > 10 * 1024 * 1024) {
                return reject(new Error('Image file must be under 10 MB.'));
            }
            const reader = new FileReader();
            reader.onload = (e) => {
                const rawUrl = e.target.result;
                const img = new Image();
                img.onload = () => {
                    try {
                        let w = img.naturalWidth || img.width;
                        let h = img.naturalHeight || img.height;
                        if (w > maxW || h > maxH) {
                            const scale = Math.min(maxW / w, maxH / h);
                            w = Math.round(w * scale);
                            h = Math.round(h * scale);
                        }
                        const canvas = document.createElement('canvas');
                        canvas.width = w;
                        canvas.height = h;
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, w, h);
                        const compressed = canvas.toDataURL('image/jpeg', quality);
                        resolve(compressed && compressed.length < rawUrl.length ? compressed : rawUrl);
                    } catch (_) {
                        resolve(rawUrl);
                    }
                };
                img.onerror = () => resolve(rawUrl);
                img.src = rawUrl;
            };
            reader.onerror = () => reject(new Error('Failed to read image file.'));
            reader.readAsDataURL(file);
        });
    }

    function getDefaultBaseUrl() {
        const origin = (typeof window !== 'undefined' && window.location && window.location.origin)
            ? window.location.origin.replace(/\/+$/, '')
            : 'https://www.rockonewild.com';
        return origin;
    }

    function sanitizeSlugClient(val) {
        return String(val || '')
            .trim()
            .toUpperCase()
            .replace(/[^A-Z0-9_-]/g, '-')
            .replace(/-{2,}/g, '-')
            .replace(/^-+|-+$/g, '');
    }

    function renderSectionImageField({ idPrefix, label, value, alt }) {
        return `
            <div class="form-group" style="margin: 0.9rem 0 0 0;">
                <label class="form-label">${esc(label)}</label>
                <div style="display: flex; gap: 0.75rem; align-items: center; flex-wrap: wrap;">
                    <img id="${esc(idPrefix)}-preview" src="${esc(value)}" alt="${esc(alt)}" style="width: 96px; height: 64px; object-fit: cover; border-radius: 8px; border: 1.5px solid #d4af37; background: #faf8f5; flex-shrink: 0;">
                    <div style="flex: 1; min-width: 200px; display: flex; flex-direction: column; gap: 0.4rem;">
                        <div style="display: flex; gap: 0.45rem; flex-wrap: wrap;">
                            <input type="file" id="${esc(idPrefix)}-file" accept="image/*" style="display: none;">
                            <button type="button" id="${esc(idPrefix)}-upload-btn" class="btn btn-outline" style="font-size: 0.75rem; padding: 0.38rem 0.8rem; border-color: #b8860b; color: #855b05;">
                                📷 Upload Section Image
                            </button>
                        </div>
                        <input type="text" id="${esc(idPrefix)}-url" class="form-input" value="${esc(value)}" placeholder="Image URL or path (e.g. images/...)" style="font-size: 0.8rem;">
                    </div>
                </div>
            </div>
        `;
    }

    const TraceabilityAdmin = {
        state: {
            viewMode: 'list', // 'list' | 'form'
            editingBatchId: null,
            activeSection: 1,
            expandAllSections: false,
            qrDomainMode: 'current', // 'current' | 'prod' | 'custom'
            customBaseUrl: 'https://www.rockonewild.com',
            draftGardenImages: []
        },

        renderPanel(batches, products, store) {
            const defaults = store && store.getTraceabilityDefaults ? store.getTraceabilityDefaults() : {};
            const allBatches = Array.isArray(batches) ? batches : [];
            const allProds = Array.isArray(products) ? products : [];
            const activeCount = allBatches.filter(b => b && b.is_active_on_shop).length;
            const suggestedSlug = store && store.getSuggestedNextBatchNumber ? store.getSuggestedNextBatchNumber() : 'ROW-2026-001';

            const editingBatch = this.state.editingBatchId
                ? allBatches.find(b => String(b.id) === String(this.state.editingBatchId)) || null
                : null;

            const isForm = this.state.viewMode === 'form';
            const formVal = editingBatch || {
                id: '',
                batch_number: suggestedSlug,
                product_id: allProds[0] ? allProds[0].id : 'prod-rock-one-black-tea',
                is_active_on_shop: allBatches.length === 0,
                ...defaults,
                plucking_date: new Date().toISOString().split('T')[0],
                manufacturing_date: new Date().toISOString().split('T')[0],
                packing_date: new Date().toISOString().split('T')[0],
                best_before_date: new Date(Date.now() + 730 * 86400000).toISOString().split('T')[0]
            };

            if (isForm && (!Array.isArray(this.state.draftGardenImages) || this.state.draftGardenImages.length === 0)) {
                this.state.draftGardenImages = Array.isArray(formVal.garden_images) && formVal.garden_images.length > 0
                    ? [...formVal.garden_images]
                    : [...(defaults.garden_images || [])];
            }

            const baseUrl = this.state.qrDomainMode === 'prod'
                ? 'https://www.rockonewild.com'
                : (this.state.qrDomainMode === 'custom' ? (this.state.customBaseUrl || getDefaultBaseUrl()).replace(/\/+$/, '') : getDefaultBaseUrl());

            const activeSlug = sanitizeSlugClient(formVal.batch_number || suggestedSlug) || 'ROW-2026-001';
            const qrUrl = `${baseUrl}/traceability/${encodeURIComponent(activeSlug)}`;
            const previewSvgEndpoint = `/api/traceability/qr?format=svg&batch=${encodeURIComponent(activeSlug)}&baseUrl=${encodeURIComponent(baseUrl)}`;

            return `
                <div class="panel-card" style="margin-bottom: 0;" id="admin-traceability-panel">
                    <!-- Top Header -->
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 1rem; border-bottom: 1.5px solid #eee9e0; padding-bottom: 1.15rem;">
                        <div>
                            <div style="display: inline-flex; align-items: center; gap: 0.45rem; font-size: 0.7rem; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase; color: #96700a; margin-bottom: 0.25rem;">
                                <span>🌿</span> Farm-to-Cup Provenance &amp; Packaging QR Engine
                            </div>
                            <h3 class="panel-title" style="margin: 0 0 0.2rem 0;">Product Traceability &amp; Batch QR Registry</h3>
                            <p class="panel-desc" style="margin: 0;">Create unique production batch journeys, link QR codes to products, and export high-DPI packaging labels (${allBatches.length} batches &bull; ${activeCount} live on Shop Now).</p>
                        </div>
                        <div style="display: flex; gap: 0.6rem; flex-wrap: wrap;">
                            ${isForm ? `
                                <button type="button" id="trace-back-to-list-btn" class="btn btn-outline" style="border-color: #d1d5db; color: #374151; font-size: 0.82rem; font-weight: 700; padding: 0.6rem 1.1rem; border-radius: 9px;">
                                    &larr; Back to Batch List
                                </button>
                            ` : `
                                <button type="button" id="trace-create-new-btn" class="btn btn-primary" style="font-size: 0.84rem; font-weight: 700; padding: 0.65rem 1.25rem; border-radius: 9px; display: inline-flex; align-items: center; gap: 0.45rem;">
                                    <span>+ Create New Batch</span>
                                </button>
                            `}
                        </div>
                    </div>

                    ${!isForm ? `
                        <!-- VIEW 1: BATCH REGISTRY LIST VIEW -->
                        <div style="display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center; justify-content: space-between; margin-bottom: 1.15rem;">
                            <div style="display: flex; gap: 0.65rem; flex-wrap: wrap; flex: 1; min-width: 240px;">
                                <input type="text" id="trace-search-input" class="form-input" placeholder="Search by batch number or cultivar..." style="max-width: 300px; font-size: 0.85rem;">
                                <select id="trace-filter-product" class="form-input" style="max-width: 270px; font-size: 0.85rem;">
                                    <option value="all">All Store Products</option>
                                    ${allProds.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}
                                </select>
                            </div>
                        </div>

                        <div class="table-responsive" style="border: 1px solid #e8e4df; border-radius: 12px; overflow-x: auto; background: #ffffff;">
                            <table class="admin-table" id="traceability-batches-table" style="width: 100%; min-width: 780px;">
                                <thead>
                                    <tr>
                                        <th>Batch Number</th>
                                        <th>Linked Product</th>
                                        <th>Plucking Date</th>
                                        <th>Packing Date</th>
                                        <th style="text-align: center;">Active on Shop</th>
                                        <th style="text-align: right;">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${allBatches.length > 0 ? allBatches.map(b => `
                                        <tr class="trace-batch-row" data-batch="${esc((b.batch_number || '').toLowerCase())}" data-product="${esc(b.product_id)}" data-cultivar="${esc((b.tea_variety || '').toLowerCase())}">
                                            <td>
                                                <div style="font-weight: 800; color: #111827; font-size: 0.92rem; letter-spacing: 0.4px;">${esc(b.batch_number)}</div>
                                                <a href="/traceability/${encodeURIComponent(b.batch_number)}" target="_blank" rel="noopener noreferrer" style="font-size: 0.72rem; color: #96700a; text-decoration: underline;">
                                                    /traceability/${esc(b.batch_number)} &nearr;
                                                </a>
                                            </td>
                                            <td>
                                                <div style="font-weight: 600; color: #1f2937; font-size: 0.84rem;">${esc(b.product_name || b.product_id)}</div>
                                                <div style="font-size: 0.72rem; color: #6b7280;">${esc(b.net_weight || '50g')} &bull; ${esc(b.tea_variety || 'TRI 2025')}</div>
                                            </td>
                                            <td style="font-size: 0.84rem; color: #374151;">${esc(b.plucking_date || '—')}</td>
                                            <td style="font-size: 0.84rem; color: #374151;">${esc(b.packing_date || '—')}</td>
                                            <td style="text-align: center;">
                                                <label style="display: inline-flex; align-items: center; gap: 0.4rem; cursor: pointer; background: ${b.is_active_on_shop ? '#ecfdf5' : '#f3f4f6'}; border: 1px solid ${b.is_active_on_shop ? '#86efac' : '#d1d5db'}; padding: 0.28rem 0.65rem; border-radius: 999px;">
                                                    <input type="checkbox" class="trace-active-toggle" data-id="${esc(b.id)}" data-batch="${esc(b.batch_number)}" ${b.is_active_on_shop ? 'checked' : ''} style="accent-color: #15803d; cursor: pointer;">
                                                    <span style="font-size: 0.72rem; font-weight: 700; color: ${b.is_active_on_shop ? '#15803d' : '#6b7280'};">
                                                        ${b.is_active_on_shop ? 'Live QR' : 'Off'}
                                                    </span>
                                                </label>
                                            </td>
                                            <td style="text-align: right; white-space: nowrap;">
                                                <div style="display: inline-flex; gap: 0.4rem; align-items: center;">
                                                    <a href="/traceability/${encodeURIComponent(b.batch_number)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline" style="padding: 0.32rem 0.65rem; font-size: 0.74rem; border-color: #d1d5db; color: #111827; text-decoration: none;" title="Open Public Traceability Page">
                                                        View Page
                                                    </a>
                                                    <button type="button" class="btn btn-outline btn-trace-qr-modal" data-batch="${esc(b.batch_number)}" style="padding: 0.32rem 0.65rem; font-size: 0.74rem; border-color: #b8860b; color: #855b05; background: #fffdf7;" title="Preview & Download QR / Print Label">
                                                        Download QR
                                                    </button>
                                                    <button type="button" class="btn btn-outline btn-trace-edit" data-id="${esc(b.id)}" style="padding: 0.32rem 0.65rem; font-size: 0.74rem; border-color: #cbd5e1; color: #334155;">
                                                        Edit
                                                    </button>
                                                    <button type="button" class="btn btn-outline btn-trace-delete" data-id="${esc(b.id)}" data-batch="${esc(b.batch_number)}" style="padding: 0.32rem 0.62rem; font-size: 0.74rem; border-color: #fecaca; color: #b91c1c; background: #fef2f2;">
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    `).join('') : `
                                        <tr>
                                            <td colspan="6" style="text-align: center; padding: 2.5rem 1rem; color: #6b7280;">
                                                <div style="font-size: 1rem; font-weight: 700; color: #111827; margin-bottom: 0.35rem;">No Traceability Batches Created Yet</div>
                                                <p style="font-size: 0.84rem; margin: 0 0 1rem 0;">Create your first production batch to generate a farm-to-cup page and printable QR code.</p>
                                                <button type="button" id="trace-empty-create-btn" class="btn btn-primary" style="font-size: 0.82rem; padding: 0.55rem 1.15rem;">+ Create First Batch (${esc(suggestedSlug)})</button>
                                            </td>
                                        </tr>
                                    `}
                                </tbody>
                            </table>
                        </div>
                    ` : `
                        <!-- VIEW 2: CREATE / EDIT BATCH COMPOSER + LIVE QR LABEL PREVIEW -->
                        <div style="display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(300px, 0.9fr); gap: 1.5rem; align-items: start;" class="trace-composer-grid">
                            <!-- LEFT: 7-Section Form -->
                            <form id="traceability-batch-form" data-editing-id="${esc(editingBatch ? editingBatch.id : '')}" style="display: flex; flex-direction: column; gap: 1.15rem;">
                                <!-- Master Batch Metadata Card -->
                                <div style="background: #faf8f5; border: 1.5px solid #e6d5b2; border-radius: 14px; padding: 1.25rem;">
                                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.9rem; flex-wrap: wrap; gap: 0.5rem;">
                                        <strong style="font-size: 0.92rem; color: #111827;">${editingBatch ? `Editing Batch: ${esc(editingBatch.batch_number)}` : 'New Production Batch Details'}</strong>
                                        <button type="button" id="trace-prefill-defaults-btn" class="btn btn-outline" style="font-size: 0.72rem; padding: 0.3rem 0.7rem; border-color: #d4af37; color: #855b05;">
                                            ✨ Pre-fill Estate Defaults
                                        </button>
                                    </div>

                                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.95rem;">
                                        <div class="form-group" style="margin: 0;">
                                            <label class="form-label" for="trace-product-id">Linked Store Product *</label>
                                            <select id="trace-product-id" class="form-input" required>
                                                ${allProds.map(p => `<option value="${esc(p.id)}" ${String(formVal.product_id) === String(p.id) ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
                                            </select>
                                        </div>
                                        <div class="form-group" style="margin: 0;">
                                            <label class="form-label" for="trace-batch-number">Batch Number (URL Slug) *</label>
                                            <div style="display: flex; gap: 0.4rem;">
                                                <input type="text" id="trace-batch-number" class="form-input" value="${esc(formVal.batch_number)}" required placeholder="ROW-2026-001" style="font-weight: 700; text-transform: uppercase;">
                                                <button type="button" id="trace-suggest-slug-btn" class="btn btn-outline" style="white-space: nowrap; font-size: 0.74rem; padding: 0 0.7rem; border-color: #cbd5e1; color: #374151;" title="Auto-suggest next sequential batch number">Auto</button>
                                            </div>
                                            <span id="trace-slug-status" style="display: block; font-size: 0.72rem; margin-top: 0.25rem; color: #15803d; font-weight: 600;">Public URL: /traceability/${esc(activeSlug)}</span>
                                        </div>
                                    </div>

                                    <label style="display: flex; align-items: center; gap: 0.65rem; margin-top: 0.95rem; padding: 0.7rem 0.9rem; background: #ffffff; border: 1px solid #e5e0d5; border-radius: 10px; cursor: pointer;">
                                        <input type="checkbox" id="trace-is-active-shop" ${formVal.is_active_on_shop ? 'checked' : ''} style="width: 17px; height: 17px; accent-color: #15803d;">
                                        <div>
                                            <div style="font-size: 0.84rem; font-weight: 700; color: #111827;">Display this Batch QR on Shop Now Page</div>
                                            <div style="font-size: 0.73rem; color: #6b7280;">Automatically sets any other batch for the selected product to inactive so only one active QR appears on the storefront.</div>
                                        </div>
                                    </label>
                                </div>

                                <!-- 7-Section Tabs Bar -->
                                <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; flex-wrap: wrap;">
                                    <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;" id="trace-section-tabs">
                                        ${[
                                            { num: 1, label: '01. Tea Garden' },
                                            { num: 2, label: '02. Cultivation' },
                                            { num: 3, label: '03. Plucking' },
                                            { num: 4, label: '04. Harvest Weather' },
                                            { num: 5, label: '05. Manufacturing' },
                                            { num: 6, label: '06. Product Info' },
                                            { num: 7, label: '07. Our Family' }
                                        ].map(s => `
                                            <button type="button" class="trace-sec-tab-btn ${!this.state.expandAllSections && this.state.activeSection === s.num ? 'active' : ''}" data-sec="${s.num}" style="padding: 0.45rem 0.8rem; border-radius: 8px; font-size: 0.75rem; font-weight: 700; cursor: pointer; border: 1px solid ${this.state.activeSection === s.num ? '#96700a' : '#e5e0d5'}; background: ${this.state.activeSection === s.num ? '#96700a' : '#ffffff'}; color: ${this.state.activeSection === s.num ? '#ffffff' : '#4b5563'};">
                                                ${s.label}
                                            </button>
                                        `).join('')}
                                    </div>
                                    <label style="font-size: 0.74rem; font-weight: 600; color: #4b5563; display: inline-flex; align-items: center; gap: 0.35rem; cursor: pointer;">
                                        <input type="checkbox" id="trace-expand-all-toggle" ${this.state.expandAllSections ? 'checked' : ''} style="accent-color: #96700a;">
                                        Show All 7 Sections
                                    </label>
                                </div>

                                <!-- SECTION 01: OUR TEA GARDEN -->
                                <div class="trace-form-section composer-section-card" data-sec="1" style="display: ${this.state.expandAllSections || this.state.activeSection === 1 ? 'block' : 'none'};">
                                    <div class="composer-section-header">
                                        <h4 class="composer-section-title">🌿 01. Our Tea Garden</h4>
                                        <span class="composer-section-badge">Pre-filled Defaults</span>
                                    </div>
                                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.9rem; margin-bottom: 0.9rem;">
                                        <div class="form-group" style="margin: 0;">
                                            <label class="form-label" for="trace-estate-name">Estate Name</label>
                                            <input type="text" id="trace-estate-name" class="form-input" value="${esc(formVal.estate_name || defaults.estate_name)}">
                                        </div>
                                        <div class="form-group" style="margin: 0;">
                                            <label class="form-label" for="trace-region">Region</label>
                                            <input type="text" id="trace-region" class="form-input" value="${esc(formVal.region || defaults.region)}">
                                        </div>
                                    </div>
                                    <div class="form-group" style="margin-bottom: 0.9rem;">
                                        <label class="form-label" for="trace-gps">GPS Coordinates (Lat, Long or Google Maps Link)</label>
                                        <input type="text" id="trace-gps" class="form-input" value="${esc(formVal.gps_coordinates || defaults.gps_coordinates)}" placeholder="6.931839, 80.958369">
                                    </div>
                                    <div class="form-group" style="margin-bottom: 0.9rem;">
                                        <label class="form-label">Garden Photos (Multiple Upload or URL)</label>
                                        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; margin-bottom: 0.65rem;">
                                            <input type="file" id="trace-garden-file-input" accept="image/*" multiple style="display: none;">
                                            <button type="button" id="trace-garden-upload-btn" class="btn btn-outline" style="font-size: 0.78rem; padding: 0.45rem 0.9rem; border-color: #b8860b; color: #855b05;">
                                                📷 Upload Garden Photos
                                            </button>
                                            <input type="text" id="trace-garden-url-input" class="form-input" placeholder="Or paste image URL / path (e.g. images/1 (5).jpeg)" style="flex: 1; min-width: 190px; font-size: 0.82rem;">
                                            <button type="button" id="trace-garden-add-url-btn" class="btn btn-outline" style="font-size: 0.78rem; padding: 0.45rem 0.85rem;">Add</button>
                                        </div>
                                        <div id="trace-garden-thumbs" style="display: flex; gap: 0.6rem; flex-wrap: wrap;"></div>
                                    </div>
                                    <div class="form-group" style="margin: 0;">
                                        <label class="form-label" for="trace-forest-story">Forest Connection Story</label>
                                        <textarea id="trace-forest-story" class="form-input" rows="3">${esc(formVal.forest_connection_story || defaults.forest_connection_story)}</textarea>
                                    </div>
                                </div>

                                <!-- SECTION 02: TEA CULTIVATION -->
                                <div class="trace-form-section composer-section-card" data-sec="2" style="display: ${this.state.expandAllSections || this.state.activeSection === 2 ? 'block' : 'none'};">
                                    <div class="composer-section-header">
                                        <h4 class="composer-section-title">🌱 02. Tea Cultivation</h4>
                                    </div>
                                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.9rem; margin-bottom: 0.9rem;">
                                        <div class="form-group" style="margin: 0;">
                                            <label class="form-label" for="trace-cultivation-area">Cultivation Area</label>
                                            <input type="text" id="trace-cultivation-area" class="form-input" value="${esc(formVal.cultivation_area || defaults.cultivation_area)}">
                                        </div>
                                        <div class="form-group" style="margin: 0;">
                                            <label class="form-label" for="trace-tea-variety">Tea Variety / Cultivar</label>
                                            <input type="text" id="trace-tea-variety" class="form-input" value="${esc(formVal.tea_variety || defaults.tea_variety)}">
                                        </div>
                                    </div>
                                    <div class="form-group" style="margin-bottom: 0.9rem;">
                                        <label class="form-label" for="trace-cultivation-method">Cultivation Method</label>
                                        <textarea id="trace-cultivation-method" class="form-input" rows="2">${esc(formVal.cultivation_method || defaults.cultivation_method)}</textarea>
                                    </div>
                                    <div class="form-group" style="margin: 0;">
                                        <label class="form-label" for="trace-eco-practices">Eco-Friendly &amp; Natural Practices</label>
                                        <textarea id="trace-eco-practices" class="form-input" rows="2">${esc(formVal.eco_friendly_practices || defaults.eco_friendly_practices)}</textarea>
                                    </div>
                                    ${renderSectionImageField({
                                        idPrefix: 'trace-cultivation-img',
                                        label: 'Section 02 Matching Image (Tea Cultivation)',
                                        value: formVal.cultivation_image || defaults.cultivation_image || 'images/1 (1).jpeg',
                                        alt: 'Cultivation Section Preview'
                                    })}
                                </div>

                                <!-- SECTION 03: TEA PLUCKING -->
                                <div class="trace-form-section composer-section-card" data-sec="3" style="display: ${this.state.expandAllSections || this.state.activeSection === 3 ? 'block' : 'none'};">
                                    <div class="composer-section-header">
                                        <h4 class="composer-section-title">🍃 03. Tea Plucking</h4>
                                    </div>
                                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 0.9rem;">
                                        <div class="form-group" style="margin: 0;">
                                            <label class="form-label" for="trace-plucking-date">Plucking Date</label>
                                            <input type="date" id="trace-plucking-date" class="form-input" value="${esc(formVal.plucking_date || '')}">
                                        </div>
                                        <div class="form-group" style="margin: 0;">
                                            <label class="form-label" for="trace-harvested-qty">Harvested Quantity</label>
                                            <input type="text" id="trace-harvested-qty" class="form-input" value="${esc(formVal.harvested_quantity || defaults.harvested_quantity)}" placeholder="e.g. 45 kg green leaf">
                                        </div>
                                    </div>
                                    <div class="form-group" style="margin: 0.9rem 0 0 0;">
                                        <label class="form-label" for="trace-plucking-method">Plucking Method</label>
                                        <input type="text" id="trace-plucking-method" class="form-input" value="${esc(formVal.plucking_method || defaults.plucking_method)}">
                                    </div>
                                    ${renderSectionImageField({
                                        idPrefix: 'trace-plucking-img',
                                        label: 'Section 03 Matching Image (Tea Plucking)',
                                        value: formVal.plucking_image || defaults.plucking_image || 'images/1 (20).jpeg',
                                        alt: 'Plucking Section Preview'
                                    })}
                                </div>

                                <!-- SECTION 04: HARVEST DAY ENVIRONMENTAL RECORD -->
                                <div class="trace-form-section composer-section-card" data-sec="4" style="display: ${this.state.expandAllSections || this.state.activeSection === 4 ? 'block' : 'none'};">
                                    <div class="composer-section-header">
                                        <h4 class="composer-section-title">🌦️ 04. Harvest Day Environmental Record</h4>
                                        <span class="composer-section-badge">Nature &amp; Microclimate</span>
                                    </div>
                                    <p style="font-size: 0.8rem; color: #4b5563; line-height: 1.55; margin: 0 0 0.85rem 0; background: #f4f8f5; border-left: 3px solid #15803d; padding: 0.65rem 0.85rem; border-radius: 6px;">
                                        Discover the natural conditions of our wild forest tea garden on the day of harvest, including temperature, humidity, rainfall and surrounding environmental observations. <em>Every batch has its own story, shaped by nature.</em>
                                    </p>
                                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr)); gap: 0.85rem; margin-bottom: 0.9rem;">
                                        <div class="form-group" style="margin: 0;">
                                            <label class="form-label" for="trace-harvest-temp">🌡️ Temperature</label>
                                            <input type="text" id="trace-harvest-temp" class="form-input" value="${esc(formVal.harvest_temperature || defaults.harvest_temperature)}" placeholder="e.g. 21°C – 24°C (Cool Morning)">
                                        </div>
                                        <div class="form-group" style="margin: 0;">
                                            <label class="form-label" for="trace-harvest-humidity">💧 Humidity</label>
                                            <input type="text" id="trace-harvest-humidity" class="form-input" value="${esc(formVal.harvest_humidity || defaults.harvest_humidity)}" placeholder="e.g. 78% – 85% Relative Humidity">
                                        </div>
                                        <div class="form-group" style="margin: 0;">
                                            <label class="form-label" for="trace-harvest-rainfall">🌧️ Rainfall</label>
                                            <input type="text" id="trace-harvest-rainfall" class="form-input" value="${esc(formVal.harvest_rainfall || defaults.harvest_rainfall)}" placeholder="e.g. Light Overnight Dew • Dry Morning">
                                        </div>
                                    </div>
                                    <div class="form-group" style="margin: 0;">
                                        <label class="form-label" for="trace-harvest-observations">Surrounding Environmental Observations</label>
                                        <textarea id="trace-harvest-observations" class="form-input" rows="3" placeholder="Mist, wind, forest canopy atmosphere, wildlife...">${esc(formVal.harvest_environmental_observations || defaults.harvest_environmental_observations)}</textarea>
                                    </div>
                                    ${renderSectionImageField({
                                        idPrefix: 'trace-harvest-env-img',
                                        label: 'Section 04 Matching Image (Harvest Day Environment)',
                                        value: formVal.harvest_env_image || defaults.harvest_env_image || 'images/1 (7).jpeg',
                                        alt: 'Harvest Environment Preview'
                                    })}
                                </div>

                                <!-- SECTION 05: MANUFACTURING -->
                                <div class="trace-form-section composer-section-card" data-sec="5" style="display: ${this.state.expandAllSections || this.state.activeSection === 5 ? 'block' : 'none'};">
                                    <div class="composer-section-header">
                                        <h4 class="composer-section-title">🏭 05. Manufacturing</h4>
                                    </div>
                                    <div class="form-group" style="margin-bottom: 0.9rem;">
                                        <label class="form-label" for="trace-mfg-date">Manufacturing Date</label>
                                        <input type="date" id="trace-mfg-date" class="form-input" value="${esc(formVal.manufacturing_date || '')}">
                                    </div>
                                    <div class="form-group" style="margin-bottom: 0.9rem;">
                                        <label class="form-label" for="trace-mfg-overview">Manufacturing Process Overview</label>
                                        <textarea id="trace-mfg-overview" class="form-input" rows="2">${esc(formVal.manufacturing_process_overview || defaults.manufacturing_process_overview)}</textarea>
                                    </div>
                                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.85rem;">
                                        <div class="form-group" style="margin: 0;">
                                            <label class="form-label" for="trace-withering">1. Withering Details</label>
                                            <textarea id="trace-withering" class="form-input" rows="2">${esc(formVal.withering_details || defaults.withering_details)}</textarea>
                                        </div>
                                        <div class="form-group" style="margin: 0;">
                                            <label class="form-label" for="trace-hand-rolling">2. Hand Rolling Details</label>
                                            <textarea id="trace-hand-rolling" class="form-input" rows="2">${esc(formVal.hand_rolling_details || defaults.hand_rolling_details)}</textarea>
                                        </div>
                                        <div class="form-group" style="margin: 0;">
                                            <label class="form-label" for="trace-fermentation">3. Fermentation Details</label>
                                            <textarea id="trace-fermentation" class="form-input" rows="2">${esc(formVal.fermentation_details || defaults.fermentation_details)}</textarea>
                                        </div>
                                        <div class="form-group" style="margin: 0;">
                                            <label class="form-label" for="trace-drying">4. Drying Details</label>
                                            <textarea id="trace-drying" class="form-input" rows="2">${esc(formVal.drying_details || defaults.drying_details)}</textarea>
                                        </div>
                                    </div>
                                    ${renderSectionImageField({
                                        idPrefix: 'trace-mfg-img',
                                        label: 'Section 05 Matching Image (Manufacturing)',
                                        value: formVal.manufacturing_image || defaults.manufacturing_image || 'images/Tour/web/IMG_3816.HEIC.jpg',
                                        alt: 'Manufacturing Section Preview'
                                    })}
                                </div>

                                <!-- SECTION 06: PRODUCT INFORMATION -->
                                <div class="trace-form-section composer-section-card" data-sec="6" style="display: ${this.state.expandAllSections || this.state.activeSection === 6 ? 'block' : 'none'};">
                                    <div class="composer-section-header">
                                        <h4 class="composer-section-title">📦 06. Product Information</h4>
                                    </div>
                                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 0.9rem;">
                                        <div class="form-group" style="margin: 0;">
                                            <label class="form-label" for="trace-net-weight">Net Weight</label>
                                            <input type="text" id="trace-net-weight" class="form-input" value="${esc(formVal.net_weight || '50g')}" placeholder="50g">
                                        </div>
                                        <div class="form-group" style="margin: 0;">
                                            <label class="form-label" for="trace-packing-date">Packing Date</label>
                                            <input type="date" id="trace-packing-date" class="form-input" value="${esc(formVal.packing_date || '')}">
                                        </div>
                                        <div class="form-group" style="margin: 0;">
                                            <label class="form-label" for="trace-best-before">Best Before Date</label>
                                            <input type="date" id="trace-best-before" class="form-input" value="${esc(formVal.best_before_date || '')}">
                                        </div>
                                    </div>
                                    <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px dashed #e2e8f0;">
                                        <div style="font-size: 0.76rem; font-weight: 800; letter-spacing: 0.9px; text-transform: uppercase; color: #855b05; margin-bottom: 0.65rem;">Tasting Profile</div>
                                        <div style="display: grid; grid-template-columns: 1fr; gap: 0.75rem;">
                                            <div class="form-group" style="margin: 0;">
                                                <label class="form-label" for="trace-tasting-aroma">Aroma</label>
                                                <input type="text" id="trace-tasting-aroma" class="form-input" value="${esc(formVal.tasting_aroma || defaults.tasting_aroma || '')}" placeholder="Wintergreen opening into mint, oak and cedar, edged with honey.">
                                            </div>
                                            <div class="form-group" style="margin: 0;">
                                                <label class="form-label" for="trace-tasting-strength">Strength</label>
                                                <input type="text" id="trace-tasting-strength" class="form-input" value="${esc(formVal.tasting_strength || defaults.tasting_strength || '')}" placeholder="Balanced, with modest astringency and a light, snappy character.">
                                            </div>
                                            <div class="form-group" style="margin: 0;">
                                                <label class="form-label" for="trace-tasting-finish">Finish</label>
                                                <input type="text" id="trace-tasting-finish" class="form-input" value="${esc(formVal.tasting_finish || defaults.tasting_finish || '')}" placeholder="Elegant and rewarding, tapering swiftly on the palate.">
                                            </div>
                                        </div>
                                    </div>
                                    ${renderSectionImageField({
                                        idPrefix: 'trace-product-img',
                                        label: 'Section 06 Matching Image (Product Pack)',
                                        value: formVal.product_info_image || defaults.product_info_image || 'images/products/rock_one_black_tea_7.jpg',
                                        alt: 'Product Section Preview'
                                    })}
                                </div>

                                <!-- SECTION 07: OUR FAMILY -->
                                <div class="trace-form-section composer-section-card" data-sec="7" style="display: ${this.state.expandAllSections || this.state.activeSection === 7 ? 'block' : 'none'};">
                                    <div class="composer-section-header">
                                        <h4 class="composer-section-title">👨‍🌾 07. Our Family</h4>
                                        <span class="composer-section-badge">Pre-filled Story</span>
                                    </div>
                                    <div class="form-group" style="margin-bottom: 0.9rem;">
                                        <label class="form-label">Family Photo (Husband &amp; Wife / Estate Family)</label>
                                        <div style="display: flex; gap: 0.75rem; align-items: center; flex-wrap: wrap;">
                                            <img id="trace-family-photo-preview" src="${esc(formVal.family_photo_url || defaults.family_photo_url)}" alt="Family Photo Preview" style="width: 84px; height: 64px; object-fit: cover; border-radius: 8px; border: 1.5px solid #d4af37; background: #faf8f5;">
                                            <div style="flex: 1; min-width: 210px; display: flex; flex-direction: column; gap: 0.45rem;">
                                                <div style="display: flex; gap: 0.45rem; flex-wrap: wrap;">
                                                    <input type="file" id="trace-family-file-input" accept="image/*" style="display: none;">
                                                    <button type="button" id="trace-family-upload-btn" class="btn btn-outline" style="font-size: 0.76rem; padding: 0.4rem 0.85rem; border-color: #b8860b; color: #855b05;">
                                                        📷 Upload Family Photo
                                                    </button>
                                                </div>
                                                <input type="text" id="trace-family-photo-url" class="form-input" value="${esc(formVal.family_photo_url || defaults.family_photo_url)}" placeholder="Image URL or uploaded data URL" style="font-size: 0.8rem;">
                                            </div>
                                        </div>
                                    </div>
                                    <div class="form-group" style="margin-bottom: 0.9rem;">
                                        <label class="form-label" for="trace-producer-story">Producer Personal Note</label>
                                        <textarea id="trace-producer-story" class="form-input" rows="2">${esc(formVal.producer_story || defaults.producer_story)}</textarea>
                                    </div>
                                    <div class="form-group" style="margin: 0;">
                                        <label class="form-label" for="trace-family-story">Estate Family Story</label>
                                        <textarea id="trace-family-story" class="form-input" rows="3">${esc(formVal.estate_family_story || defaults.estate_family_story)}</textarea>
                                    </div>
                                </div>

                                <!-- Form Footer Buttons -->
                                <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap; padding-top: 0.75rem; border-top: 1.5px solid #eee9e0;">
                                    <div style="display: flex; gap: 0.45rem; flex-wrap: wrap;" id="trace-step-nav">
                                        <button type="button" id="trace-prev-sec-btn" class="btn btn-outline" style="font-size: 0.78rem; padding: 0.5rem 0.9rem; border-color: #d1d5db; color: #374151;">&larr; Prev Section</button>
                                        <button type="button" id="trace-next-sec-btn" class="btn btn-outline" style="font-size: 0.78rem; padding: 0.5rem 0.9rem; border-color: #d1d5db; color: #374151;">Next Section &rarr;</button>
                                    </div>
                                    <div style="display: flex; gap: 0.65rem; flex-wrap: wrap;">
                                        <button type="button" id="trace-cancel-form-btn" class="btn btn-outline" style="border-color: #d1d5db; color: #4b5563; padding: 0.65rem 1.25rem;">Cancel</button>
                                        <button type="submit" id="trace-save-submit-btn" class="btn btn-primary" style="padding: 0.65rem 1.65rem; font-weight: 700;">
                                            ${editingBatch ? 'Update Batch & QR' : 'Publish Traceability Batch'}
                                        </button>
                                    </div>
                                </div>
                            </form>

                            <!-- RIGHT STICKY: INSTANT QR GENERATOR & PRINTABLE PACKAGING LABEL PREVIEW -->
                            <div style="position: sticky; top: 88px; display: flex; flex-direction: column; gap: 1rem;">
                                <div style="background: #ffffff; border: 1.5px solid #e6d5b2; border-radius: 16px; padding: 1.25rem; box-shadow: 0 8px 24px rgba(0,0,0,0.05);">
                                    <div style="font-size: 0.7rem; font-weight: 800; letter-spacing: 1.4px; text-transform: uppercase; color: #96700a; margin-bottom: 0.35rem;">
                                        Instant QR Packaging Label Studio
                                    </div>
                                    <div style="display: flex; gap: 0.35rem; margin-bottom: 0.75rem; flex-wrap: wrap;">
                                        <button type="button" class="trace-domain-btn btn btn-outline" data-mode="current" style="font-size: 0.7rem; padding: 0.25rem 0.55rem; border-color: ${this.state.qrDomainMode === 'current' ? '#96700a' : '#d1d5db'}; background: ${this.state.qrDomainMode === 'current' ? '#fdf6e7' : '#ffffff'}; color: #111827;">
                                            Current Site URL
                                        </button>
                                        <button type="button" class="trace-domain-btn btn btn-outline" data-mode="prod" style="font-size: 0.7rem; padding: 0.25rem 0.55rem; border-color: ${this.state.qrDomainMode === 'prod' ? '#96700a' : '#d1d5db'}; background: ${this.state.qrDomainMode === 'prod' ? '#fdf6e7' : '#ffffff'}; color: #111827;">
                                            www.rockonewild.com
                                        </button>
                                    </div>
                                    <div id="trace-qr-target-url" style="font-size: 0.72rem; color: #4b5563; background: #faf8f5; border: 1px solid #ece6dc; padding: 0.4rem 0.6rem; border-radius: 7px; word-break: break-all; margin-bottom: 1rem;">
                                        ${esc(qrUrl)}
                                    </div>

                                    <!-- Printable Packaging Label Card -->
                                    <div id="trace-label-preview-card" style="background: linear-gradient(175deg, #fcfaf5 0%, #f5efe2 100%); border: 2px solid #b8860b; border-radius: 14px; padding: 1.35rem 1.1rem; text-align: center; box-shadow: inset 0 0 0 1px rgba(184, 134, 11, 0.25);">
                                        <div style="font-size: 0.76rem; font-weight: 800; letter-spacing: 1.4px; color: #0b2416; text-transform: uppercase;">
                                            SCAN TO DISCOVER YOUR TEA JOURNEY
                                        </div>
                                        <div style="font-family: var(--font-serif); font-style: italic; font-size: 0.88rem; color: #6b5314; margin: 0.25rem 0 0.85rem 0;">
                                            From our wild forest tea garden to your cup.
                                        </div>
                                        <div id="trace-qr-preview-box" style="width: 190px; height: 190px; margin: 0 auto 0.65rem auto; background: #ffffff; border: 1.5px solid #e5d4a6; border-radius: 12px; padding: 0.55rem; display: flex; align-items: center; justify-content: center;">
                                            <img id="trace-qr-preview-img" src="${esc(previewSvgEndpoint)}" alt="Batch QR Code" style="width: 100%; height: 100%; display: block;">
                                        </div>
                                        <div id="trace-label-batch-pill" style="display: inline-block; background: #0b2416; color: #f3d98b; font-size: 0.72rem; font-weight: 800; letter-spacing: 1px; padding: 0.22rem 0.75rem; border-radius: 999px; margin-bottom: 0.65rem;">
                                            BATCH ${esc(activeSlug)}
                                        </div>
                                        <div style="font-family: var(--font-serif); font-size: 0.92rem; font-weight: 700; color: #111827; letter-spacing: 0.5px;">
                                            Know Your Tea. Know Its Origin.
                                        </div>
                                    </div>

                                    <!-- Download Actions -->
                                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 0.5rem; margin-top: 1rem;">
                                        <button type="button" id="trace-dl-png-btn" class="btn btn-primary" style="font-size: 0.75rem; padding: 0.58rem 0.6rem; font-weight: 700;">
                                            ⬇ QR PNG (Print)
                                        </button>
                                        <button type="button" id="trace-dl-svg-btn" class="btn btn-outline" style="font-size: 0.75rem; padding: 0.58rem 0.6rem; border-color: #96700a; color: #855b05; font-weight: 700;">
                                            ⬇ QR SVG (Vector)
                                        </button>
                                    </div>
                                    <button type="button" id="trace-dl-label-btn" class="btn btn-outline" style="width: 100%; margin-top: 0.5rem; font-size: 0.76rem; padding: 0.58rem; border-color: #14532d; color: #14532d; background: #f0fdf4; font-weight: 700;">
                                        🏷️ Download Printable Packaging Label (PNG)
                                    </button>
                                    <a id="trace-preview-public-link" href="/traceability/${encodeURIComponent(activeSlug)}" target="_blank" rel="noopener noreferrer" style="display: block; text-align: center; margin-top: 0.65rem; font-size: 0.76rem; font-weight: 700; color: #96700a; text-decoration: underline;">
                                        Open Public Traceability Page &nearr;
                                    </a>
                                </div>
                            </div>
                        </div>
                    `}
                </div>
            `;
        },

        async downloadPrintableLabelPng(batchSlug, baseUrl) {
            const slug = sanitizeSlugClient(batchSlug) || 'ROW-2026-001';
            const cleanBase = (baseUrl || getDefaultBaseUrl()).replace(/\/+$/, '');
            const qrRes = await window.TeaFactoryAPI.fetchBatchQrPreview(slug, cleanBase);
            if (!qrRes || !qrRes.dataUrl) {
                throw new Error('Could not render QR image for packaging label.');
            }

            const qrImg = await new Promise((resolve, reject) => {
                const img = new Image();
                img.onload = () => resolve(img);
                img.onerror = reject;
                img.src = qrRes.dataUrl;
            });

            const canvas = document.createElement('canvas');
            canvas.width = 1200;
            canvas.height = 1520;
            const ctx = canvas.getContext('2d');

            // Luxury cream label background
            ctx.fillStyle = '#fcf9f2';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Outer gold frame
            ctx.strokeStyle = '#b8860b';
            ctx.lineWidth = 14;
            ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

            ctx.strokeStyle = 'rgba(184, 134, 11, 0.35)';
            ctx.lineWidth = 4;
            ctx.strokeRect(58, 58, canvas.width - 116, canvas.height - 116);

            // Top text
            ctx.fillStyle = '#0b2416';
            ctx.textAlign = 'center';
            ctx.font = 'bold 42px "Plus Jakarta Sans", Arial, sans-serif';
            ctx.fillText('SCAN TO DISCOVER YOUR TEA JOURNEY', 600, 175);

            // Subtext
            ctx.fillStyle = '#6b5314';
            ctx.font = 'italic 36px Georgia, serif';
            ctx.fillText('From our wild forest tea garden to your cup.', 600, 240);

            // QR container
            const qrSize = 760;
            const qrX = (1200 - qrSize) / 2;
            const qrY = 305;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(qrX - 24, qrY - 24, qrSize + 48, qrSize + 48);
            ctx.strokeStyle = '#d4af37';
            ctx.lineWidth = 4;
            ctx.strokeRect(qrX - 24, qrY - 24, qrSize + 48, qrSize + 48);
            ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

            // Batch pill
            ctx.fillStyle = '#0b2416';
            const pillW = 420;
            const pillH = 66;
            const pillX = (1200 - pillW) / 2;
            const pillY = 1130;
            ctx.fillRect(pillX, pillY, pillW, pillH);
            ctx.fillStyle = '#f3d98b';
            ctx.font = 'bold 34px "Plus Jakarta Sans", Arial, sans-serif';
            ctx.fillText(`BATCH ${slug}`, 600, pillY + 45);

            // Bottom text
            ctx.fillStyle = '#111827';
            ctx.font = 'bold 44px Georgia, serif';
            ctx.fillText('Know Your Tea. Know Its Origin.', 600, 1315);

            ctx.fillStyle = '#7a5a06';
            ctx.font = '600 24px "Plus Jakarta Sans", Arial, sans-serif';
            ctx.fillText('ROCK ONE WILD TEA • UVA MEDIUM, SRI LANKA', 600, 1385);

            const link = document.createElement('a');
            link.href = canvas.toDataURL('image/png');
            link.download = `RockOne-Label-${slug}.png`;
            document.body.appendChild(link);
            link.click();
            link.remove();
        },

        showQuickQrModal(batchSlug, showToast) {
            const slug = sanitizeSlugClient(batchSlug) || 'ROW-2026-001';
            const existing = document.getElementById('trace-quick-qr-modal');
            if (existing) existing.remove();

            let domainMode = this.state.qrDomainMode || 'current';
            const getBase = () => domainMode === 'prod' ? 'https://www.rockonewild.com' : getDefaultBaseUrl();

            const modal = document.createElement('div');
            modal.id = 'trace-quick-qr-modal';
            modal.style.cssText = 'position:fixed; inset:0; z-index:100220; background:rgba(4,14,8,0.82); backdrop-filter:blur(8px); display:flex; align-items:center; justify-content:center; padding:1.25rem;';
            modal.innerHTML = `
                <div style="background:#ffffff; border:1.5px solid #d4af37; border-radius:18px; width:min(460px, 95vw); padding:1.5rem; position:relative; box-shadow:0 24px 60px rgba(0,0,0,0.4);">
                    <button type="button" id="trace-qrm-close" style="position:absolute; top:14px; right:14px; width:34px; height:34px; border-radius:50%; border:1px solid #e5e0d5; background:#faf8f5; font-size:1.2rem; cursor:pointer; color:#374151;">&times;</button>
                    <div style="font-size:0.7rem; font-weight:800; letter-spacing:1.4px; text-transform:uppercase; color:#96700a; margin-bottom:0.35rem;">Packaging QR &amp; Label Export</div>
                    <h4 style="margin:0 0 0.75rem 0; font-family:var(--font-serif); font-size:1.35rem; color:#111827;">Batch ${esc(slug)}</h4>
                    <div style="display:flex; gap:0.4rem; flex-wrap:wrap; margin-bottom:0.75rem;">
                        <button type="button" class="qrm-dom-btn btn btn-outline" data-mode="current" style="font-size:0.72rem; padding:0.28rem 0.65rem;">Current Site URL</button>
                        <button type="button" class="qrm-dom-btn btn btn-outline" data-mode="prod" style="font-size:0.72rem; padding:0.28rem 0.65rem;">www.rockonewild.com</button>
                    </div>
                    <div style="background:linear-gradient(175deg,#fcfaf5 0%,#f5efe2 100%); border:2px solid #b8860b; border-radius:14px; padding:1.2rem; text-align:center;">
                        <div style="font-size:0.74rem; font-weight:800; letter-spacing:1.3px; color:#0b2416;">SCAN TO DISCOVER YOUR TEA JOURNEY</div>
                        <div style="font-family:var(--font-serif); font-style:italic; font-size:0.86rem; color:#6b5314; margin:0.25rem 0 0.75rem 0;">From our wild forest tea garden to your cup.</div>
                        <div style="width:185px; height:185px; margin:0 auto 0.6rem auto; background:#fff; border:1px solid #e5d4a6; border-radius:10px; padding:0.5rem;">
                            <img id="trace-qrm-img" src="/api/traceability/qr?format=svg&batch=${encodeURIComponent(slug)}&baseUrl=${encodeURIComponent(getBase())}" alt="Batch QR" style="width:100%; height:100%; display:block;">
                        </div>
                        <div style="display:inline-block; background:#0b2416; color:#f3d98b; font-size:0.72rem; font-weight:800; padding:0.2rem 0.7rem; border-radius:999px; margin-bottom:0.5rem;">BATCH ${esc(slug)}</div>
                        <div style="font-family:var(--font-serif); font-size:0.9rem; font-weight:700; color:#111827;">Know Your Tea. Know Its Origin.</div>
                    </div>
                    <div id="trace-qrm-url" style="font-size:0.72rem; color:#4b5563; margin:0.75rem 0; word-break:break-all; text-align:center;">${esc(getBase())}/traceability/${esc(slug)}</div>
                    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(120px, 1fr)); gap:0.5rem;">
                        <a id="trace-qrm-dl-png" href="/api/traceability/${encodeURIComponent(slug)}/qr.png?download=1&baseUrl=${encodeURIComponent(getBase())}" download="QR-${esc(slug)}.png" class="btn btn-primary" style="text-align:center; text-decoration:none; font-size:0.76rem; padding:0.58rem;">⬇ QR PNG</a>
                        <a id="trace-qrm-dl-svg" href="/api/traceability/${encodeURIComponent(slug)}/qr.svg?download=1&baseUrl=${encodeURIComponent(getBase())}" download="QR-${esc(slug)}.svg" class="btn btn-outline" style="text-align:center; text-decoration:none; font-size:0.76rem; padding:0.58rem; border-color:#96700a; color:#855b05;">⬇ QR SVG</a>
                    </div>
                    <button type="button" id="trace-qrm-dl-label" class="btn btn-outline" style="width:100%; margin-top:0.5rem; font-size:0.76rem; padding:0.58rem; border-color:#14532d; color:#14532d; background:#f0fdf4; font-weight:700;">🏷️ Download Printable Packaging Label (PNG)</button>
                </div>
            `;
            document.body.appendChild(modal);

            const updateUrls = () => {
                const base = getBase();
                const urlText = `${base}/traceability/${slug}`;
                modal.querySelector('#trace-qrm-img').src = `/api/traceability/qr?format=svg&batch=${encodeURIComponent(slug)}&baseUrl=${encodeURIComponent(base)}`;
                modal.querySelector('#trace-qrm-url').textContent = urlText;
                modal.querySelector('#trace-qrm-dl-png').href = `/api/traceability/${encodeURIComponent(slug)}/qr.png?download=1&baseUrl=${encodeURIComponent(base)}`;
                modal.querySelector('#trace-qrm-dl-svg').href = `/api/traceability/${encodeURIComponent(slug)}/qr.svg?download=1&baseUrl=${encodeURIComponent(base)}`;
                modal.querySelectorAll('.qrm-dom-btn').forEach(b => {
                    const active = b.getAttribute('data-mode') === domainMode;
                    b.style.borderColor = active ? '#96700a' : '#d1d5db';
                    b.style.background = active ? '#fdf6e7' : '#ffffff';
                });
            };
            updateUrls();

            modal.querySelectorAll('.qrm-dom-btn').forEach(b => {
                b.addEventListener('click', () => {
                    domainMode = b.getAttribute('data-mode');
                    updateUrls();
                });
            });
            modal.querySelector('#trace-qrm-close').addEventListener('click', () => modal.remove());
            modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
            modal.querySelector('#trace-qrm-dl-label').addEventListener('click', async () => {
                try {
                    await this.downloadPrintableLabelPng(slug, getBase());
                    if (showToast) showToast('Label Ready', `Downloaded printable packaging label for ${slug}.`, 'success');
                } catch (err) {
                    if (showToast) showToast('Export Failed', err.message, 'error');
                }
            });
        },

        bindEvents({ showToast, showDeleteConfirmModal, onRefreshAdmin }) {
            const panel = document.getElementById('admin-traceability-panel');
            if (!panel) return;
            const store = window.TeaFactoryStore;
            const self = this;

            // List view actions
            const createNewBtn = document.getElementById('trace-create-new-btn') || document.getElementById('trace-empty-create-btn');
            document.querySelectorAll('#trace-create-new-btn, #trace-empty-create-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    self.state.viewMode = 'form';
                    self.state.editingBatchId = null;
                    self.state.activeSection = 1;
                    self.state.draftGardenImages = [...(store.getTraceabilityDefaults().garden_images || [])];
                    onRefreshAdmin();
                });
            });

            document.getElementById('trace-back-to-list-btn')?.addEventListener('click', () => {
                self.state.viewMode = 'list';
                self.state.editingBatchId = null;
                onRefreshAdmin();
            });
            document.getElementById('trace-cancel-form-btn')?.addEventListener('click', () => {
                self.state.viewMode = 'list';
                self.state.editingBatchId = null;
                onRefreshAdmin();
            });

            // Search & filter in List view
            const searchInput = document.getElementById('trace-search-input');
            const filterSelect = document.getElementById('trace-filter-product');
            const applyFilter = () => {
                const q = (searchInput?.value || '').trim().toLowerCase();
                const pid = filterSelect?.value || 'all';
                panel.querySelectorAll('.trace-batch-row').forEach(row => {
                    const b = row.getAttribute('data-batch') || '';
                    const p = row.getAttribute('data-product') || '';
                    const c = row.getAttribute('data-cultivar') || '';
                    const matchQ = !q || b.includes(q) || c.includes(q);
                    const matchP = pid === 'all' || p === pid;
                    row.style.display = (matchQ && matchP) ? '' : 'none';
                });
            };
            searchInput?.addEventListener('input', applyFilter);
            filterSelect?.addEventListener('change', applyFilter);

            // Toggle Active on Shop
            panel.querySelectorAll('.trace-active-toggle').forEach(chk => {
                chk.addEventListener('change', async () => {
                    const id = chk.getAttribute('data-id');
                    const batchSlug = chk.getAttribute('data-batch');
                    const makeActive = chk.checked;
                    chk.disabled = true;
                    const res = await store.setTraceabilityBatchActive(id, makeActive);
                    chk.disabled = false;
                    if (res && res.success) {
                        if (showToast) showToast('Shop QR Updated', res.message || `Updated ${batchSlug}.`, 'success');
                        onRefreshAdmin();
                    } else {
                        chk.checked = !makeActive;
                        if (showToast) showToast('Update Failed', (res && res.error) || 'Could not update active status.', 'error');
                    }
                });
            });

            // Edit batch button
            panel.querySelectorAll('.btn-trace-edit').forEach(btn => {
                btn.addEventListener('click', () => {
                    const id = btn.getAttribute('data-id');
                    const found = store.getTraceabilityBatches().find(b => String(b.id) === String(id));
                    self.state.viewMode = 'form';
                    self.state.editingBatchId = id;
                    self.state.activeSection = 1;
                    self.state.draftGardenImages = found && Array.isArray(found.garden_images) ? [...found.garden_images] : [];
                    onRefreshAdmin();
                });
            });

            // Quick QR modal button
            panel.querySelectorAll('.btn-trace-qr-modal').forEach(btn => {
                btn.addEventListener('click', () => {
                    self.showQuickQrModal(btn.getAttribute('data-batch'), showToast);
                });
            });

            // Delete batch button
            panel.querySelectorAll('.btn-trace-delete').forEach(btn => {
                btn.addEventListener('click', () => {
                    const id = btn.getAttribute('data-id');
                    const slug = btn.getAttribute('data-batch');
                    showDeleteConfirmModal({
                        title: 'Delete Traceability Batch',
                        subtitle: 'Product Traceability Registry',
                        itemName: slug,
                        message: `Delete traceability batch "${slug}"? Existing printed QR codes for this batch will display a fallback page.`,
                        confirmText: 'Delete Batch',
                        onConfirm: async () => {
                            const res = await store.deleteTraceabilityBatch(id);
                            if (res && res.success) {
                                if (showToast) showToast('Batch Deleted', `Batch ${slug} removed.`, 'success');
                                onRefreshAdmin();
                            } else if (showToast) {
                                showToast('Delete Failed', (res && res.error) || 'Could not delete batch.', 'error');
                            }
                        }
                    });
                });
            });

            // Form View bindings
            const form = document.getElementById('traceability-batch-form');
            if (!form) return;

            const batchInput = document.getElementById('trace-batch-number');
            const productSelect = document.getElementById('trace-product-id');
            const qrImg = document.getElementById('trace-qr-preview-img');
            const qrUrlBox = document.getElementById('trace-qr-target-url');
            const labelPill = document.getElementById('trace-label-batch-pill');
            const slugStatus = document.getElementById('trace-slug-status');
            const publicLink = document.getElementById('trace-preview-public-link');

            const getActiveBaseUrl = () => self.state.qrDomainMode === 'prod' ? 'https://www.rockonewild.com' : getDefaultBaseUrl();

            const refreshLiveQrPreview = () => {
                const rawVal = batchInput ? batchInput.value : '';
                const slug = sanitizeSlugClient(rawVal) || 'ROW-2026-001';
                const base = getActiveBaseUrl();
                const fullUrl = `${base}/traceability/${slug}`;
                if (qrUrlBox) qrUrlBox.textContent = fullUrl;
                if (labelPill) labelPill.textContent = `BATCH ${slug}`;
                if (publicLink) publicLink.href = `/traceability/${encodeURIComponent(slug)}`;
                if (qrImg) qrImg.src = `/api/traceability/qr?format=svg&batch=${encodeURIComponent(slug)}&baseUrl=${encodeURIComponent(base)}`;

                const editingId = form.getAttribute('data-editing-id');
                const dup = store.getTraceabilityBatches().find(b => sanitizeSlugClient(b.batch_number) === slug && String(b.id) !== String(editingId));
                if (slugStatus) {
                    if (dup) {
                        slugStatus.style.color = '#b91c1c';
                        slugStatus.textContent = `⚠️ Batch "${slug}" already exists — choose a unique code.`;
                    } else {
                        slugStatus.style.color = '#15803d';
                        slugStatus.textContent = `✓ Public URL: /traceability/${slug}`;
                    }
                }
            };

            let qrTimer = null;
            batchInput?.addEventListener('input', () => {
                clearTimeout(qrTimer);
                qrTimer = setTimeout(refreshLiveQrPreview, 180);
            });

            document.getElementById('trace-suggest-slug-btn')?.addEventListener('click', async () => {
                const nextApi = typeof window.TeaFactoryAPI?.fetchNextBatchNumber === 'function'
                    ? await window.TeaFactoryAPI.fetchNextBatchNumber()
                    : null;
                if (batchInput) {
                    batchInput.value = nextApi || store.getSuggestedNextBatchNumber();
                    refreshLiveQrPreview();
                }
            });

            // Sync Net Weight when product changes (if still default)
            productSelect?.addEventListener('change', () => {
                const prod = (store.getProducts() || []).find(p => String(p.id) === String(productSelect.value));
                const weightEl = document.getElementById('trace-net-weight');
                if (prod && prod.weight && weightEl && (!weightEl.value || weightEl.value === '50g')) {
                    weightEl.value = String(prod.weight).replace(/\s*Pack$/i, '').trim() || '50g';
                }
            });

            // Domain toggle for QR preview & downloads
            panel.querySelectorAll('.trace-domain-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    self.state.qrDomainMode = btn.getAttribute('data-mode') || 'current';
                    panel.querySelectorAll('.trace-domain-btn').forEach(b => {
                        const act = b.getAttribute('data-mode') === self.state.qrDomainMode;
                        b.style.borderColor = act ? '#96700a' : '#d1d5db';
                        b.style.background = act ? '#fdf6e7' : '#ffffff';
                    });
                    refreshLiveQrPreview();
                });
            });

            // Instant QR downloads
            document.getElementById('trace-dl-png-btn')?.addEventListener('click', () => {
                const slug = sanitizeSlugClient(batchInput?.value) || 'ROW-2026-001';
                const base = getActiveBaseUrl();
                const a = document.createElement('a');
                a.href = `/api/traceability/qr?format=png&download=1&batch=${encodeURIComponent(slug)}&baseUrl=${encodeURIComponent(base)}`;
                a.download = `QR-${slug}.png`;
                document.body.appendChild(a);
                a.click();
                a.remove();
            });

            document.getElementById('trace-dl-svg-btn')?.addEventListener('click', () => {
                const slug = sanitizeSlugClient(batchInput?.value) || 'ROW-2026-001';
                const base = getActiveBaseUrl();
                const a = document.createElement('a');
                a.href = `/api/traceability/qr?format=svg&download=1&batch=${encodeURIComponent(slug)}&baseUrl=${encodeURIComponent(base)}`;
                a.download = `QR-${slug}.svg`;
                document.body.appendChild(a);
                a.click();
                a.remove();
            });

            document.getElementById('trace-dl-label-btn')?.addEventListener('click', async () => {
                const slug = sanitizeSlugClient(batchInput?.value) || 'ROW-2026-001';
                try {
                    await self.downloadPrintableLabelPng(slug, getActiveBaseUrl());
                    if (showToast) showToast('Label Exported', `Printable packaging label for ${slug} downloaded.`, 'success');
                } catch (err) {
                    if (showToast) showToast('Export Error', err.message, 'error');
                }
            });

            // Section switching & expand all
            const updateSectionVisibility = () => {
                const showAll = Boolean(self.state.expandAllSections);
                form.querySelectorAll('.trace-form-section').forEach(secEl => {
                    const num = Number(secEl.getAttribute('data-sec'));
                    secEl.style.display = (showAll || num === self.state.activeSection) ? 'block' : 'none';
                });
                form.querySelectorAll('.trace-sec-tab-btn').forEach(tabBtn => {
                    const num = Number(tabBtn.getAttribute('data-sec'));
                    const isAct = !showAll && num === self.state.activeSection;
                    tabBtn.style.borderColor = isAct ? '#96700a' : '#e5e0d5';
                    tabBtn.style.background = isAct ? '#96700a' : '#ffffff';
                    tabBtn.style.color = isAct ? '#ffffff' : '#4b5563';
                });
            };

            form.querySelectorAll('.trace-sec-tab-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    self.state.expandAllSections = false;
                    const chk = document.getElementById('trace-expand-all-toggle');
                    if (chk) chk.checked = false;
                    self.state.activeSection = Number(btn.getAttribute('data-sec')) || 1;
                    updateSectionVisibility();
                });
            });

            document.getElementById('trace-expand-all-toggle')?.addEventListener('change', (e) => {
                self.state.expandAllSections = e.target.checked;
                updateSectionVisibility();
            });

            document.getElementById('trace-prev-sec-btn')?.addEventListener('click', () => {
                self.state.expandAllSections = false;
                self.state.activeSection = Math.max(1, self.state.activeSection - 1);
                updateSectionVisibility();
            });

            document.getElementById('trace-next-sec-btn')?.addEventListener('click', () => {
                self.state.expandAllSections = false;
                self.state.activeSection = Math.min(7, self.state.activeSection + 1);
                updateSectionVisibility();
            });

            // Pre-fill Static Estate Defaults
            document.getElementById('trace-prefill-defaults-btn')?.addEventListener('click', () => {
                const defs = store.getTraceabilityDefaults();
                const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
                const setImg = (idPrefix, v) => {
                    setVal(`${idPrefix}-url`, v);
                    const prev = document.getElementById(`${idPrefix}-preview`);
                    if (prev && v) prev.src = v;
                };
                setVal('trace-estate-name', defs.estate_name);
                setVal('trace-region', defs.region);
                setVal('trace-gps', defs.gps_coordinates);
                setVal('trace-forest-story', defs.forest_connection_story);
                setVal('trace-cultivation-area', defs.cultivation_area);
                setVal('trace-tea-variety', defs.tea_variety);
                setVal('trace-cultivation-method', defs.cultivation_method);
                setVal('trace-eco-practices', defs.eco_friendly_practices);
                setImg('trace-cultivation-img', defs.cultivation_image);
                setVal('trace-plucking-method', defs.plucking_method);
                setVal('trace-harvested-qty', defs.harvested_quantity);
                setImg('trace-plucking-img', defs.plucking_image);
                setVal('trace-harvest-temp', defs.harvest_temperature);
                setVal('trace-harvest-humidity', defs.harvest_humidity);
                setVal('trace-harvest-rainfall', defs.harvest_rainfall);
                setVal('trace-harvest-observations', defs.harvest_environmental_observations);
                setImg('trace-harvest-env-img', defs.harvest_env_image);
                setVal('trace-mfg-overview', defs.manufacturing_process_overview);
                setVal('trace-withering', defs.withering_details);
                setVal('trace-hand-rolling', defs.hand_rolling_details);
                setVal('trace-fermentation', defs.fermentation_details);
                setVal('trace-drying', defs.drying_details);
                setImg('trace-mfg-img', defs.manufacturing_image);
                setImg('trace-product-img', defs.product_info_image);
                setVal('trace-tasting-aroma', defs.tasting_aroma);
                setVal('trace-tasting-strength', defs.tasting_strength);
                setVal('trace-tasting-finish', defs.tasting_finish);
                setVal('trace-producer-story', defs.producer_story);
                setVal('trace-family-photo-url', defs.family_photo_url);
                setVal('trace-family-story', defs.estate_family_story);
                const famPrev = document.getElementById('trace-family-photo-preview');
                if (famPrev) famPrev.src = defs.family_photo_url;
                self.state.draftGardenImages = [...(defs.garden_images || [])];
                renderGardenThumbs();
                if (showToast) showToast('Defaults Loaded', 'Pre-filled static Rock One Wild Tea estate details.', 'info');
            });

            // Garden multi-photo management
            const gardenThumbsEl = document.getElementById('trace-garden-thumbs');
            const renderGardenThumbs = () => {
                if (!gardenThumbsEl) return;
                const imgs = Array.isArray(self.state.draftGardenImages) ? self.state.draftGardenImages : [];
                gardenThumbsEl.innerHTML = imgs.map((src, i) => `
                    <div style="position:relative; width:82px; height:64px; border-radius:8px; overflow:hidden; border:1px solid #d4af37; background:#faf8f5;">
                        <img src="${esc(src)}" alt="Garden ${i + 1}" style="width:100%; height:100%; object-fit:cover; display:block;">
                        <button type="button" class="trace-rm-garden-img" data-idx="${i}" style="position:absolute; top:2px; right:2px; width:20px; height:20px; border-radius:50%; background:rgba(185,28,28,0.9); color:#fff; border:none; font-size:0.7rem; cursor:pointer; line-height:1;">&times;</button>
                    </div>
                `).join('');
                gardenThumbsEl.querySelectorAll('.trace-rm-garden-img').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const idx = parseInt(btn.getAttribute('data-idx'), 10);
                        self.state.draftGardenImages.splice(idx, 1);
                        renderGardenThumbs();
                    });
                });
            };
            renderGardenThumbs();

            const gardenFileIn = document.getElementById('trace-garden-file-input');
            document.getElementById('trace-garden-upload-btn')?.addEventListener('click', () => gardenFileIn?.click());
            gardenFileIn?.addEventListener('change', async () => {
                if (!gardenFileIn.files || !gardenFileIn.files.length) return;
                for (const f of Array.from(gardenFileIn.files)) {
                    try {
                        const dataUrl = await compressImageFile(f, 1100, 820, 0.78);
                        self.state.draftGardenImages.push(dataUrl);
                    } catch (err) {
                        if (showToast) showToast('Image Error', err.message, 'error');
                    }
                }
                gardenFileIn.value = '';
                renderGardenThumbs();
            });

            document.getElementById('trace-garden-add-url-btn')?.addEventListener('click', () => {
                const urlIn = document.getElementById('trace-garden-url-input');
                const val = urlIn ? urlIn.value.trim() : '';
                if (val) {
                    self.state.draftGardenImages.push(val);
                    urlIn.value = '';
                    renderGardenThumbs();
                }
            });

            // Reusable single-image upload & preview binder across all sections
            const bindSingleImageField = ({ fileInId, uploadBtnId, urlInId, previewId, toastLabel }) => {
                const fileIn = document.getElementById(fileInId);
                const urlIn = document.getElementById(urlInId);
                const prev = document.getElementById(previewId);
                document.getElementById(uploadBtnId)?.addEventListener('click', () => fileIn?.click());
                urlIn?.addEventListener('input', () => {
                    if (prev && urlIn.value.trim()) prev.src = urlIn.value.trim();
                });
                fileIn?.addEventListener('change', async () => {
                    if (!fileIn.files || !fileIn.files[0]) return;
                    try {
                        const dataUrl = await compressImageFile(fileIn.files[0], 1100, 820, 0.8);
                        if (urlIn) urlIn.value = dataUrl;
                        if (prev) prev.src = dataUrl;
                        if (showToast) showToast(`${toastLabel} Loaded`, 'Photo optimized and attached to batch.', 'info');
                    } catch (err) {
                        if (showToast) showToast('Image Error', err.message, 'error');
                    }
                    fileIn.value = '';
                });
            };

            [
                { prefix: 'trace-cultivation-img', label: 'Cultivation Image' },
                { prefix: 'trace-plucking-img', label: 'Plucking Image' },
                { prefix: 'trace-harvest-env-img', label: 'Harvest Environment Image' },
                { prefix: 'trace-mfg-img', label: 'Manufacturing Image' },
                { prefix: 'trace-product-img', label: 'Product Image' }
            ].forEach(cfg => bindSingleImageField({
                fileInId: `${cfg.prefix}-file`,
                uploadBtnId: `${cfg.prefix}-upload-btn`,
                urlInId: `${cfg.prefix}-url`,
                previewId: `${cfg.prefix}-preview`,
                toastLabel: cfg.label
            }));

            bindSingleImageField({
                fileInId: 'trace-family-file-input',
                uploadBtnId: 'trace-family-upload-btn',
                urlInId: 'trace-family-photo-url',
                previewId: 'trace-family-photo-preview',
                toastLabel: 'Family Photo'
            });

            // Submit Create / Update Batch Form
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const saveBtn = document.getElementById('trace-save-submit-btn');
                const editingId = form.getAttribute('data-editing-id') || null;
                const slug = sanitizeSlugClient(batchInput?.value);
                const productId = productSelect?.value || '';

                if (!slug) {
                    if (showToast) showToast('Validation Error', 'Please enter a valid Batch Number (e.g., ROW-2026-001).', 'error');
                    return;
                }
                if (!productId) {
                    if (showToast) showToast('Validation Error', 'Please select a linked store product.', 'error');
                    return;
                }

                const payload = {
                    batch_number: slug,
                    product_id: productId,
                    is_active_on_shop: Boolean(document.getElementById('trace-is-active-shop')?.checked),
                    estate_name: document.getElementById('trace-estate-name')?.value.trim() || '',
                    region: document.getElementById('trace-region')?.value.trim() || '',
                    gps_coordinates: document.getElementById('trace-gps')?.value.trim() || '',
                    garden_images: Array.isArray(self.state.draftGardenImages) ? self.state.draftGardenImages : [],
                    forest_connection_story: document.getElementById('trace-forest-story')?.value.trim() || '',
                    cultivation_area: document.getElementById('trace-cultivation-area')?.value.trim() || '',
                    tea_variety: document.getElementById('trace-tea-variety')?.value.trim() || '',
                    cultivation_method: document.getElementById('trace-cultivation-method')?.value.trim() || '',
                    eco_friendly_practices: document.getElementById('trace-eco-practices')?.value.trim() || '',
                    cultivation_image: document.getElementById('trace-cultivation-img-url')?.value.trim() || '',
                    plucking_date: document.getElementById('trace-plucking-date')?.value || '',
                    plucking_method: document.getElementById('trace-plucking-method')?.value.trim() || '',
                    harvested_quantity: document.getElementById('trace-harvested-qty')?.value.trim() || '',
                    plucking_image: document.getElementById('trace-plucking-img-url')?.value.trim() || '',
                    harvest_temperature: document.getElementById('trace-harvest-temp')?.value.trim() || '',
                    harvest_humidity: document.getElementById('trace-harvest-humidity')?.value.trim() || '',
                    harvest_rainfall: document.getElementById('trace-harvest-rainfall')?.value.trim() || '',
                    harvest_environmental_observations: document.getElementById('trace-harvest-observations')?.value.trim() || '',
                    harvest_env_image: document.getElementById('trace-harvest-env-img-url')?.value.trim() || '',
                    manufacturing_date: document.getElementById('trace-mfg-date')?.value || '',
                    manufacturing_process_overview: document.getElementById('trace-mfg-overview')?.value.trim() || '',
                    withering_details: document.getElementById('trace-withering')?.value.trim() || '',
                    hand_rolling_details: document.getElementById('trace-hand-rolling')?.value.trim() || '',
                    fermentation_details: document.getElementById('trace-fermentation')?.value.trim() || '',
                    drying_details: document.getElementById('trace-drying')?.value.trim() || '',
                    manufacturing_image: document.getElementById('trace-mfg-img-url')?.value.trim() || '',
                    net_weight: document.getElementById('trace-net-weight')?.value.trim() || '50g',
                    packing_date: document.getElementById('trace-packing-date')?.value || '',
                    best_before_date: document.getElementById('trace-best-before')?.value || '',
                    product_info_image: document.getElementById('trace-product-img-url')?.value.trim() || '',
                    tasting_aroma: document.getElementById('trace-tasting-aroma')?.value.trim() || '',
                    tasting_strength: document.getElementById('trace-tasting-strength')?.value.trim() || '',
                    tasting_finish: document.getElementById('trace-tasting-finish')?.value.trim() || '',
                    producer_story: document.getElementById('trace-producer-story')?.value.trim() || '',
                    family_photo_url: document.getElementById('trace-family-photo-url')?.value.trim() || '',
                    estate_family_story: document.getElementById('trace-family-story')?.value.trim() || ''
                };

                const origLabel = saveBtn ? saveBtn.textContent : '';
                if (saveBtn) {
                    saveBtn.disabled = true;
                    saveBtn.textContent = 'Saving...';
                }

                const res = await store.saveTraceabilityBatch(payload, editingId);
                if (saveBtn) {
                    saveBtn.disabled = false;
                    saveBtn.textContent = origLabel;
                }

                if (res && res.success) {
                    if (showToast) showToast('Traceability Saved', res.message || `Batch ${slug} saved.`, 'success');
                    self.state.viewMode = 'list';
                    self.state.editingBatchId = null;
                    onRefreshAdmin();
                } else {
                    if (showToast) showToast('Save Failed', (res && res.error) || 'Could not save traceability batch.', 'error');
                }
            });
        }
    };

    global.TraceabilityAdmin = TraceabilityAdmin;
})(window);
