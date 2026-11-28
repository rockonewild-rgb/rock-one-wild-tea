# ROCK ONE WILD TEA (PVT) LIMITED
## OFFICIAL SYSTEM USER GUIDELINE & CLIENT HANDOVER MANUAL
**Version:** 3.89 — Production Release  
**Estate Location:** Ettampitiya, Wellawela, Gannilawaththa, 90140, Uva Medium Region, Sri Lanka  
**Official Web Domain:** [https://rockonewildtea.com](https://rockonewildtea.com)  
**Local Development Address:** [http://localhost:3000](http://localhost:3000)  
**Concierge & WhatsApp Operations:** +94 77 320 9950 | [rockonewild@gmail.com](mailto:rockonewild@gmail.com)  
**Target Audience:** Estate Owners, General Managers, Tea Sommeliers, Front-Desk Concierge, and Web Operations Administrators

---

## TABLE OF CONTENTS
1. [Executive Overview & Architecture](#1-executive-overview--architecture)
2. [Complete Website Sitemap & Navigation Map](#2-complete-website-sitemap--navigation-map)
3. [Customer-Facing Touchpoints & Workflows](#3-customer-facing-touchpoints--workflows)
   - 3.1 [Artisanal Tea Catalog & E-Commerce Checkout](#31-artisanal-tea-catalog--e-commerce-checkout)
   - 3.2 [Estate Tour & Gongfu Cupping Reservation Engine](#32-estate-tour--gongfu-cupping-reservation-engine)
   - 3.3 [Numbered Collector Chests & Wax Seal Customizer](#33-numbered-collector-chests--wax-seal-customizer)
   - 3.4 [Biochemical Science & Germplasm Lab Report](#34-biochemical-science--germplasm-lab-report)
   - 3.5 [Verified Guest Ratings & Connoisseur Reflections](#35-verified-guest-ratings--connoisseur-reflections)
   - 3.6 [International Multilingual Selector](#36-international-multilingual-selector)
4. [Estate Admin Panel & HQ Concierge Console](#4-estate-admin-panel--hq-concierge-console)
   - 4.1 [Security, Authentication & Master Passcodes](#41-security-authentication--master-passcodes)
   - 4.2 [2-Tier Categorized Executive Navigation](#42-2-tier-categorized-executive-navigation)
   - 4.3 [🛒 Category 1: Commerce & Bookings Desks](#43--category-1-commerce--bookings-desks)
   - 4.4 [📦 Category 2: Catalog & Inventory Desks](#44--category-2-catalog--inventory-desks)
   - 4.5 [✨ Category 3: Content & Marketing Desks](#45--category-3-content--marketing-desks)
   - 4.6 [⚙️ Category 4: System & Settings Desks](#46--category-4-system--settings-desks)
5. [Live Celebratory Greeting: Adding & Editing Guide](#5-live-celebratory-greeting-adding--editing-guide)
6. [Cloud Database Infrastructure & Backups](#6-cloud-database-infrastructure--backups)
7. [Daily Staff Operational Checklists](#7-daily-staff-operational-checklists)
8. [Troubleshooting & Emergency Contacts](#8-troubleshooting--emergency-contacts)

---

## 1. EXECUTIVE OVERVIEW & ARCHITECTURE

The **Rock One Wild Tea** digital ecosystem is a high-performance single-page web application engineered specifically for a single-estate luxury Ceylon tea producer. It bridges authentic generational artisan traditions with high-availability cloud infrastructure.

### Core Architectural Pillars
* **Frontend:** Native vanilla ES6+ web application styled with luxury publication aesthetics (warm imperial golds, forest greens, crisp ivory surfaces, and serif typography).
* **Backend:** Node.js Express server running on port `3000`.
* **Database:** **Turso Cloud (libSQL)** distributed database (`aws-ap-southeast-1`), hosting 13 master relational tables.
* **Storage & Images:** Optimized responsive WebP assets with automatic JPEG fallback handlers.
* **Security:** Session-based authentication with master cryptographic token exchange, hashed password storage, and role-based access control.

---

## 2. COMPLETE WEBSITE SITEMAP & NAVIGATION MAP

All main sections are accessible via high-level URL anchors or top-navigation links.

| Section Name | Live Production Path | Local Development Path | Purpose |
| :--- | :--- | :--- | :--- |
| **Home / Sanctuary** | `https://rockonewildtea.com/#home` | `http://localhost:3000/#home` | Hero visual showcase, estate heritage, artisan philosophy, and featured reserve teas. |
| **Artisanal Catalog** | `https://rockonewildtea.com/#products` | `http://localhost:3000/#products` | Interactive retail tea tin purchasing, category filtering, cart, and drawer checkout. |
| **Tour Reservations** | `https://rockonewildtea.com/#tours` | `http://localhost:3000/#tours` | Hand-plucking experiences, Gongfu cupping calendar, hourly slot reservations, and estate map. |
| **Collector Chests** | `https://rockonewildtea.com/#reserve` | `http://localhost:3000/#reserve` | Bespoke numbered Ceylon Teak chests, custom wax seal selection, monogramming, and quotation desk. |
| **Biochemical Science** | `https://rockonewildtea.com/#science` | `http://localhost:3000/#science` | NSF laboratory certified polyphenol/antioxidant analyses and comparative germplasm data. |
| **Estate Gallery** | `https://rockonewildtea.com/#gallery` | `http://localhost:3000/#gallery` | High-resolution photography archive covering estate terroir, artisan hands, and orthodox machinery. |
| **Concierge & Contact** | `https://rockonewildtea.com/#contact` | `http://localhost:3000/#contact` | Direct inquiries, B2B wholesale lookbook, WhatsApp desk, and Google Maps directions. |
| **Estate Admin HQ** | `https://rockonewildtea.com/#admin` | `http://localhost:3000/#admin` | Protected operational console for managing orders, tours, inventory, content, and users. |

### Technical & REST API Endpoints
* **API Health Check:** `http://localhost:3000/api/health` — Returns JSON status, server time, and Turso Cloud connectivity.
* **Orders Engine:** `http://localhost:3000/api/orders` — Submits and lists orders with bank slip images.
* **Tour Booking Engine:** `http://localhost:3000/api/tours` — Queries slot availability and processes visitor deposits.
* **Coupons Endpoint:** `http://localhost:3000/api/coupons` — Validates promo codes and privilege discounts.
* **Reviews Moderation:** `http://localhost:3000/api/reviews` — Stores and queries verified guest ratings.
* **Database Snapshot:** `http://localhost:3000/api/admin/backup` — Full JSON export of all 13 cloud tables.

---

## 3. CUSTOMER-FACING TOUCHPOINTS & WORKFLOWS

### 3.1 Artisanal Tea Catalog & E-Commerce Checkout (Step-by-Step)
* **Location:** `/#products`
* **Complete Step-by-Step Customer Journey:**
  1. **Browse Teas:** The patron navigates to `/#products` and browses the artisanal single-estate tea collection (*Golden Curl, Imperial Silver Tips, White Peony, Emerald Green Tea, Montane Orthodox Black*). Patrons can filter by category pills (*All, Black Tea, White Tea, Green Tea, Artisan Blends*).
  2. **Select Tin Weight:** On the selected product card, the customer clicks their preferred tin weight: **50g**, **100g**, or **250g**. The price updates immediately in real-time.
  3. **Add to Cart:** Clicking the gold **"Add to Cart"** button opens the slide-out Cart Drawer (`#cart-drawer`) from the right of the screen.
  4. **Review & Adjust Cart:** Inside the Cart Drawer:
     - Adjust quantities using the `+` and `-` buttons.
     - View the live subtotal calculated in USD ($) and LKR (₨).
  5. **Apply Promotional Coupon:**
     - Enter a promo code (e.g., `ESTATE25`, `HOLIDAY15`) in the coupon text field.
     - Click **"Apply"** — the discount percentage is deducted instantly with a gold confirmed badge.
  6. **Proceed to Checkout:** Click the **"Proceed to Checkout"** button to open the checkout drawer.
  7. **Enter Customer & Delivery Details:**
     - Full Name
     - Email Address
     - WhatsApp / Phone Number (including country code)
     - Delivery Address, City, Postal Code, and Country
  8. **Select Payment Method:**
     - **Option A: Direct Bank Wire / Online Deposit Transfer:**
       - The drawer displays the official estate bank credentials (Bank Name, Branch, Account Number, Account Name).
       - Patron completes the transfer via their mobile banking app or ATM deposit.
       - Patron clicks **"Upload Transfer Slip / Receipt Screenshot"** and attaches an image (`.jpg`, `.png`, `.jpeg`).
     - **Option B: Online Payment Gateway / Card Link:**
       - Patron clicks through to complete payment via secure payment link.
  9. **Submit Order:** Click **"Confirm Order & Submit"**.
  10. **Order Confirmation & WhatsApp Sync:**
      - The screen displays a luxury order confirmation voucher containing the unique Order Reference ID (e.g., `PRD-prod-rock-one-black-tea-4431`).
      - Patron can click **"Send to WhatsApp Concierge"** to send their order receipt directly to estate staff at `+94 77 320 9950`.
      - The order and uploaded slip immediately sync to the Turso Cloud database and appear in the Admin Orders Desk.

---

### 3.2 Estate Tour & Gongfu Cupping Reservation Engine (Step-by-Step)
* **Location:** `/#tours`
* **Star Experience:** *"Strap On A Traditional Basket & Hand-Pluck Fresh Ceylon Tea With Master Estate Artisans"*.
* **Complete Step-by-Step Booking Workflow:**
  1. **Navigate to Tours:** Visitor clicks **"Tours"** in the top navigation or visits `https://rockonewildtea.com/#tours`.
  2. **Review the 4-Stage Sensory Journey:**
     - *Stage 1:* Montane slope walk & traditional basket hand-plucking.
     - *Stage 2:* Orthodox factory machinery & bamboo trough withering.
     - *Stage 3:* Gongfu cupping room sensory analysis with estate tea sommeliers.
     - *Stage 4:* Artisan packaging & personalized reserve tin sealing.
  3. **Select Date of Visit:** On the interactive date picker (`#tour-date-picker`), the visitor chooses their desired calendar date (defaulted to tomorrow).
  4. **Select Daily Departure Time Slot:** Visitor picks from 4 daily slots:
     - **09:30 AM** (Morning Dew Plucking)
     - **11:00 AM** (Orthodox Factory & Processing)
     - **01:30 PM** (Gongfu Sensory Cupping)
     - **03:30 PM** (Twilight Mountain Stroll)
  5. **Select Guest Count:** Choose number of Adult and Child passes using the `+` / `-` guest count counters.
  6. **Launch Experience Allocation Drawer:** Click **"Proceed to Reserve Pass"**.
  7. **Review Reservation Details:** The drawer displays:
     - Selected date, time slot, and guest breakdown.
     - Dual-currency live pricing total in USD ($) and Sri Lankan Rupees (LKR ₨).
  8. **Enter Lead Guest Information:**
     - Lead Visitor Full Name
     - Email Address
     - WhatsApp Contact Number
     - Dietary Preferences (e.g., vegan, gluten-free) or Mobility Assistance Notes.
  9. **Payment & Deposit Confirmation:** Attach bank deposit receipt or choose online payment.
  10. **Receive Digital Pass Voucher:**
      - Unique Reservation ID generated (e.g., `TR-20261129-8821`).
      - Digital Pass Voucher generated with QR verification code and directions to Ettampitiya Estate.
      - Slot allocation is logged in Turso Cloud, locking out duplicate bookings.

### 3.3 Numbered Collector Chests & Wax Seal Customizer
* **Location:** `/#reserve`
* **Features:**
  - 10 strictly limited, hand-carved Ceylon Teakwood chest reserves with individual serial numbers.
  - Interactive seal customizer: Choice of **Imperial Gold**, **Forest Jade**, or **Ruby Burgundy** wax seals.
  - Personalized 2-letter brass monogram initials stamped into hot wax.
  - Generates instant bespoke quotation requests directly to the concierge team.

### 3.4 Biochemical Science & Germplasm Lab Report
* **Location:** `/#science`
* **Features:**
  - Laboratory certificate from the **National Science Foundation (NSF)**.
  - Interactive **Comparative Germplasm Analysis** table comparing Rock One Wild clones against standard commercial cultivars across Total Polyphenols, Catechins, Theaflavins, and Free Amino Acids.

### 3.5 Verified Guest Ratings & Connoisseur Reflections
* **Location:** `/#tours` &rarr; Section `#tour-reviews`
* **Workflow:**
  1. Visitors click **"★ Rate Your Experience"** to open the luxury rating drawer.
  2. Guests pick a 1 to 5 star rating, enter their name, hometown/country, and tasting reflections.
  3. Submissions post directly to `/api/reviews` and appear live in the Guest Reflections section with verified visit badges.

### 3.6 International Multilingual Selector
* Located in the website header (`#lang-selector-btn`).
* Supports **8 international languages**:
  - 🇬🇧 English (Default)
  - 🇱🇰 Sinhala (සිංහල)
  - 🇮🇳 Tamil (தமிழ்)
  - 🇫🇷 French (Français)
  - 🇩🇪 German (Deutsch)
  - 🇨🇳 Mandarin Chinese (中文)
  - 🇯🇵 Japanese (日本語)
  - 🇷🇺 Russian (Русский)
* Dynamic translation updates all titles, buttons, currencies, and descriptions instantly without page reload.

---

## 4. ESTATE ADMIN PANEL & HQ CONCIERGE CONSOLE

### 4.1 Security, Authentication & Master Passcodes
* **Access URL:** `/#admin`
* **Master Passcodes Accepted:**
  - `hasi@123`
  - `admin@123`
  - `rockone@123`
* **Session Persistence:** Once unlocked, access persists across browser tabs for 12 hours via encrypted session storage.
* **Locking the Panel:** Click **"Lock Panel"** in the top-right header to clear authentication immediately.
* **Passcode Modification:** Click **"Passcode"** in the header to change the operational access key.

---

### 4.2 2-Tier Categorized Executive Navigation
The console uses an organized 2-tier categorization bar:
1. **Category Filter Chips (Desktop/Tablet):**
   - **`All Desks (16)`** — Displays all administrative desks.
   - **`🛒 Commerce & Bookings (4)`** — Orders, Reservations, Quotes, and Tours.
   - **`📦 Catalog & Inventory (3)`** — Products, Gift Boxes, and Coupons.
   - **`✨ Content & Marketing (5)`** — Hero Slides, Gallery, Reviews, Inquiries, Announcements.
   - **`⚙️ System & Settings (4)`** — Themes, Seasons, Emails, User Accounts.
2. **Mobile Quick Selector:**
   - On smartphones, an `<optgroup>` dropdown (**"Navigate Admin Operations"**) allows one-handed switching between desks.

---

### 4.3 🛒 Category 1: Commerce & Bookings Desks

#### Desk 1: Orders Desk (`data-subtab="orders"`)
* **Purpose:** Process patron tea purchases and review uploaded bank transfer slips.
* **Key Features:**
  - Lists all transactions with Order Ref ID, Patron Name, Item Summary, Order Total (USD/LKR), and Payment Type.
  - **View Bank Slip:** Clicking the thumbnail opens high-resolution verification windows.
  - **Status Toggles:** Mark orders as `Processing`, `Verified & Paid`, `Dispatched`, or `Delivered`.
  - **WhatsApp Quick-Dispatch:** Pre-populates shipping notifications directly to the customer's phone number.

#### Desk 2: Active Reservations Log (`data-subtab="audits"`)
* **Purpose:** Master chronological register of all tour reservations and product orders.
* **Actions:** Filter by category, search by customer name/email, and click **"Export CSV"** to generate audit spreadsheets.

#### Desk 3: Gift Box Quotations & Links (`data-subtab="giftquotes"`)
* **Purpose:** Manage bespoke requests for handcrafted numbered teak tea chests.
* **Actions:** Enter custom quoted prices in USD, generate single-use payment links, and copy bespoke invitation messages to WhatsApp.

#### Desk 4: Tour Operations & Slots (`data-subtab="tours"`)
* **Purpose:** Control daily visitor schedules and booking limits.
* **Actions:**
  - View daily manifest for each hourly slot (09:30 AM, 11:00 AM, 01:30 PM, 03:30 PM).
  - Adjust maximum guest capacities per slot.
  - Click **"Release All Slots"** at the start of each morning or after seasonal resets.

---

### 4.4 📦 Category 2: Catalog & Inventory Desks

#### Desk 5: Products Catalog Desk (`data-subtab="products"`)
* **Purpose:** Add, edit, and organize tea products available in the public catalog.
* **Fields:** Name, Category (Black, Green, White, Herbal), Harvest Elevation, Tasting Notes, Base Price (USD), Stock Availability.

#### Desk 6: Gift Boxes Desk (`data-subtab="boxes"`)
* **Purpose:** Manage the 10 strictly limited Collector Teakwood Chests.
* **Actions:** Mark individual chests as `Available`, `Reserved`, or `Enquiry Only`.

#### Desk 7: Coupons & Promo Codes Desk (`data-subtab="coupons"`)
* **Purpose:** Issue customer discounts, marketing vouchers, and seasonal promotional codes.
* **Fields:**
  - **Code:** e.g., `HARVEST20`, `ESTATE15`.
  - **Discount:** 1% to 90% OFF (with quick presets for 10%, 15%, 20%, 25%, 30%).
  - **Visibility:** `🌐 Public Offer` (visible on checkout screen) or `🔒 Private VIP Reward` (hidden; shared privately).
  - **Validity:** Start date, expiration date, and minimum spend requirements.
  - **WhatsApp Share:** 1-click VIP invite dispatch button.

---

### 4.5 ✨ Category 3: Content & Marketing Desks

#### Desk 8: Hero Slideshow Desk (`data-subtab="slides"`)
* **Purpose:** Add, remove, and reorder full-bleed slides on the website's main hero section.
* **Settings:** Image URL, headline text, lead description, and CTA button destinations.

#### Desk 9: Gallery Desk (`data-subtab="gallery"`)
* **Purpose:** Curate the visual terroir gallery (`/#gallery`).
* **Tags:** Sort photos under `Terroir & Slopes`, `Artisans & Hand-Plucking`, `Orthodox Factory`, and `Rare Packaging`.

#### Desk 10: Reviews & Ratings Desk (`data-subtab="reviews"`)
* **Purpose:** Moderate guest testimonials submitted through the Tour screen.
* **Actions:** Approve for public display, feature at the top of the list, or remove inappropriate submissions.

#### Desk 11: Private Reserve Inquiries (`data-subtab="inquiries"`)
* **Purpose:** Review inquiries submitted via the bespoke contact forms.
* **Actions:** Track customer contact details, custom notes, dietary requests, and resolution status.

#### Desk 12: Post Announcement Desk (`data-subtab="announcements"`)
* **Purpose:** Publish urgent estate bulletins, holiday closure notices, or new harvest arrival tickers.

---

### 4.6 ⚙️ Category 4: System & Settings Desks

#### Desk 13: Seasonal Themes Desk (`data-subtab="themes"`)
* Detailed in [Section 5](#5-live-celebratory-greeting-adding--editing-guide).

#### Desk 14: Season Transitions Desk (`data-subtab="seasons"`)
* **Purpose:** Execute annual or seasonal catalog rollovers (e.g., transition from *Uva Medium Quality Season* to *Winter Frost Harvest*).
* **Action:** Updates active catalog series and automatically resets collector box allocations to Enquiry Only.

#### Desk 15: Email Dispatch Monitor (`data-subtab="emails"`)
* **Purpose:** Verify delivery of automated customer receipts, order confirmations, and reservation vouchers.

#### Desk 16: User Accounts Desk (`data-subtab="users"`)
* **Purpose:** Manage registered user accounts, patron logins, and administrator profiles.
* **Features:**
  - Filter by login method: **Google Sign-In** or **Web Email ID**.
  - Filter by role: `Connoisseur Patron`, `Administrator`, `Estate Manager`, `Tea Sommelier`, `Concierge Desk`.
  - Actions: **Edit Profile**, **Key (Reset Password)**, or **Delete Account**.

---

### 4.7 Step-by-Step Practical Operator Workflows (How-To Guide)

#### Workflow A: How to Review an Order & Verify a Bank Transfer Slip
1. Log in to `/#admin` with passcode `hasi@123`.
2. Click **`🛒 Commerce & Bookings`** on the top filter bar, then click **`Orders`**.
3. Locate the new transaction in the table (marked as `Processing`).
4. Click on the uploaded bank receipt image thumbnail — a full-resolution preview modal expands.
5. Cross-reference the transfer amount, beneficiary account name, and reference code with the estate's bank statement.
6. In the status dropdown for that row, switch status from `Processing` to **`Verified & Paid`**.
7. Once packaged by the dispatch staff, switch status to **`Dispatched`**.
8. Click the **`WhatsApp Notify`** icon button on the order row — this automatically launches WhatsApp with a pre-formatted dispatch message containing the patron's name, Order Ref ID, and tracking details.

#### Workflow B: How to Manage Daily Tour Departure Slots & Capacity
1. Go to `/#admin` &rarr; **`🛒 Commerce & Bookings`** &rarr; **`Tours`**.
2. Review the daily schedule table for **09:30 AM**, **11:00 AM**, **01:30 PM**, and **03:30 PM**.
3. View current booked guest count vs maximum guest capacity for each slot.
4. To increase slot capacity during peak season, type the new limit into the **Max Capacity** field and click **Save**.
5. To close off a time slot (e.g., during factory maintenance or heavy rain), set capacity to `0` or toggle slot status to `Inactive`.
6. At the beginning of each morning opening, click **`Release All Slots`** to synchronize active slots for the upcoming schedule.

#### Workflow C: How to Add or Edit a Tea Product
1. Go to `/#admin` &rarr; **`📦 Catalog & Inventory`** &rarr; **`Products`**.
2. **To Edit Existing Product:** Click the **`Edit`** button on the product card. Update Base Price (USD), elevation (e.g., 4,200 ft), or tasting notes, then click **`Update Product`**.
3. **To Toggle Out of Stock:** Toggle the **`In Stock`** switch to off — the public product card immediately shows an elegant `Sold Out` badge and disables checkout.
4. **To Add New Tea:** Click **`+ Add New Product`**, enter Name, Category (Black, White, Green, Herbal), pricing, weight variations (50g, 100g, 250g), and upload/paste image URL, then click **`Save Product`**.

#### Workflow D: How to Create & Distribute a Promotional Coupon
1. Go to `/#admin` &rarr; **`📦 Catalog & Inventory`** &rarr; **`Coupons`**.
2. Click **`+ Create New Coupon`**.
3. Enter Coupon Code (e.g., `HARVEST20`, `ESTATE15`).
4. Choose Discount Rate: Click any quick preset button (**`10%`**, **`15%`**, **`20%`**, **`25%`**, **`30%`**) or type a custom percentage.
5. Set Visibility:
   - **`🌐 Public Offer`**: Banner displays on public cart drawer for all patrons.
   - **`🔒 Private VIP Reward`**: Invisible to regular visitors; shared only with privileged guests.
6. Click **`Save Coupon`**.
7. Click the **`WhatsApp Share`** button on the coupon card to send a pre-formatted VIP invitation message directly to high-value clients.

#### Workflow E: How to Moderate & Feature Customer Reviews
1. Go to `/#admin` &rarr; **`✨ Content & Marketing`** &rarr; **`Reviews`**.
2. Review newly submitted reflections from guests who completed estate tours.
3. Click **`✓ Approve`** to publish the review on the public `/#tours` review section.
4. Click **`★ Feature`** to pin exceptional 5-star testimonials to the top of the guest reflections carousel.
5. If spam or inappropriate text is found, click **`✕ Remove`** to delete the submission.

#### Workflow F: How to Take a Cloud Database Backup & Secure the Console
1. At the end of every business day, open `/#admin`.
2. In the top-right header, click the **`Backup`** button (Download icon).
3. The server immediately compiles all 13 tables into a JSON file: `rock_one_wild_tea_backup_YYYY-MM-DD.json`. Save this file to the estate backup folder or Google Drive.
3. Click the red **`Lock Panel`** button in the header.
4. Authentication tokens are wiped immediately from session storage, securing estate data from unauthorized access.

---

## 5. LIVE CELEBRATORY GREETING: ADDING & EDITING GUIDE

The website features an ambient top banner that displays dynamic celebratory greetings for international seasons and cultural holidays (Christmas, New Year, Sinhala & Tamil New Year, Ramadan, etc.).

Administrators can customize or edit this greeting message for **any theme** through two distinct methods:

### Method A: Editing an Individual Theme's Greeting Directly on Its Card
1. Open `#admin` and navigate to `⚙️ System & Settings` &rarr; **`Seasonal Themes`**.
2. Scroll to the theme cards grid and locate the target occasion (e.g., *Christmas & Festive Winter*, *Sakura Spring*, *Lunar New Year*).
3. Find the **`Live Celebratory Greeting:`** box on the card.
4. Click the **`Edit`** button (pencil icon) in the top-right corner of the greeting box.
5. An inline editor will expand:
   - Type your custom celebratory message into the textarea.
   - Example: `"Joyous Seasonal Holiday Greetings from the Rock One Tea Artisans! Enjoy 15% OFF Numbered Reserve Teak Chests."`
6. Click **`✓ Save Greeting`**.
7. The card immediately updates with your custom text and displays a gold **`Customized`** badge.
8. If that theme is currently active on the website, the top banner updates live immediately!
9. To revert to the factory original default at any time, simply click **`🔄 Reset`**.

### Method B: Live Control Bar with Quick Presets
1. At the top of the Seasonal Themes desk, locate the **`Live Festive Banner & Atmospheric Controls`** card.
2. In the text input field, type any custom message, or click any of the **Quick Presets** pills:
   - **Heritage Terroir:** `"Welcome to Rock One Wild Tea • Artisanal Ceylon Harvest from Our Mountain Rock Terroir"`
   - **Christmas & Holidays:** `"Merry Christmas & Happy Holidays from Rock One Wild Tea • Limited Reserve Festive Vouchers Live"`
   - **New Year Season:** `"Happy New Year! Celebrate Fresh Single-Estate Montane Harvests with Limited Edition Collector Chests"`
   - **Sinhala & Tamil New Year:** `"Subha Aluth Avuruddak Wewa! Traditional Ceylon Sinhala & Tamil New Year Harvest Special"`
   - **Ramadan & Eid:** `"Ramadan Kareem & Eid Mubarak • Pure Single-Origin Gongfu Offerings for Blessed Gatherings"`
3. The live character counter will display your text length.
4. Check or uncheck **"Show Top Festive Banner"** and **"Ambient Particle Atmosphere"** (snowflakes, falling golden leaves, or celebratory sparkles).
5. Click **`Save Active Greeting & Controls`**. The storefront will reflect your changes instantaneously.

---

## 6. CLOUD DATABASE INFRASTRUCTURE & BACKUPS

### Database Architecture
* **Provider:** Turso Cloud (libSQL)
* **Instance Endpoint:** `libsql://tea-factory-db-rockonewild.aws-ap-southeast-1.turso.io`
* **Health Check URL:** `http://localhost:3000/api/health`
* **Zero Local File Dependencies:** All records persist in cloud storage, ensuring seamless data survival across machine reboots, server redeployments, and device changes.

### Daily Backup Procedure
1. Log in to the Admin Panel (`/#admin`).
2. In the top-right header card, click **`Backup`** (Download icon).
3. The server immediately compiles all 13 tables into a structured JSON file:
   - File format: `rock_one_wild_tea_backup_YYYY-MM-DD.json`
4. Store this file in the estate's secure Google Drive or backup folder.

### Restoration Procedure
1. In the Admin Panel header, click **`Restore`** (Alert/Upload icon).
2. Select your verified `.json` backup file.
3. The system will validate schema integrity and synchronize all tables with the cloud database.

---

## 7. DAILY STAFF OPERATIONAL CHECKLISTS

### Morning Opening Checklist (08:30 AM)
- [ ] Check API Health: Open `http://localhost:3000/api/health` and verify `"tursoHealth": { "success": true }`.
- [ ] Log in to Admin Console at `/#admin` using passcode `hasi@123`.
- [ ] Open **`Orders Desk`**: Check for overnight bank transfers or web orders. Verify payment slips and mark as `Verified & Paid`.
- [ ] Open **`Tour Operations`**: Check visitor guest count for the morning 09:30 AM & 11:00 AM slots. Brief the plucking guides and prepare traditional bamboo baskets.
- [ ] Verify **`Seasonal Themes`**: Ensure active seasonal banner reflects current day's celebration or promotion.

### Afternoon Operations (01:30 PM)
- [ ] Review **`Private Reserve Inquiries`**: Respond to bespoke teak chest requests via WhatsApp (`+94 77 320 9950`).
- [ ] Review **`Tour Operations`**: Check afternoon 02:00 PM & 04:00 PM session bookings.
- [ ] Check **`Coupons & Vouchers`**: Ensure active promotional codes are valid and dispatch VIP reward codes to high-value patrons.

### Evening Closing Checklist (06:00 PM)
- [ ] Moderate new guest reviews in **`Reviews & Ratings Desk`**.
- [ ] Finalize pending order fulfillment statuses (`Dispatched` / `Delivered`).
- [ ] Run **`Backup Database (JSON)`** and store a copy in estate archives.
- [ ] Click **`Lock Panel`** to secure administrative access.

---

## 8. TROUBLESHOOTING & EMERGENCY CONTACTS

| Symptom / Issue | Root Cause | Solution |
| :--- | :--- | :--- |
| **Passcode not accepted** | Typed incorrect passcode or uppercase characters. | Master passcodes are case-sensitive: enter `hasi@123`, `admin@123`, or `rockone@123`. |
| **Site shows offline or cannot connect to database** | Local server daemon stopped or machine rebooted without starting server. | Open terminal in project directory and run `node server/server.js`. Confirm `Turso Cloud (libSQL)` connected. |
| **Old images or descriptions still visible in browser** | Browser cached previous JavaScript/CSS bundle. | Press `Ctrl + F5` (Windows) or `Cmd + Shift + R` (Mac) to perform a hard reload and fetch latest assets (`v=3.89.14`). |
| **Bank slip image fails to preview** | Patron uploaded non-image file or invalid format. | Request patron send transfer confirmation directly to WhatsApp desk: `+94 77 320 9950`. |
| **Tour slot shows full unexpectedly** | Maximum guest capacity limit reached. | Open `Tour Operations Desk` in Admin and adjust slot capacity, or allocate guests to adjacent time slot. |

### Technical Support & Developer Handover
* **Lead System Architect:** Axentra Tech Software Solutions
* **Developer Web Portal:** [https://www.axentratech.com/](https://www.axentratech.com/)
* **Estate Operational WhatsApp:** +94 77 320 9950
* **Master System Email:** [rockonewild@gmail.com](mailto:rockonewild@gmail.com)

---
*Document officially approved for client handover & estate operational training.*
