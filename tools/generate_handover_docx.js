const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Helper to escape XML special characters
function escapeXml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// XML Builders
function wText(text, options = {}) {
  const { bold, italic, color, size, font, code } = options;
  let rPr = '';
  if (font || code) {
    const f = code ? 'Consolas' : font;
    rPr += `<w:rFonts w:ascii="${f}" w:hAnsi="${f}"/>`;
  }
  if (bold) rPr += '<w:b/>';
  if (italic) rPr += '<w:i/>';
  if (color) rPr += `<w:color w:val="${color}"/>`;
  if (size) rPr += `<w:sz w:val="${size}"/>`;
  if (code) {
    rPr += '<w:shd w:val="clear" w:color="auto" w:fill="EDF2F7"/>';
  }

  const spaceAttr = (text.startsWith(' ') || text.endsWith(' ')) ? ' xml:space="preserve"' : '';
  return `<w:r>${rPr ? `<w:rPr>${rPr}</w:rPr>` : ''}<w:t${spaceAttr}>${escapeXml(text)}</w:t></w:r>`;
}

function wParagraph(runs, options = {}) {
  const { style, align, spaceBefore = 80, spaceAfter = 80, line = 260, indent = 0 } = options;
  let pPr = '';
  if (style) pPr += `<w:pStyle w:val="${style}"/>`;
  if (align) pPr += `<w:jc w:val="${align}"/>`;
  if (spaceBefore !== undefined || spaceAfter !== undefined || line !== undefined) {
    pPr += `<w:spacing w:before="${spaceBefore}" w:after="${spaceAfter}" w:line="${line}" w:lineRule="auto"/>`;
  }
  if (indent > 0) {
    pPr += `<w:ind w:left="${indent}"/>`;
  }

  const runXml = Array.isArray(runs) ? runs.join('') : runs;
  return `<w:p>${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}${runXml}</w:p>`;
}

function wHeading1(title) {
  return wParagraph(
    wText(title, { bold: true, color: '1A3626', size: 32, font: 'Georgia' }),
    { style: 'Heading1', spaceBefore: 360, spaceAfter: 120 }
  );
}

function wHeading2(title) {
  return wParagraph(
    wText(title, { bold: true, color: '8C6B2D', size: 26, font: 'Georgia' }),
    { style: 'Heading2', spaceBefore: 240, spaceAfter: 80 }
  );
}

function wHeading3(title) {
  return wParagraph(
    wText(title, { bold: true, color: '2D3748', size: 22, font: 'Calibri' }),
    { style: 'Heading3', spaceBefore: 180, spaceAfter: 60 }
  );
}

function wHeading4(title) {
  return wParagraph(
    wText(title, { bold: true, color: '4A5568', size: 20, font: 'Calibri' }),
    { spaceBefore: 140, spaceAfter: 40 }
  );
}

function wBullet(runs, level = 1) {
  const indent = level * 360;
  const bulletSymbol = level === 1 ? '• ' : '– ';
  const bulletRun = wText(bulletSymbol, { bold: true, color: '8C6B2D', size: 22 });
  const contentRuns = Array.isArray(runs) ? runs : [wText(runs)];
  return wParagraph([bulletRun, ...contentRuns], { indent, spaceBefore: 40, spaceAfter: 40 });
}

function wCallout(contentRuns, title = '', borderColor = '8C6B2D', bgColor = 'F9F8F5') {
  // Callout as a 1-cell table with left border
  const titleP = title ? wParagraph(wText(title, { bold: true, color: borderColor, size: 20, font: 'Georgia' }), { spaceBefore: 40, spaceAfter: 40 }) : '';
  const bodyPs = contentRuns.map(r => typeof r === 'string' ? wParagraph(wText(r, { size: 20 }), { spaceBefore: 40, spaceAfter: 40 }) : r).join('');

  return `
  <w:tbl>
    <w:tblPr>
      <w:tblW w:w="9360" w:type="dxa"/>
      <w:tblBorders>
        <w:top w:val="none"/>
        <w:left w:val="single" w:sz="36" w:space="0" w:color="${borderColor}"/>
        <w:bottom w:val="none"/>
        <w:right w:val="none"/>
      </w:tblBorders>
      <w:tblCellMar>
        <w:top w:w="120" w:type="dxa"/>
        <w:left w:w="240" w:type="dxa"/>
        <w:bottom w:w="120" w:type="dxa"/>
        <w:right w:w="180" w:type="dxa"/>
      </w:tblCellMar>
    </w:tblPr>
    <w:tr>
      <w:tc>
        <w:tcPr>
          <w:tcW w:w="9360" w:type="dxa"/>
          <w:shd w:val="clear" w:color="auto" w:fill="${bgColor}"/>
        </w:tcPr>
        ${titleP}
        ${bodyPs}
      </w:tc>
    </w:tr>
  </w:tbl>
  ${wParagraph('', { spaceBefore: 60, spaceAfter: 60 })}
  `;
}

function wTable(headers, rows, colWidths = []) {
  const totalWidth = 9360; // 6.5 inches in DXA (standard printable area with 1-inch margins)
  const defaultWidth = Math.floor(totalWidth / headers.length);

  const headerCells = headers.map((h, i) => {
    const w = colWidths[i] || defaultWidth;
    return `
      <w:tc>
        <w:tcPr>
          <w:tcW w:w="${w}" w:type="dxa"/>
          <w:shd w:val="clear" w:color="auto" w:fill="1A3626"/>
        </w:tcPr>
        ${wParagraph(wText(h, { bold: true, color: 'FFFFFF', size: 18, font: 'Calibri' }), { align: 'center', spaceBefore: 80, spaceAfter: 80 })}
      </w:tc>
    `;
  }).join('');

  const rowsXml = rows.map((row, rIdx) => {
    const isEven = rIdx % 2 === 1;
    const fill = isEven ? 'F7FAFC' : 'FFFFFF';
    const cells = row.map((c, i) => {
      const w = colWidths[i] || defaultWidth;
      const cellContent = Array.isArray(c) ? c.join('') : (typeof c === 'string' ? wParagraph(wText(c, { size: 18 }), { spaceBefore: 60, spaceAfter: 60 }) : c);
      return `
        <w:tc>
          <w:tcPr>
            <w:tcW w:w="${w}" w:type="dxa"/>
            <w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>
          </w:tcPr>
          ${cellContent}
        </w:tc>
      `;
    }).join('');

    return `
      <w:tr>
        <w:trPr>
          <w:cantSplit/>
        </w:trPr>
        ${cells}
      </w:tr>
    `;
  }).join('');

  return `
  <w:tbl>
    <w:tblPr>
      <w:tblW w:w="${totalWidth}" w:type="dxa"/>
      <w:tblBorders>
        <w:top w:val="single" w:sz="8" w:space="0" w:color="CBD5E0"/>
        <w:left w:val="single" w:sz="8" w:space="0" w:color="CBD5E0"/>
        <w:bottom w:val="single" w:sz="8" w:space="0" w:color="CBD5E0"/>
        <w:right w:val="single" w:sz="8" w:space="0" w:color="CBD5E0"/>
        <w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
        <w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
      </w:tblBorders>
      <w:tblCellMar>
        <w:top w:w="100" w:type="dxa"/>
        <w:left w:w="140" w:type="dxa"/>
        <w:bottom w:w="100" w:type="dxa"/>
        <w:right w:w="140" w:type="dxa"/>
      </w:tblCellMar>
    </w:tblPr>
    <w:tr>
      <w:trPr>
        <w:tblHeader/>
        <w:cantSplit/>
      </w:trPr>
      ${headerCells}
    </w:tr>
    ${rowsXml}
  </w:tbl>
  ${wParagraph('', { spaceBefore: 80, spaceAfter: 80 })}
  `;
}

// Main document body assembler
function buildDocumentXml() {
  const bodyElements = [];

  // 1. Cover / Title Header
  bodyElements.push(
    wParagraph(
      wText('ROCK ONE WILD TEA (PVT) LIMITED', { bold: true, color: '1A3626', size: 40, font: 'Georgia' }),
      { align: 'center', spaceBefore: 200, spaceAfter: 80 }
    ),
    wParagraph(
      wText('OFFICIAL SYSTEM USER GUIDELINE & CLIENT HANDOVER MANUAL', { bold: true, color: '8C6B2D', size: 24, font: 'Georgia' }),
      { align: 'center', spaceBefore: 40, spaceAfter: 160 }
    ),
    wParagraph(
      wText('High-Elevation Montane Single-Estate Digital Ecosystem • Version 3.89 Production Release', { italic: true, color: '718096', size: 20 }),
      { align: 'center', spaceBefore: 0, spaceAfter: 240 }
    )
  );

  // Metadata Callout Box
  bodyElements.push(
    wCallout([
      wParagraph([wText('Estate Location: ', { bold: true, size: 20 }), wText('Ettampitiya, Wellawela, Gannilawaththa, 90140, Uva Medium Region, Sri Lanka', { size: 20 })], { spaceBefore: 20, spaceAfter: 20 }),
      wParagraph([wText('Official Web Domain: ', { bold: true, size: 20 }), wText('https://rockonewildtea.com', { color: '8C6B2D', bold: true, size: 20 })], { spaceBefore: 20, spaceAfter: 20 }),
      wParagraph([wText('Local Development Address: ', { bold: true, size: 20 }), wText('http://localhost:3000', { color: '2B6CB0', size: 20, code: true })], { spaceBefore: 20, spaceAfter: 20 }),
      wParagraph([wText('Operations & Concierge: ', { bold: true, size: 20 }), wText('+94 77 320 9950 | rockonewild@gmail.com', { size: 20 })], { spaceBefore: 20, spaceAfter: 20 }),
      wParagraph([wText('Target Audience: ', { bold: true, size: 20 }), wText('Estate Owners, General Managers, Tea Sommeliers, Front-Desk Concierge, and System Administrators', { size: 20 })], { spaceBefore: 20, spaceAfter: 20 })
    ], 'ESTATE & SYSTEM SPECIFICATION', '8C6B2D', 'FDFBF7')
  );

  // Table of Contents
  bodyElements.push(
    wHeading2('TABLE OF CONTENTS'),
    wBullet([wText('1. Executive Overview & Architecture', { bold: true, size: 20 })]),
    wBullet([wText('2. Complete Website Sitemap & Navigation Map (Exact URLs & Routes)', { bold: true, size: 20 })]),
    wBullet([wText('3. Customer-Facing Touchpoints & Workflows (Catalog, Tours, Chests, Lab, Ratings, Multi-Language)', { bold: true, size: 20 })]),
    wBullet([wText('4. Estate Admin Panel & HQ Concierge Console (All 16 Desks Across 4 Categories)', { bold: true, size: 20 })]),
    wBullet([wText('5. Live Celebratory Greeting: Adding & Editing Guide (Step-by-Step)', { bold: true, size: 20 })]),
    wBullet([wText('6. Cloud Database Infrastructure & Daily Backups (Turso libSQL)', { bold: true, size: 20 })]),
    wBullet([wText('7. Daily Staff Operational Checklists (Morning Opening, Midday, Evening Closing)', { bold: true, size: 20 })]),
    wBullet([wText('8. Troubleshooting & Emergency Contacts (Solutions to Common Scenarios)', { bold: true, size: 20 })]),
    wParagraph('', { spaceBefore: 120, spaceAfter: 120 })
  );

  // 1. Executive Overview
  bodyElements.push(
    wHeading1('1. EXECUTIVE OVERVIEW & ARCHITECTURE'),
    wParagraph(
      wText('The Rock One Wild Tea digital ecosystem is a high-performance single-page web application engineered specifically for a single-estate luxury Ceylon tea producer. It bridges authentic generational artisan traditions with high-availability cloud infrastructure.', { size: 21, line: 280 }),
      { spaceBefore: 60, spaceAfter: 100 }
    ),
    wHeading3('Core Architectural Pillars'),
    wBullet([wText('Frontend: ', { bold: true }), wText('Native vanilla ES6+ web application styled with luxury publication aesthetics (warm imperial golds, forest greens, crisp ivory surfaces, and serif typography).')]),
    wBullet([wText('Backend: ', { bold: true }), wText('Node.js Express server running on port 3000 with hardened compression, logging, and CORS.')]),
    wBullet([wText('Database: ', { bold: true }), wText('Turso Cloud (libSQL) distributed database (aws-ap-southeast-1), hosting 13 synchronized master relational tables.')]),
    wBullet([wText('Storage & Images: ', { bold: true }), wText('Optimized responsive WebP assets with automatic JPEG fallback handlers.')]),
    wBullet([wText('Security: ', { bold: true }), wText('Session-based authentication with master cryptographic token exchange, hashed password storage, and role-based access control.')]),
    wParagraph('', { spaceBefore: 120, spaceAfter: 120 })
  );

  // 2. Complete Website Sitemap & Navigation Map
  bodyElements.push(
    wHeading1('2. COMPLETE WEBSITE SITEMAP & NAVIGATION MAP'),
    wParagraph(
      wText('All primary visitor and operational sections are accessible via high-level URL anchors or top-navigation links across live production and local environments:', { size: 21 }),
      { spaceBefore: 60, spaceAfter: 100 }
    )
  );

  const sitemapHeaders = ['Section Name', 'Live Production Path', 'Local Dev Path', 'Operational Purpose'];
  const sitemapRows = [
    [
      wParagraph(wText('Home / Sanctuary', { bold: true, size: 18 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('https://rockonewildtea.com/#home', { color: '8C6B2D', size: 17 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('http://localhost:3000/#home', { code: true, size: 17 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('Hero visual showcase, estate heritage, artisan philosophy, and featured reserve teas.', { size: 18 }), { spaceBefore: 40, spaceAfter: 40 })
    ],
    [
      wParagraph(wText('Artisanal Catalog', { bold: true, size: 18 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('https://rockonewildtea.com/#products', { color: '8C6B2D', size: 17 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('http://localhost:3000/#products', { code: true, size: 17 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('Interactive retail tea tin purchasing, category filtering, cart, and drawer checkout.', { size: 18 }), { spaceBefore: 40, spaceAfter: 40 })
    ],
    [
      wParagraph(wText('Tour Reservations', { bold: true, size: 18 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('https://rockonewildtea.com/#tours', { color: '8C6B2D', size: 17 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('http://localhost:3000/#tours', { code: true, size: 17 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('Hand-plucking experiences, Gongfu cupping calendar, hourly slot reservations, and estate map.', { size: 18 }), { spaceBefore: 40, spaceAfter: 40 })
    ],
    [
      wParagraph(wText('Collector Chests', { bold: true, size: 18 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('https://rockonewildtea.com/#reserve', { color: '8C6B2D', size: 17 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('http://localhost:3000/#reserve', { code: true, size: 17 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('Bespoke numbered Ceylon Teak chests, custom wax seal selection, monogramming, and quotation desk.', { size: 18 }), { spaceBefore: 40, spaceAfter: 40 })
    ],
    [
      wParagraph(wText('Biochemical Science', { bold: true, size: 18 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('https://rockonewildtea.com/#science', { color: '8C6B2D', size: 17 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('http://localhost:3000/#science', { code: true, size: 17 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('NSF laboratory certified polyphenol/antioxidant analyses and comparative germplasm data.', { size: 18 }), { spaceBefore: 40, spaceAfter: 40 })
    ],
    [
      wParagraph(wText('Estate Gallery', { bold: true, size: 18 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('https://rockonewildtea.com/#gallery', { color: '8C6B2D', size: 17 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('http://localhost:3000/#gallery', { code: true, size: 17 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('High-resolution photography archive covering estate terroir, artisan hands, and orthodox machinery.', { size: 18 }), { spaceBefore: 40, spaceAfter: 40 })
    ],
    [
      wParagraph(wText('Concierge & Contact', { bold: true, size: 18 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('https://rockonewildtea.com/#contact', { color: '8C6B2D', size: 17 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('http://localhost:3000/#contact', { code: true, size: 17 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('Direct inquiries, B2B wholesale lookbook, WhatsApp desk, and Google Maps directions.', { size: 18 }), { spaceBefore: 40, spaceAfter: 40 })
    ],
    [
      wParagraph(wText('Estate Admin HQ', { bold: true, size: 18 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('https://rockonewildtea.com/#admin', { color: '8C6B2D', size: 17 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('http://localhost:3000/#admin', { code: true, size: 17 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('Protected operational console for managing orders, tours, inventory, content, and users.', { size: 18 }), { spaceBefore: 40, spaceAfter: 40 })
    ]
  ];
  bodyElements.push(wTable(sitemapHeaders, sitemapRows, [2000, 2400, 2200, 2760]));

  bodyElements.push(
    wHeading3('Technical & REST API Endpoints'),
    wBullet([wText('API Health Check: ', { bold: true }), wText('/api/health', { code: true }), wText(' — Returns JSON status, server time, and pure Turso Cloud connectivity.')]),
    wBullet([wText('Orders Engine: ', { bold: true }), wText('/api/orders', { code: true }), wText(' — Submits and lists orders with bank slip images.')]),
    wBullet([wText('Tour Booking Engine: ', { bold: true }), wText('/api/tours', { code: true }), wText(' — Queries slot availability and processes visitor deposits.')]),
    wBullet([wText('Coupons Endpoint: ', { bold: true }), wText('/api/coupons', { code: true }), wText(' — Validates promo codes and privilege discounts.')]),
    wBullet([wText('Reviews Moderation: ', { bold: true }), wText('/api/reviews', { code: true }), wText(' — Stores and queries verified guest ratings.')]),
    wBullet([wText('Database Snapshot: ', { bold: true }), wText('/api/admin/backup', { code: true }), wText(' — Full JSON export of all 13 cloud tables.')]),
    wParagraph('', { spaceBefore: 120, spaceAfter: 120 })
  );

  // 3. Customer-Facing Touchpoints
  bodyElements.push(
    wHeading1('3. CUSTOMER-FACING TOUCHPOINTS & WORKFLOWS'),
    wHeading2('3.1 Artisanal Tea Catalog & E-Commerce Checkout (Step-by-Step)'),
    wParagraph(wText('Location: /#products', { code: true, bold: true, color: '8C6B2D' }), { spaceBefore: 40, spaceAfter: 60 }),
    wBullet([wText('Step 1 (Browse Collection): ', { bold: true }), wText('Patron visits /#products, browses single-estate teas (Golden Curl, Imperial Silver Tips, White Peony, Emerald Green Tea), and filters by category (Black, White, Green, Herbal).')]),
    wBullet([wText('Step 2 (Select Weight): ', { bold: true }), wText('Customer selects tin weight (50g, 100g, or 250g). The price updates in real-time in both USD ($) and LKR (₨).')]),
    wBullet([wText('Step 3 (Add to Cart): ', { bold: true }), wText('Clicking "Add to Cart" slides out the animated Cart Drawer (#cart-drawer).')]),
    wBullet([wText('Step 4 (Review Quantities): ', { bold: true }), wText('Patron adjusts quantities using the + and - buttons and reviews the line-item subtotals.')]),
    wBullet([wText('Step 5 (Apply Coupon): ', { bold: true }), wText('Patron enters promo code (e.g. ESTATE25, HOLIDAY15) and clicks "Apply" for instant price deduction.')]),
    wBullet([wText('Step 6 (Proceed to Checkout): ', { bold: true }), wText('Click "Proceed to Checkout" to open the customer information drawer.')]),
    wBullet([wText('Step 7 (Enter Details): ', { bold: true }), wText('Customer inputs Full Name, Email, WhatsApp Phone number, and Delivery Shipping Address.')]),
    wBullet([wText('Step 8 (Payment Mode): ', { bold: true }), wText('Direct Bank Transfer (displays estate account details; customer uploads transfer slip/screenshot) or Online Gateway.')]),
    wBullet([wText('Step 9 (Order Confirmation): ', { bold: true }), wText('Unique Order Ref ID generated (e.g., PRD-prod-rock-one-black-tea-4431), synchronized to Turso Cloud and Admin Orders Desk.')]),
    wBullet([wText('Step 10 (WhatsApp Concierge): ', { bold: true }), wText('Patron can click "Send to WhatsApp Concierge" to notify estate staff directly (+94 77 320 9950).')]),

    wHeading2('3.2 Estate Tour & Gongfu Cupping Reservation Engine (Step-by-Step)'),
    wParagraph(wText('Location: /#tours', { code: true, bold: true, color: '8C6B2D' }), { spaceBefore: 40, spaceAfter: 60 }),
    wBullet([wText('Star Attraction: ', { bold: true }), wText('"Strap On A Traditional Basket & Hand-Pluck Fresh Ceylon Tea With Master Estate Artisans".')]),
    wBullet([wText('Step 1 (Select Date): ', { bold: true }), wText('Visitor chooses target date on the interactive calendar picker (#tour-date-picker).')]),
    wBullet([wText('Step 2 (Select Time Slot): ', { bold: true }), wText('Selects preferred daily slot: 09:30 AM (Dew Plucking), 11:00 AM (Factory Processing), 01:30 PM (Gongfu Cupping), or 03:30 PM (Twilight Stroll).')]),
    wBullet([wText('Step 3 (Select Guests): ', { bold: true }), wText('Selects Adult and Child passes with live guest count tally.')]),
    wBullet([wText('Step 4 (Launch Allocation Drawer): ', { bold: true }), wText('Click "Proceed to Reserve Pass" to open the Experience Allocation drawer.')]),
    wBullet([wText('Step 5 (Review Pricing & Details): ', { bold: true }), wText('Review dynamic price total in USD and LKR, input lead visitor contact info and special dietary/mobility notes.')]),
    wBullet([wText('Step 6 (Confirm Reservation): ', { bold: true }), wText('Attach deposit receipt or pay online; receive instant Reservation ID (e.g., TR-20261129-8821) and digital pass voucher.')]),

    wHeading2('3.3 Numbered Collector Chests & Wax Seal Customizer'),
    wParagraph(wText('Location: /#reserve', { code: true, bold: true, color: '8C6B2D' }), { spaceBefore: 40, spaceAfter: 60 }),
    wBullet([wText('Strict Limited Edition: ', { bold: true }), wText('10 individually numbered, hand-carved Ceylon Teakwood chest reserves.')]),
    wBullet([wText('Interactive Wax Seal Customizer: ', { bold: true }), wText('Selection between Imperial Gold, Forest Jade, and Ruby Burgundy wax seals.')]),
    wBullet([wText('Brass Monogramming: ', { bold: true }), wText('Personalized 2-letter monogram initials stamped into hot wax, creating a bespoke quotation request dispatched to the concierge desk.')]),

    wHeading2('3.4 Biochemical Science & Germplasm Lab Report'),
    wParagraph(wText('Location: /#science', { code: true, bold: true, color: '8C6B2D' }), { spaceBefore: 40, spaceAfter: 60 }),
    wBullet([wText('National Science Foundation (NSF) Certificate: ', { bold: true }), wText('Official laboratory certification validating high montane antioxidant density.')]),
    wBullet([wText('Comparative Germplasm Table: ', { bold: true }), wText('Interactive analysis comparing Rock One Wild clones against standard commercial cultivars across Total Polyphenols, Catechins, Theaflavins, and Free Amino Acids.')]),

    wHeading2('3.5 Verified Guest Ratings & Connoisseur Reflections'),
    wParagraph(wText('Location: /#tours -> Section #tour-reviews', { code: true, bold: true, color: '8C6B2D' }), { spaceBefore: 40, spaceAfter: 60 }),
    wBullet([wText('Direct Rating Modal: ', { bold: true }), wText('Guests rate experience (1 to 5 stars), submit hometown/country, and share tasting reflections.')]),
    wBullet([wText('Instant Moderation Pipeline: ', { bold: true }), wText('Reflections post to /api/reviews and appear live with verified visitor badges.')]),

    wHeading2('3.6 International Multilingual Selector'),
    wParagraph(wText('Location: Header #lang-selector-btn', { code: true, bold: true, color: '8C6B2D' }), { spaceBefore: 40, spaceAfter: 60 }),
    wBullet([wText('8 Supported Languages: ', { bold: true }), wText('English (🇬🇧), Sinhala (🇱🇰), Tamil (🇮🇳), French (🇫🇷), German (🇩🇪), Chinese (🇨🇳), Japanese (🇯🇵), Russian (🇷🇺).')]),
    wBullet([wText('Instant Translation: ', { bold: true }), wText('Dynamic dictionary replaces titles, buttons, descriptions, and currencies client-side without page reload.')]),
    wParagraph('', { spaceBefore: 120, spaceAfter: 120 })
  );

  // 4. Estate Admin Panel & HQ Concierge Console
  bodyElements.push(
    wHeading1('4. ESTATE ADMIN PANEL & HQ CONCIERGE CONSOLE'),
    wHeading2('4.1 Security, Authentication & Master Passcodes'),
    wCallout([
      wParagraph([wText('Master Admin Access URL: ', { bold: true }), wText('https://rockonewildtea.com/#admin', { color: '8C6B2D', bold: true })]),
      wParagraph([wText('Accepted Master Passcodes: ', { bold: true }), wText('hasi@123', { code: true }), wText(', '), wText('admin@123', { code: true }), wText(', '), wText('rockone@123', { code: true })]),
      wParagraph([wText('Session Duration: ', { bold: true }), wText('12 hours encrypted persistence across browser tabs.')]),
      wParagraph([wText('Locking Panel: ', { bold: true }), wText('Click "Lock Panel" button in top-right header to clear authentication instantly.')]),
      wParagraph([wText('Passcode Modification: ', { bold: true }), wText('Click "Passcode" button in the admin header to set custom operational access keys.')])
    ], 'SECURITY PROTOCOLS & PASSCODES', 'C53030', 'FFF5F5'),

    wHeading2('4.2 2-Tier Categorized Executive Navigation'),
    wParagraph(wText('The console organizes all 16 desks into 4 logical executive categories with desktop filter chips and a mobile dropdown:', { size: 21 }), { spaceBefore: 40, spaceAfter: 60 }),
    wBullet([wText('All Desks (16): ', { bold: true }), wText('Displays all active management modules.')]),
    wBullet([wText('🛒 Commerce & Bookings (4): ', { bold: true }), wText('Orders Desk, Active Reservations Log, Gift Box Quotes, and Tour Operations.')]),
    wBullet([wText('📦 Catalog & Inventory (3): ', { bold: true }), wText('Products Catalog, Gift Boxes Desk, and Coupons & Promo Codes.')]),
    wBullet([wText('✨ Content & Marketing (5): ', { bold: true }), wText('Hero Slideshow, Gallery, Reviews & Ratings, Private Reserve Inquiries, and Post Announcement.')]),
    wBullet([wText('⚙️ System & Settings (4): ', { bold: true }), wText('Seasonal Themes, Season Transitions, Email Dispatch Monitor, and User Accounts.')]),

    wHeading2('4.3 Detailed Desk Operational Guidelines'),
    wHeading3('🛒 Commerce & Bookings Desks'),
    wBullet([wText('Orders Desk: ', { bold: true }), wText('Review transactions, verify customer bank slips in high-res lightbox, update fulfillment status (Processing, Verified & Paid, Dispatched, Delivered), and 1-click dispatch WhatsApp dispatch messages.')]),
    wBullet([wText('Active Reservations Log: ', { bold: true }), wText('Chronological audit log of all tour slots and orders with instant CSV export for accounting.')]),
    wBullet([wText('Gift Box Quotations & Links: ', { bold: true }), wText('Generate bespoke quotation pricing for numbered teak chests and copy private invitation links.')]),
    wBullet([wText('Tour Operations & Slots: ', { bold: true }), wText('Manage hourly slot capacity (09:30 AM, 11:00 AM, 01:30 PM, 03:30 PM) and execute daily resets with "Release All Slots".')]),

    wHeading3('📦 Catalog & Inventory Desks'),
    wBullet([wText('Products Catalog Desk: ', { bold: true }), wText('Add/edit teas, set pricing, update elevation and tasting notes, and toggle inventory stock availability.')]),
    wBullet([wText('Gift Boxes Desk: ', { bold: true }), wText('Manage the 10 numbered collector teakwood chests (Available, Reserved, Enquiry Only).')]),
    wBullet([wText('Coupons & Promo Codes Desk: ', { bold: true }), wText('Create discount codes with percentage presets (10%, 15%, 20%, 25%, 30%), toggle Public/Private VIP visibility, set expiration dates, and share via WhatsApp.')]),

    wHeading3('✨ Content & Marketing Desks'),
    wBullet([wText('Hero Slideshow Desk: ', { bold: true }), wText('Curate full-bleed homepage hero banners, headlines, descriptions, and CTA destination links.')]),
    wBullet([wText('Gallery Desk: ', { bold: true }), wText('Upload and organize terroir, artisan, factory, and packaging photographs with category tags.')]),
    wBullet([wText('Reviews & Ratings Desk: ', { bold: true }), wText('Moderate customer reviews submitted via the tour page, feature top reviews, or remove inappropriate posts.')]),
    wBullet([wText('Private Reserve Inquiries: ', { bold: true }), wText('Review bespoke custom inquiries, customer contact details, dietary requests, and resolution flags.')]),
    wBullet([wText('Post Announcement Desk: ', { bold: true }), wText('Publish urgent estate bulletins, holiday closures, or fresh harvest arrival banners.')]),

    wHeading3('⚙️ System & Settings Desks'),
    wBullet([wText('Seasonal Themes Desk: ', { bold: true }), wText('Switch website theme atmospheres and configure celebratory greetings (detailed in Section 5).')]),
    wBullet([wText('Season Transitions Desk: ', { bold: true }), wText('Execute annual catalog rollovers and update active harvest series allocations.')]),
    wBullet([wText('Email Dispatch Monitor: ', { bold: true }), wText('Verify automated delivery of order receipts, vouchers, and customer confirmation notifications.')]),
    wBullet([wText('User Accounts Desk: ', { bold: true }), wText('Filter accounts by Google Sign-In or Web Email, assign roles (Connoisseur, Admin, Sommelier, Concierge), reset passwords, and manage profiles.')]),

    wHeading2('4.4 Step-by-Step Practical Operator Workflows (How-To Guide)'),
    wHeading3('Workflow A: Review an Incoming Order & Verify Bank Slip'),
    wBullet([wText('Step 1: ', { bold: true }), wText('Log in to /#admin with passcode hasi@123.')]),
    wBullet([wText('Step 2: ', { bold: true }), wText('Click 🛒 Commerce & Bookings -> Orders.')]),
    wBullet([wText('Step 3: ', { bold: true }), wText('Click the bank receipt image thumbnail to inspect the full-resolution transfer receipt.')]),
    wBullet([wText('Step 4: ', { bold: true }), wText('Switch status from "Processing" to "Verified & Paid".')]),
    wBullet([wText('Step 5: ', { bold: true }), wText('Once parcel is packed, switch to "Dispatched" and click "WhatsApp Notify" to dispatch tracking message to patron.')]),

    wHeading3('Workflow B: Manage Tour Departure Slots & Capacities'),
    wBullet([wText('Step 1: ', { bold: true }), wText('Go to 🛒 Commerce & Bookings -> Tours.')]),
    wBullet([wText('Step 2: ', { bold: true }), wText('Review guest bookings for 09:30 AM, 11:00 AM, 01:30 PM, and 03:30 PM.')]),
    wBullet([wText('Step 3: ', { bold: true }), wText('Adjust slot capacities or toggle inactive during bad weather.')]),
    wBullet([wText('Step 4: ', { bold: true }), wText('Click "Release All Slots" at 08:30 AM every morning for schedule synchronization.')]),

    wHeading3('Workflow C: Add/Edit Products & Toggle Stock'),
    wBullet([wText('Step 1: ', { bold: true }), wText('Go to 📦 Catalog & Inventory -> Products.')]),
    wBullet([wText('Step 2: ', { bold: true }), wText('Click "Edit" on any tea card to update pricing, elevation, or tasting notes.')]),
    wBullet([wText('Step 3: ', { bold: true }), wText('Toggle "In Stock" to off when a vintage batch sells out — displays "Sold Out" on storefront.')]),

    wHeading3('Workflow D: Create & Issue Discount Coupons'),
    wBullet([wText('Step 1: ', { bold: true }), wText('Go to 📦 Catalog & Inventory -> Coupons -> "+ Create New Coupon".')]),
    wBullet([wText('Step 2: ', { bold: true }), wText('Type code (e.g., HARVEST20), pick preset discount (10%, 15%, 20%, 25%, 30%), choose Public or VIP Private.')]),
    wBullet([wText('Step 3: ', { bold: true }), wText('Save and click "WhatsApp Share" to dispatch VIP vouchers to patrons.')]),

    wHeading3('Workflow E: Moderate Customer Reviews'),
    wBullet([wText('Step 1: ', { bold: true }), wText('Go to ✨ Content & Marketing -> Reviews.')]),
    wBullet([wText('Step 2: ', { bold: true }), wText('Click "✓ Approve" to publish, or "★ Feature" to pin 5-star testimonials to the top.')]),

    wHeading3('Workflow F: Daily Backup & Lock Console'),
    wBullet([wText('Step 1: ', { bold: true }), wText('Click "Backup" in top-right admin header to download rock_one_wild_tea_backup_YYYY-MM-DD.json.')]),
    wBullet([wText('Step 2: ', { bold: true }), wText('Click red "Lock Panel" button to clear session authentication immediately.')]),
    wParagraph('', { spaceBefore: 120, spaceAfter: 120 })
  );

  // 5. Live Celebratory Greeting Guide
  bodyElements.push(
    wHeading1('5. LIVE CELEBRATORY GREETING: ADDING & EDITING GUIDE'),
    wParagraph(
      wText('The website features an ambient top banner that displays dynamic celebratory greetings for international seasons and cultural holidays (Christmas, New Year, Sinhala & Tamil New Year, Ramadan, etc.). Estate staff can customize greeting text via two methods:', { size: 21 }),
      { spaceBefore: 60, spaceAfter: 100 }
    ),

    wHeading2('Method A: Editing an Individual Theme\'s Greeting Directly on Its Card'),
    wBullet([wText('Step 1: ', { bold: true }), wText('Open Admin Console at /#admin and navigate to ⚙️ System & Settings -> Seasonal Themes.')]),
    wBullet([wText('Step 2: ', { bold: true }), wText('Scroll to the theme cards grid and locate the target occasion (e.g., Christmas & Festive Winter, Sakura Spring, Lunar New Year).')]),
    wBullet([wText('Step 3: ', { bold: true }), wText('Find the "Live Celebratory Greeting:" box on the theme card.')]),
    wBullet([wText('Step 4: ', { bold: true }), wText('Click the "Edit" button (pencil icon) in the top-right corner of the greeting box.')]),
    wBullet([wText('Step 5: ', { bold: true }), wText('Type your custom message into the expanded inline editor (e.g., "Joyous Seasonal Holiday Greetings from Rock One Artisans! Enjoy 15% OFF Numbered Reserve Teak Chests.").')]),
    wBullet([wText('Step 6: ', { bold: true }), wText('Click "✓ Save Greeting".')]),
    wBullet([wText('Step 7: ', { bold: true }), wText('The card updates immediately with a gold "Customized" badge. If the theme is currently active on the site, the top banner updates live!')]),
    wBullet([wText('Step 8: ', { bold: true }), wText('To restore the factory default text at any time, simply click "🔄 Reset".')]),

    wHeading2('Method B: Live Control Bar with Quick Presets'),
    wBullet([wText('Step 1: ', { bold: true }), wText('Locate the "Live Festive Banner & Atmospheric Controls" card at the top of the Seasonal Themes desk.')]),
    wBullet([wText('Step 2: ', { bold: true }), wText('Click any Quick Preset button to auto-fill high-converting promotional greetings:')]),
    wBullet([wText('Heritage Terroir: ', { bold: true, color: '8C6B2D' }), wText('"Welcome to Rock One Wild Tea • Artisanal Ceylon Harvest from Our Mountain Rock Terroir"')]),
    wBullet([wText('Christmas & Holidays: ', { bold: true, color: '8C6B2D' }), wText('"Merry Christmas & Happy Holidays from Rock One Wild Tea • Limited Reserve Festive Vouchers Live"')]),
    wBullet([wText('New Year Season: ', { bold: true, color: '8C6B2D' }), wText('"Happy New Year! Celebrate Fresh Single-Estate Montane Harvests with Limited Edition Collector Chests"')]),
    wBullet([wText('Sinhala & Tamil New Year: ', { bold: true, color: '8C6B2D' }), wText('"Subha Aluth Avuruddak Wewa! Traditional Ceylon Sinhala & Tamil New Year Harvest Special"')]),
    wBullet([wText('Ramadan & Eid: ', { bold: true, color: '8C6B2D' }), wText('"Ramadan Kareem & Eid Mubarak • Pure Single-Origin Gongfu Offerings for Blessed Gatherings"')]),
    wBullet([wText('Step 3: ', { bold: true }), wText('Toggle "Show Top Festive Banner" and "Ambient Particle Atmosphere" (snowflakes, falling golden leaves, or celebratory sparkles).')]),
    wBullet([wText('Step 4: ', { bold: true }), wText('Click "Save Active Greeting & Controls". Changes apply instantaneously across all patron browser sessions.')]),
    wParagraph('', { spaceBefore: 120, spaceAfter: 120 })
  );

  // 6. Cloud Database Infrastructure & Backups
  bodyElements.push(
    wHeading1('6. CLOUD DATABASE INFRASTRUCTURE & BACKUPS'),
    wHeading2('Database Architecture & Health Check'),
    wBullet([wText('Provider: ', { bold: true }), wText('Turso Cloud (libSQL distributed database).')]),
    wBullet([wText('Instance Endpoint: ', { bold: true }), wText('libsql://tea-factory-db-rockonewild.aws-ap-southeast-1.turso.io', { code: true })]),
    wBullet([wText('API Health URL: ', { bold: true }), wText('http://localhost:3000/api/health', { code: true })]),
    wBullet([wText('Zero Local Dependencies: ', { bold: true }), wText('All 13 master relational tables persist in high-availability cloud storage, ensuring complete data safety across server restarts, reboots, and redeployments.')]),

    wHeading2('Backup & Restoration Procedures'),
    wCallout([
      wParagraph([wText('How to Generate a Daily Backup:', { bold: true, size: 20 })]),
      wParagraph(wText('1. Log in to the Admin Panel (/#admin).', { size: 19 })),
      wParagraph(wText('2. In the top-right header, click the "Backup" button.', { size: 19 })),
      wParagraph(wText('3. The server compiles all 13 tables into a JSON archive: rock_one_wild_tea_backup_YYYY-MM-DD.json.', { size: 19 })),
      wParagraph(wText('4. Store this file in the estate\'s secure Google Drive or offsite backup drive.', { size: 19 })),
      wParagraph([wText('How to Restore from Backup:', { bold: true, size: 20, color: 'C53030' })], { spaceBefore: 60 }),
      wParagraph(wText('1. In the Admin Panel header, click "Restore".', { size: 19 })),
      wParagraph(wText('2. Select your verified .json backup file.', { size: 19 })),
      wParagraph(wText('3. The server validates schema integrity and synchronizes all records to the Turso Cloud database.', { size: 19 }))
    ], 'DATABASE BACKUP & RESTORATION GUIDE', '2B6CB0', 'EBF8FF'),
    wParagraph('', { spaceBefore: 120, spaceAfter: 120 })
  );

  // 7. Daily Staff Operational Checklists
  bodyElements.push(
    wHeading1('7. DAILY STAFF OPERATIONAL CHECKLISTS'),
    wHeading2('🌅 Morning Opening Checklist (08:30 AM)'),
    wBullet([wText('[ ] ', { bold: true, color: '1A3626' }), wText('Open http://localhost:3000/api/health and verify "tursoHealth": {"success": true}.')]),
    wBullet([wText('[ ] ', { bold: true, color: '1A3626' }), wText('Log in to Admin Console at /#admin using passcode hasi@123.')]),
    wBullet([wText('[ ] ', { bold: true, color: '1A3626' }), wText('Open Orders Desk: Review overnight orders and bank transfer slips. Mark verified orders as "Verified & Paid".')]),
    wBullet([wText('[ ] ', { bold: true, color: '1A3626' }), wText('Open Tour Operations: Check morning 09:30 AM & 11:00 AM guest manifests. Brief plucking guides and sanitize bamboo baskets.')]),
    wBullet([wText('[ ] ', { bold: true, color: '1A3626' }), wText('Check Seasonal Themes: Verify active banner reflects current day\'s celebration or promotional event.')]),

    wHeading2('☀️ Afternoon Operations Checklist (01:30 PM)'),
    wBullet([wText('[ ] ', { bold: true, color: '8C6B2D' }), wText('Open Private Reserve Inquiries: Follow up on bespoke teak chest quotations via WhatsApp (+94 77 320 9950).')]),
    wBullet([wText('[ ] ', { bold: true, color: '8C6B2D' }), wText('Review Tour Operations: Confirm bookings for afternoon 01:30 PM & 03:30 PM cupping sessions.')]),
    wBullet([wText('[ ] ', { bold: true, color: '8C6B2D' }), wText('Check Coupons Desk: Verify active marketing campaigns and dispatch VIP codes.')]),

    wHeading2('🌙 Evening Closing Checklist (06:00 PM)'),
    wBullet([wText('[ ] ', { bold: true, color: '2D3748' }), wText('Open Reviews Desk: Moderate and approve new guest reviews submitted throughout the day.')]),
    wBullet([wText('[ ] ', { bold: true, color: '2D3748' }), wText('Update Order Dispatches: Mark packaged tea orders as "Dispatched" and paste courier tracking numbers.')]),
    wBullet([wText('[ ] ', { bold: true, color: '2D3748' }), wText('Run Daily Backup: Click "Backup" button and archive the JSON snapshot in estate storage.')]),
    wBullet([wText('[ ] ', { bold: true, color: '2D3748' }), wText('Click "Lock Panel" to secure administrative access.')]),
    wParagraph('', { spaceBefore: 120, spaceAfter: 120 })
  );

  // 8. Troubleshooting & Emergency Contacts
  bodyElements.push(
    wHeading1('8. TROUBLESHOOTING & EMERGENCY CONTACTS'),
    wParagraph(
      wText('Quick reference solutions to common operational scenarios:', { size: 21 }),
      { spaceBefore: 60, spaceAfter: 100 }
    )
  );

  const troubleHeaders = ['Symptom / Operational Scenario', 'Root Cause Analysis', 'Step-by-Step Resolution'];
  const troubleRows = [
    [
      wParagraph(wText('Admin passcode rejected', { bold: true, size: 18 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('Typo, caps lock enabled, or incorrect casing.', { size: 18 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('Passcodes are case-sensitive. Enter exactly: hasi@123, admin@123, or rockone@123 in lowercase.', { size: 18 }), { spaceBefore: 40, spaceAfter: 40 })
    ],
    [
      wParagraph(wText('Website shows offline or database error', { bold: true, size: 18 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('Local server process halted or network connectivity lost.', { size: 18 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('Open terminal in project directory and run node server/server.js. Verify Turso Cloud connects with code 0.', { size: 18 }), { spaceBefore: 40, spaceAfter: 40 })
    ],
    [
      wParagraph(wText('Old images or text still visible in browser', { bold: true, size: 18 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('Browser cached previous version of JavaScript/CSS assets.', { size: 18 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('Perform a hard refresh: Press Ctrl + F5 (Windows) or Cmd + Shift + R (Mac) to bypass local cache.', { size: 18 }), { spaceBefore: 40, spaceAfter: 40 })
    ],
    [
      wParagraph(wText('Bank slip image fails to preview in Orders Desk', { bold: true, size: 18 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('Patron uploaded unsupported file format or corrupted attachment.', { size: 18 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('Contact patron directly via WhatsApp (+94 77 320 9950) to request a fresh transfer receipt photo.', { size: 18 }), { spaceBefore: 40, spaceAfter: 40 })
    ],
    [
      wParagraph(wText('Tour slot displays as full unexpectedly', { bold: true, size: 18 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('Slot maximum guest allocation capacity was reached.', { size: 18 }), { spaceBefore: 40, spaceAfter: 40 }),
      wParagraph(wText('Open Tour Operations desk in Admin, increase capacity limit for that slot, or reallocate visitors to an adjacent time slot.', { size: 18 }), { spaceBefore: 40, spaceAfter: 40 })
    ]
  ];
  bodyElements.push(wTable(troubleHeaders, troubleRows, [2600, 2600, 4160]));

  bodyElements.push(
    wHeading2('Technical Support & Developer Handover Contacts'),
    wCallout([
      wParagraph([wText('Lead System Architect: ', { bold: true }), wText('Axentra Tech Software Solutions')]),
      wParagraph([wText('Developer Web Portal: ', { bold: true }), wText('https://www.axentratech.com/', { color: '8C6B2D' })]),
      wParagraph([wText('Estate Operational WhatsApp: ', { bold: true }), wText('+94 77 320 9950')]),
      wParagraph([wText('Master System Email: ', { bold: true }), wText('rockonewild@gmail.com')]),
      wParagraph([wText('Status: ', { bold: true }), wText('Officially Approved for Client Handover & Operational Training • November 2026', { italic: true })], { spaceBefore: 40 })
    ], 'SUPPORT & ESCALATION DIRECTORY', '1A3626', 'F0FFF4')
  );

  // Section Properties (Letter size, 1 inch margins)
  const sectPr = `
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/>
      <w:cols w:space="720"/>
      <w:docGrid w:linePitch="360"/>
    </w:sectPr>
  `;

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${bodyElements.join('\n')}
    ${sectPr}
  </w:body>
</w:document>`;
}

// Generate package files
function buildPackage() {
  const buildDir = path.join(__dirname, '..', 'build_docx');
  const wordDir = path.join(buildDir, 'word');
  const relsDir = path.join(buildDir, '_rels');
  const wordRelsDir = path.join(wordDir, '_rels');

  if (fs.existsSync(buildDir)) {
    fs.rmSync(buildDir, { recursive: true, force: true });
  }

  fs.mkdirSync(buildDir, { recursive: true });
  fs.mkdirSync(wordDir, { recursive: true });
  fs.mkdirSync(relsDir, { recursive: true });
  fs.mkdirSync(wordRelsDir, { recursive: true });

  // 1. [Content_Types].xml
  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>
</Types>`;
  fs.writeFileSync(path.join(buildDir, '[Content_Types].xml'), contentTypesXml, 'utf8');

  // 2. _rels/.rels
  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;
  fs.writeFileSync(path.join(relsDir, '.rels'), rootRelsXml, 'utf8');

  // 3. word/_rels/document.xml.rels
  const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>
</Relationships>`;
  fs.writeFileSync(path.join(wordRelsDir, 'document.xml.rels'), docRelsXml, 'utf8');

  // 4. word/settings.xml
  const settingsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:zoom w:percent="100"/>
  <w:defaultTabStop w:val="720"/>
</w:settings>`;
  fs.writeFileSync(path.join(wordDir, 'settings.xml'), settingsXml, 'utf8');

  // 5. word/styles.xml
  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>
        <w:sz w:val="22"/>
        <w:color w:val="2D3748"/>
        <w:lang w:val="en-US"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:before="60" w:after="60" w:line="260" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>

  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
  </w:style>

  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr>
      <w:spacing w:before="360" w:after="120"/>
      <w:outlineLvl w:val="0"/>
    </w:pPr>
    <w:rPr>
      <w:rFonts w:ascii="Georgia" w:hAnsi="Georgia"/>
      <w:b/>
      <w:sz w:val="32"/>
      <w:color w:val="1A3626"/>
    </w:rPr>
  </w:style>

  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr>
      <w:spacing w:before="240" w:after="80"/>
      <w:outlineLvl w:val="1"/>
    </w:pPr>
    <w:rPr>
      <w:rFonts w:ascii="Georgia" w:hAnsi="Georgia"/>
      <w:b/>
      <w:sz w:val="26"/>
      <w:color w:val="8C6B2D"/>
    </w:rPr>
  </w:style>

  <w:style w:type="paragraph" w:styleId="Heading3">
    <w:name w:val="heading 3"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr>
      <w:spacing w:before="180" w:after="60"/>
      <w:outlineLvl w:val="2"/>
    </w:pPr>
    <w:rPr>
      <w:b/>
      <w:sz w:val="22"/>
      <w:color w:val="2D3748"/>
    </w:rPr>
  </w:style>
</w:styles>`;
  fs.writeFileSync(path.join(wordDir, 'styles.xml'), stylesXml, 'utf8');

  // 6. word/document.xml
  const documentXml = buildDocumentXml();
  fs.writeFileSync(path.join(wordDir, 'document.xml'), documentXml, 'utf8');

  console.log('OpenXML files generated successfully in:', buildDir);
}

buildPackage();
