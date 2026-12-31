/**
 * Tea Factory Luxury Portal - Central State Store
 * Backed by LocalStorage for data persistence.
 */

const DEFAULT_SEASONS = [
    "Royal Emerald Reserve",
    "Golden Leaf Selection",
    "Celestial Autumn Pearl",
    "Imperial Jasmine Blossom"
];

const DEFAULT_SEASONAL_THEMES = [
    {
        id: "classic",
        name: "Estate Heritage Gold",
        occasion: "Signature Year-Round",
        iconKey: "heritage",
        greetingTitle: "Welcome to Rock One Wild Tea",
        tagline: "Timeless Ceylon wild mountain forest terroir with warm Imperial Gold accents.",
        primaryColor: "#d4af37",
        goldLight: "#ffd875",
        bgDeep: "#040e08",
        accentColor: "#1a4d2e",
        bannerText: "Welcome to Rock One Wild Tea • Artisanal Ceylon Harvest from Our Mountain Rock Terroir",
        headerBadge: "Ceylon Estate",
        heroSubtitle: "Rock One Wild Tea (Pvt) Limited • Uva Medium Region",
        sommelierGreeting: "Greetings! Welcome to **Rock One Wild Tea Estate**. I am your **AI Tea Sommelier & Concierge**.\n\nPlease select any inquiry topic below for instant answers, or type your own question:",
        badge: "Estate Standard",
        effects: "none"
    },
    {
        id: "christmas",
        name: "Christmas & Festive Winter",
        occasion: "December • Year-End Festive Season",
        iconKey: "christmas",
        greetingTitle: "Merry Christmas & Happy Holidays!",
        tagline: "Royal velvet ruby burgundy, sparkling festive gold, and celebratory winter cheer.",
        primaryColor: "#f3ce72",
        goldLight: "#ffe8a1",
        bgDeep: "#140407",
        accentColor: "#8b182b",
        bannerText: "Merry Christmas & Happy Holidays! Complimentary Velvet Gift Packaging on All Numbered Teak Chests",
        headerBadge: "Festive Holiday Edition",
        heroSubtitle: "Holiday Festive Edition • Handcrafted Ceylon Mountain Reserve",
        sommelierGreeting: "**Season's Greetings & Happy Holidays!** Welcome to Rock One Wild Tea. May your festive season be warmed with our finest whole-leaf Ceylon harvests.\n\nHow may I assist your holiday gift reservations today?",
        badge: "Holiday Edition",
        effects: "snow"
    },
    {
        id: "newyear",
        name: "New Year Celebration",
        occasion: "January • Global New Year",
        iconKey: "newyear",
        greetingTitle: "Happy New Year 2026!",
        tagline: "Radiant midnight champagne gold and sparkling celebratory gala accents.",
        primaryColor: "#facc15",
        goldLight: "#fef08a",
        bgDeep: "#080914",
        accentColor: "#2563eb",
        bannerText: "Happy New Year 2026! May this year bring peace, good health & prosperous golden harvests",
        headerBadge: "New Year 2026 Edition",
        heroSubtitle: "New Year 2026 Collector Release • Limited Ledger Ceylon Reserve",
        sommelierGreeting: "**Happy New Year 2026!** Wishing you a year filled with tranquility, golden health, and memorable tea moments.\n\nExplore our fresh 2026 First Harvest collector allocations below:",
        badge: "New Year Edition",
        effects: "fireworks"
    },
    {
        id: "lunarnewyear",
        name: "Lunar New Year & Spring Festival",
        occasion: "Jan / Feb • Spring Festival & Lunar Holidays",
        iconKey: "lunarnewyear",
        greetingTitle: "Happy Lunar New Year • Spring Festival",
        tagline: "Auspicious imperial scarlet red, palace gold, and flourishing good fortune.",
        primaryColor: "#f59e0b",
        goldLight: "#fde047",
        bgDeep: "#180406",
        accentColor: "#dc2626",
        bannerText: "Gong Xi Fa Cai! Auspicious Imperial Golden Tips & Silver Tip Dragon Reserve for Prosperity",
        headerBadge: "Spring Festival Edition",
        heroSubtitle: "Spring Festival Dragon Reserve • Imperial First-Flush Harvest",
        sommelierGreeting: "**Gong Xi Fa Cai! Happy Lunar New Year!** May the Spring Festival bring you abundant wealth, longevity, and harmonious cups of wild Ceylon mountain tea.\n\nHow can I serve your spring celebration?",
        badge: "Spring Festival",
        effects: "lanterns"
    },
    {
        id: "avurudu",
        name: "Ceylon Sinhala & Tamil New Year",
        occasion: "April • Traditional Ceylon Harvest & Avurudu",
        iconKey: "avurudu",
        greetingTitle: "Subha Aluth Avuruddak Wewa • Happy New Year!",
        tagline: "Radiant solar gold, warm clay terracotta, and auspicious new harvest joy.",
        primaryColor: "#eab308",
        goldLight: "#fef08a",
        bgDeep: "#100c04",
        accentColor: "#ea580c",
        bannerText: "Subha Aluth Avuruddak Wewa / Iniya Puthandu Vazhthukkal! Auspicious Fresh Spring Ceylon Harvest",
        headerBadge: "Avurudu Harvest Edition",
        heroSubtitle: "Auspicious New Year Harvest • Traditional Uva Mountain Terroir",
        sommelierGreeting: "**Subha Aluth Avuruddak Wewa / Iniya Puthandu Vazhthukkal!** Welcome to our ancestral family estate. Celebrate the auspicious April harvest with freshly plucked Silver Tips.\n\nSelect a topic below:",
        badge: "Ceylon Heritage",
        effects: "avurudu"
    },
    {
        id: "diwali",
        name: "Diwali • Festival of Lights",
        occasion: "Oct / Nov • Deepavali & Festival of Lights",
        iconKey: "diwali",
        greetingTitle: "Shubh Deepavali • Happy Festival of Lights!",
        tagline: "Luminous diya saffron, imperial warm gold, and radiant festive glow.",
        primaryColor: "#f59e0b",
        goldLight: "#fde047",
        bgDeep: "#120804",
        accentColor: "#f97316",
        bannerText: "Shubh Deepavali! Illuminate your festivities with our rarest artisanal single-estate Ceylon teas",
        headerBadge: "Diwali Festive Reserve",
        heroSubtitle: "Festival of Lights Reserve • Luminous Golden Tips Edition",
        sommelierGreeting: "**Shubh Deepavali! Happy Festival of Lights!** May light, sweetness, and prosperity fill your home. Let us help you curate festive gift chests for family & connoisseurs.",
        badge: "Festival of Lights",
        effects: "diwali"
    },
    {
        id: "valentines",
        name: "Valentine's & Royal Romance",
        occasion: "February • Season of Romance",
        iconKey: "valentines",
        greetingTitle: "Happy Valentine's Day • Season of Romance",
        tagline: "Velvet ruby rose, delicate champagne blush, and exquisite romantic luxury.",
        primaryColor: "#fb7185",
        goldLight: "#fecdd3",
        bgDeep: "#14040a",
        accentColor: "#be123c",
        bannerText: "Happy Valentine's Day! The Luxury of Rare Ceylon Wild Tea for Someone Truly Special",
        headerBadge: "Royal Romance Edition",
        heroSubtitle: "Royal Romance Edition • Pure Handcrafted Artisanal Ceylon",
        sommelierGreeting: "**Happy Valentine's Season!** Discover the elegance of gifting handcrafted single-estate tea in individually numbered teak wood chests.\n\nHow may I assist your romantic selection?",
        badge: "Royal Romance",
        effects: "valentines"
    },
    {
        id: "earthday",
        name: "Earth Day & Rainforest Sanctuary",
        occasion: "April / June • World Environment & Rainforest Day",
        iconKey: "earthday",
        greetingTitle: "Happy Earth Day • Virgin Terroir Sanctuary",
        tagline: "Vibrant virgin rainforest emerald, fresh mountain mist, and botanical harmony.",
        primaryColor: "#34d399",
        goldLight: "#a7f3d0",
        bgDeep: "#03120a",
        accentColor: "#059669",
        bannerText: "Celebrating Earth Day: 100% Pesticide-Free, Virgin Canopy Wild Tea & Forest Conservation",
        headerBadge: "Rainforest Eco Edition",
        heroSubtitle: "Rainforest Sanctuary Reserve • 100% Virgin Forest Canopy Cultivation",
        sommelierGreeting: "**Happy Earth Day!** At Rock One Wild Tea, we nurture wild arbor tea bushes beneath protected mountain rock formations without chemicals or synthetic sprays.\n\nDiscover our sustainable story below:",
        badge: "Rainforest Eco",
        effects: "earthday"
    },
    {
        id: "halloween",
        name: "Halloween & Autumn Harvest",
        occasion: "October • Halloween & Autumn Harvest",
        iconKey: "halloween",
        greetingTitle: "A Bewitching Brew • Happy Halloween & Autumn Harvest",
        tagline: "Moody forest obsidian, glowing harvest amber, and mystical Ceylon mountain terroir.",
        primaryColor: "#f59e0b",
        goldLight: "#fde047",
        bgDeep: "#0a100c",
        accentColor: "#ea580c",
        bannerText: "A Bewitching Brew: From the Wild Forest Garden to Your Cup • Mystical Autumn Harvest Reserve",
        headerBadge: "Gothic Autumn Harvest",
        heroSubtitle: "Halloween & Autumn Harvest Reserve • Handcrafted Ceylon Mountain Garden",
        sommelierGreeting: "**Welcome to our Autumn Harvest Sanctuary!** Step into the mystical realm of Rock One Wild Tea. Discover our spiced black teas and rare whole-leaf harvests aged in solid teak chests.\n\nHow may I assist your autumn reservation?",
        badge: "Autumn Harvest",
        effects: "halloween"
    }
];

const DEFAULT_ANNOUNCEMENTS = [
    {
        id: 1,
        title: "The Launch of Golden Leaf Selection",
        date: "August 15, 2026",
        content: "Discover our premium Gold-tipped black tea, harvested under the full moon from our highest estate slopes. Exclusively available in Series 3.",
        tag: "New Release",
        premium: true,
        image: "images/1 (28).jpeg"
    },
    {
        id: 2,
        title: "Exclusive Private Tasting Session",
        date: "September 02, 2026",
        content: "We are hosting an exclusive private tasting session for tea connoisseurs. Learn the art of tea brewing from our Master Tea Sommelier. Limited slots available.",
        tag: "Event",
        premium: false,
        image: "images/1 (5).jpeg"
    },
    {
        id: 3,
        title: "Factory Estate Tour Bookings Open",
        date: "Ongoing",
        content: "Take a step back in time. Explore our family boutique tea factory, walk through our wild forest garden, and witness handcrafted orthodox processing first-hand.",
        tag: "Announcement",
        premium: true,
        image: "images/1 (14).jpeg"
    }
];

const DEFAULT_GALLERY_IMAGES = [
    {
        id: "g_est_01",
        src: "images/1 (1).jpeg",
        caption: "Wild Arbor Tea Garden Nestled Under Large Rock Formation in Ettampitiya",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_02",
        src: "images/1 (2).jpeg",
        caption: "Forested Mountain Terroir at 1,240m Elevation — Uva Medium Region",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_03",
        src: "images/1 (3).jpeg",
        caption: "Generational Family Estate Tea Cultivation & Hand Care",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_04",
        src: "images/1 (4).jpeg",
        caption: "Traditional Boutique Family Factory Production Sanctuary",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_05",
        src: "images/1 (5).jpeg",
        caption: "Tender Green Shoot Selection & Fresh Morning Dew Harvest",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_07",
        src: "images/1 (7).jpeg",
        caption: "Artisanal Ceylon Tea Leaf Withering & Gentle Handling",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_08",
        src: "images/1 (8).jpeg",
        caption: "Highland Forest Canopy & Native Mountain Biodiversity",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_09",
        src: "images/1 (9).jpeg",
        caption: "Fragrant Cedar Trough Mountain Air-Withering Room",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_10",
        src: "images/1 (10).jpeg",
        caption: "Traditional Brass Table Orthodox Rolling Process",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_12",
        src: "images/1 (12).jpeg",
        caption: "Calibrated Wood-Fired Curing & Essential Oil Locking",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_13",
        src: "images/1 (13).jpeg",
        caption: "Artisanal Loose Leaf Sorting, Sifting & Visual Grading",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_14",
        src: "images/1 (14).jpeg",
        caption: "Working Family Tea Factory Machinery & Orthodox Craft",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_15",
        src: "images/1 (15).jpeg",
        caption: "Sommelier Cupping & Amber Tea Liquor Evaluation",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_16",
        src: "images/1 (16).jpeg",
        caption: "Numbered Solid Teak Wood Collector Gift Chests (1 to 10)",
        tag: "Packaging & Reserves"
    },
    {
        id: "g_est_17",
        src: "images/1 (17).jpeg",
        caption: "Pure Ceylon Orthodox Whole Loose-Leaf Finished Grade",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_18",
        src: "images/1 (18).jpeg",
        caption: "Forested Rock Formation Slope & Wild Tea Terraces",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_19",
        src: "images/1 (19).jpeg",
        caption: "Freshly Harvested Wild Tea Leaves in Handcrafted Bamboo Baskets",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_20",
        src: "images/1 (20).jpeg",
        caption: "Small-Batch Handcrafted Production in Family Factory",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_21",
        src: "images/1 (21).jpeg",
        caption: "Uva Medium Region Signature Whole-Leaf Liquor Character",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_22",
        src: "images/1 (22).jpeg",
        caption: "Panoramic View of the Wellawela Mountain Ridges at Dawn",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_23",
        src: "images/1 (23).jpeg",
        caption: "Artisanal Hand-Rolling & Leaf Twisting Demonstration",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_24",
        src: "images/1 (24).jpeg",
        caption: "Golden Tips & Silver Needles Reserve Quality Inspection",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_25",
        src: "images/1 (25).jpeg",
        caption: "Natural Highland Sun-Drying & Gentle Air Curing",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_26",
        src: "images/1 (26).jpeg",
        caption: "Wild Botanical Forest Micro-Ecosystem in Ettampitiya",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_27",
        src: "images/1 (27).jpeg",
        caption: "Small-Batch Master Roasting & Aroma Development",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_28",
        src: "images/1 (28).jpeg",
        caption: "Signature Ceylon Black & Green Tea Whole Leaf Reserve",
        tag: "Estate & Harvest"
    },
    {
        id: "g_est_29",
        src: "images/1 (29).jpeg",
        caption: "Estate Factory Grounds & Tea Tasting Garden Pavilion",
        tag: "Estate & Harvest"
    },
    {
        id: "g_box_02",
        src: "images/Gift box 2.jpeg",
        caption: "Handcrafted Solid Teak Wood Gift Chest Packaging",
        tag: "Packaging & Reserves"
    },
    {
        id: "g_wa_01",
        src: "images/WhatsApp Image 2026-08-13 at 10.50.29 AM.jpeg",
        caption: "Rock One Wild Tea Family Estate & Forest Garden",
        tag: "Estate & Harvest"
    }
];

const DEFAULT_TOUR_GALLERY_ITEMS = [
    {
        id: "tp_01",
        sort_order: 1,
        src: "images/Tour/web/tourist_plucking_experience.webp",
        category: "tourist",
        tag: "Tourist Experience",
        title: "Hands-On Plucking with Traditional Bamboo Baskets",
        desc: "Visitors discovering authentic Ceylon tea plucking, smelling fresh tender two leaves and a bud on our scenic hillside slopes.",
        enabled: true
    },
    {
        id: "tp_02",
        sort_order: 2,
        src: "images/Tour/web/IMG_6683.HEIC.webp",
        category: "mountain",
        tag: "Mountain Landscape",
        title: "Sunbeams Over Misty Uva Medium Slopes",
        desc: "High-elevation montane landscape overlooking our single-estate sanctuary in Ettampitiya.",
        enabled: true
    },
    {
        id: "tp_03",
        sort_order: 3,
        src: "images/Tour/web/IMG_7503.HEIC.webp",
        category: "mountain",
        tag: "Tea Terroir",
        title: "Lush Terraced Slopes of Rock One Tea Garden",
        desc: "Sloping contours nurtured by mineral-rich soil and cool mountain mist at 3,000–5,000 ft.",
        enabled: true
    },
    {
        id: "tp_04",
        sort_order: 4,
        src: "images/Tour/web/IMG_3433.webp",
        category: "mountain",
        tag: "Estate Landmark",
        title: "Rock One Cliff Summit Vista (1,320m)",
        desc: "The iconic mountain cliff overlooking the deep valley that gives our wild tea its name.",
        enabled: true
    },
    {
        id: "tp_05",
        sort_order: 5,
        src: "images/Tour/web/IMG_6711.HEIC.webp",
        category: "harvest",
        tag: "Imperial Pluck",
        title: "Two Leaves and a Bud",
        desc: "The golden standard of handcrafted Ceylon tea: selecting only the youngest tender shoot.",
        enabled: true
    },
    {
        id: "tp_06",
        sort_order: 6,
        src: "images/Tour/web/IMG_3787.HEIC.webp",
        category: "harvest",
        tag: "Artisan Harvest",
        title: "Fresh Harvest in Traditional Bamboo Basket",
        desc: "Hand-picked whole emerald leaves resting in a woven bamboo tattuwa prior to withering.",
        enabled: true
    },
    {
        id: "tp_07",
        sort_order: 7,
        src: "images/Tour/web/IMG_3816.HEIC.webp",
        category: "craft",
        tag: "Traditional Processing",
        title: "Bamboo Withering Trays",
        desc: "Slow, natural ambient withering allowing leaves to soften and develop complex floral precursors.",
        enabled: true
    },
    {
        id: "tp_08",
        sort_order: 8,
        src: "images/Tour/web/IMG_4723.HEIC.webp",
        category: "cupping",
        tag: "Tea Ceremony",
        title: "Ceremonial Gongfu Teaware Setup",
        desc: "Porcelain gaiwans, aroma cups, and bamboo tea tray ready for multi-infusion tasting.",
        enabled: true
    },
    {
        id: "tp_09",
        sort_order: 9,
        src: "images/Tour/web/IMG_7663.HEIC.webp",
        category: "cupping",
        tag: "Sensory Cupping",
        title: "Golden Amber Ceylon Tea Infusion",
        desc: "Clear, luminous liquor poured into tasting cups, revealing floral sweetness and deep honey notes.",
        enabled: true
    },
    {
        id: "tp_10",
        sort_order: 10,
        src: "images/Tour/web/IMG_3955.HEIC.webp",
        category: "cupping",
        tag: "Golden Hour Ritual",
        title: "Sunset Toast with Glass Teapot",
        desc: "Savoring handcrafted hot black tea against glowing mountain clouds over the valley.",
        enabled: true
    },
    {
        id: "tp_11",
        sort_order: 11,
        src: "images/Tour/web/IMG_7619.HEIC.webp",
        category: "cupping",
        tag: "Tea Host Welcome",
        title: "Warm Hospitality in the Tea Pavilion",
        desc: "Guided conversation, cupping techniques, and questions answered by our family tea makers.",
        enabled: true
    }
];

const DEFAULT_HERO_SLIDES = [
    {
        id: "slide_01",
        image: "images/hero_slide_1.jpg?v=3.90.0",
        subtitle: "ROCK ONE WILD TEA • A Family-Owned Ceylon Tea Estate",
        title: "<span class=\"hero-title-top\">From Our Wild Forest</span><span class=\"hero-title-bottom\">Tea Garden</span>",
        tagline: "Our Family Story",
        description: "Our story begins with a small family tea garden nestled beside the forests of Sri Lanka’s Uva region. Today, we continue our family tradition, personally caring for our tea and crafting every batch with passion.",
        enabled: true,
        isHeritage: true,
        ctaPrimaryText: "Book Experience &rarr;",
        ctaPrimaryTarget: "tours",
        ctaSecondaryText: "Explore Tea Shop",
        ctaSecondaryTarget: "catalog"
    },
    {
        id: "slide_02",
        image: "images/hero_slide_2.jpg?v=3.90.0",
        subtitle: "HANDCRAFTED • FAMILY PRODUCED • SMALL BATCH",
        title: "Small Estate.<br><span>Personal Craftsmanship.</span>",
        tagline: "What Makes Us Different",
        description: "From caring for our tea plants to selecting and processing the leaves, every step is personally handled by our family. We produce limited small batches, focusing on quality, care and the authentic character of Ceylon tea.",
        enabled: true,
        ctaPrimaryText: "Explore Tea Shop &rarr;",
        ctaPrimaryTarget: "catalog",
        ctaSecondaryText: "Experience the Tour",
        ctaSecondaryTarget: "tours"
    },
    {
        id: "slide_03",
        image: "images/hero_slide_3.jpg?v=3.90.0",
        subtitle: "ROCK ONE WILD TEA • TEA GARDEN & FACTORY TOURS",
        title: "Experience the World<br><span>of Ceylon Tea</span>",
        tagline: "Visit Our Tea Estate",
        description: "Discover our family tea factory, explore our beautiful tea garden and learn how Ceylon tea is made. Enjoy a personal journey into the world of tea, surrounded by the natural beauty of Sri Lanka.",
        enabled: true,
        ctaPrimaryText: "Book Estate Tour &rarr;",
        ctaPrimaryTarget: "tours",
        ctaSecondaryText: "Explore Tea Shop",
        ctaSecondaryTarget: "catalog"
    },
    {
        id: "slide_04",
        image: "images/hero_slide_4.jpg?v=3.90.0",
        subtitle: "GONGFU-STYLE BREWING • A UNIQUE TEA EXPERIENCE",
        title: "Discover the Art<br><span>of Gongfu Tea</span>",
        tagline: "Gongfu Tea Experience",
        description: "Experience the beauty of Gongfu-style brewing using our handcrafted premium Ceylon black tea. Discover how different brewing techniques reveal the tea’s delicate aromas, sweetness and distinctive character.",
        enabled: true,
        ctaPrimaryText: "Book Cupping Session &rarr;",
        ctaPrimaryTarget: "tours",
        ctaSecondaryText: "Shop Reserve Teas",
        ctaSecondaryTarget: "catalog"
    },
    {
        id: "slide_05",
        image: "images/hero_slide_5.jpg?v=3.90.0",
        subtitle: "SRI LANKA’S UVA REGION • SEASONAL TEA CHARACTER",
        title: "The Unique Character<br><span>of Uva Seasonal Tea</span>",
        tagline: "Uva Seasonal Tea",
        description: "Discover the distinctive character of Uva tea, shaped by the region’s unique climate and seasonal dry winds. Its characteristic aromatic profile makes Uva one of Sri Lanka’s most recognised tea-growing regions.",
        enabled: true,
        ctaPrimaryText: "Explore Seasonal Teas &rarr;",
        ctaPrimaryTarget: "catalog",
        ctaSecondaryText: "View Estate Terroir",
        ctaSecondaryTarget: "gallery"
    },
    {
        id: "slide_06",
        image: "images/hero_slide_6.jpg?v=3.90.0",
        subtitle: "TRADITIONAL TEA MAKING • SMALL-BATCH PRODUCTION",
        title: "Crafted by Hand.<br><span>Perfected with Care.</span>",
        tagline: "Our Handcrafted Tea",
        description: "Our premium black tea is carefully hand-rolled and traditionally processed in our small family factory. Every limited batch reflects our personal attention to craftsmanship, quality and the natural character of the leaf.",
        enabled: true,
        ctaPrimaryText: "Shop Handcrafted Teas &rarr;",
        ctaPrimaryTarget: "catalog",
        ctaSecondaryText: "Experience the Tour",
        ctaSecondaryTarget: "tours"
    },
    {
        id: "slide_07",
        image: "images/hero_slide_7.jpg?v=3.90.0",
        subtitle: "WILD FOREST SURROUNDINGS • UVA, SRI LANKA",
        title: "Where Tea Grows<br><span>Close to Nature</span>",
        tagline: "Living Alongside Nature",
        description: "Our tea garden lies alongside a beautiful forest landscape, where wildlife and nature remain part of everyday life. We care for our garden with a gentle approach, respecting the natural environment that surrounds us.",
        enabled: true,
        ctaPrimaryText: "Explore Our Garden &rarr;",
        ctaPrimaryTarget: "gallery",
        ctaSecondaryText: "Experience the Tour",
        ctaSecondaryTarget: "tours"
    },
    {
        id: "slide_08",
        image: "images/hero_slide_8.jpg?v=3.90.0",
        subtitle: "ROCK ONE WILD TEA • HANDCRAFTED PREMIUM BLACK TEA",
        title: "A Distinctive Taste<br><span>of Ceylon</span>",
        tagline: "Premium Ceylon Black Tea",
        description: "Discover our limited-production premium Ceylon black tea, crafted in the heart of Sri Lanka’s Uva region. Naturally sweet, smooth and aromatic, every cup tells the story of our family, our garden and our craftsmanship.",
        enabled: true,
        ctaPrimaryText: "Shop Premium Black Tea &rarr;",
        ctaPrimaryTarget: "catalog",
        ctaSecondaryText: "Visit Our Estate",
        ctaSecondaryTarget: "tours"
    },
    {
        id: "slide_09",
        image: "images/hero_slide_9.jpg?v=3.98.6",
        subtitle: "ROCK ONE WILD TEA • GIVING BACK TO SRI LANKA",
        title: "Every Cup Supports<br><span>Cancer Care in Sri Lanka</span>",
        tagline: "Supporting Cancer Hospital, Sri Lanka with Every Sale",
        description: "With every pack of Rock One Wild Tea you enjoy, our family estate donates a dedicated share of our sales proceeds directly to support Cancer Hospital, Sri Lanka — at no extra cost to you. Together, every handcrafted cup brings warmth and hope.",
        enabled: true,
        ctaPrimaryText: "Shop &amp; Support &rarr;",
        ctaPrimaryTarget: "catalog",
        ctaSecondaryText: "Our Story",
        ctaSecondaryTarget: "about"
    }
];

const DEFAULT_GONGFU_TOUR_SLOTS = [
    '8:30 AM - 9:30 AM',
    '9:30 AM - 10:30 AM',
    '10:30 AM - 11:30 AM',
    '11:30 AM - 12:30 PM',
    '12:30 PM - 1:30 PM',
    '1:30 PM - 2:30 PM',
    '2:30 PM - 3:30 PM',
    '3:30 PM - 4:30 PM',
    '4:30 PM - 5:30 PM',
    '5:30 PM - 6:30 PM'
];
const DEFAULT_SPECIAL_TOUR_SLOTS = ['9:30 AM', '11:30 AM', '2:00 PM'];
const DEFAULT_SPECIAL_SLOT_WINDOWS = {
    '9:30 AM': [570, 690],
    '11:30 AM': [690, 810],
    '2:00 PM': [840, 960]
};

const DEFAULT_TOUR_SETTINGS = {
    // 01. Main Experience: Gongfu-Style Black Tea Brewing Experience (8:30 AM – 7:00 PM, 1HR slots)
    packageName: "Gongfu-Style Black Tea Brewing Experience",
    packageSubtitle: "One-Hour Immersive Handcrafted Ceylon Black Tea Tasting",
    gongfuPackageName: "Gongfu-Style Black Tea Brewing Experience",
    gongfuSubtitle: "One-Hour Immersive Handcrafted Ceylon Black Tea Tasting",
    gongfuOperatingHours: "8:30 AM – 7:00 PM",
    gongfuSessionDuration: "1 Hour",
    gongfuPriceLkr: 1450,
    gongfuPriceUsd: 4.75,
    gongfuLocalPriceLkr: 1450,
    gongfuForeignPriceUsd: 4.75,
    gongfuForeignFreeEnabled: true,
    gongfuLocalFreeEnabled: false,
    gongfuMaxCapacity: 10,
    gongfuTimeSlots: [...DEFAULT_GONGFU_TOUR_SLOTS],
    gongfuPromoFreeEnabled: true,
    gongfuPromoEndDate: "",
    gongfuPromoLabel: "Seasonal Offer — Complimentary Estate Hospitality",

    // 02. Second Experience: ONE FAMILY. ONE ESTATE. ONE SPECIAL EXPERIENCE. (9:30 AM / 11:30 AM / 2:00 PM)
    specialPackageName: "ONE FAMILY. ONE ESTATE. ONE SPECIAL EXPERIENCE.",
    specialSubtitle: "One Estate. One Black Tea. Three Unique Experiences.",
    specialOperatingHours: "9:30 AM / 11:30 AM / 2:00 PM",
    specialSessionDuration: "Approximately 1.5–2 hours",
    specialPriceLkr: 1450,
    specialPriceUsd: 4.75,
    specialMaxCapacity: 10,
    specialTimeSlots: [...DEFAULT_SPECIAL_TOUR_SLOTS],

    priceLkr: 1450,
    priceUsd: 4.75,
    transportFeeUsd: 25.00,
    transportFeeLkr: 7625,
    maxCapacity: 10,
    oneGroupPerDay: true,
    timeSlots: [...DEFAULT_SPECIAL_TOUR_SLOTS],
    operatingDays: "Monday – Saturday (Advance Booking Required)",
    operatingHours: "8:30 AM – 7:00 PM",
    sessionDuration: "1 Hour (Gongfu) • ~1.5–2 Hours (Special Estate)",
    highlandTerroir: "Uva Region, Sri Lanka",
    locationSummary: "Ettampitiya • 29 km (~45 min) from Ella",
    bocAccount: "94945708",
    bocBeneficiary: "P.G.P.B.S. Thilakarathna",
    bocBranch: "Ettampitiya",
    whatsappHotline: "+94 77 320 9950",
    payOnArrivalEnabled: true,
    bankTransferEnabled: true,
    cashDepositEnabled: true
};

const CURRENCIES = {
    USD: { code: 'USD', symbol: '$', rate: 1.0, decimals: 2, label: 'USD ($)', symbolPosition: 'prefix' },
    EUR: { code: 'EUR', symbol: '€', rate: 0.92, decimals: 2, label: 'EUR (€)', symbolPosition: 'prefix' },
    GBP: { code: 'GBP', symbol: '£', rate: 0.78, decimals: 2, label: 'GBP (£)', symbolPosition: 'prefix' },
    LKR: { code: 'LKR', symbol: 'Rs ', rate: 305.0, decimals: 0, label: 'LKR (Rs)', symbolPosition: 'prefix' },
    AED: { code: 'AED', symbol: 'AED ', rate: 3.67, decimals: 2, label: 'AED (د.إ)', symbolPosition: 'prefix' }
};

const COUNTRY_CURRENCY_MAP = {
    'Sri Lanka': { code: 'LKR', symbol: 'Rs ', rate: 305.0, decimals: 0, name: 'Sri Lankan Rupee', flag: '🇱🇰' },
    'United States': { code: 'USD', symbol: '$', rate: 1.0, decimals: 2, name: 'US Dollar', flag: '🇺🇸' },
    'United Kingdom': { code: 'GBP', symbol: '£', rate: 0.79, decimals: 2, name: 'British Pound', flag: '🇬🇧' },
    'Australia': { code: 'AUD', symbol: 'A$', rate: 1.53, decimals: 2, name: 'Australian Dollar', flag: '🇦🇺' },
    'Canada': { code: 'CAD', symbol: 'C$', rate: 1.39, decimals: 2, name: 'Canadian Dollar', flag: '🇨🇦' },
    'Germany': { code: 'EUR', symbol: '€', rate: 0.92, decimals: 2, name: 'Euro', flag: '🇩🇪' },
    'France': { code: 'EUR', symbol: '€', rate: 0.92, decimals: 2, name: 'Euro', flag: '🇫🇷' },
    'Japan': { code: 'JPY', symbol: '¥', rate: 155.0, decimals: 0, name: 'Japanese Yen', flag: '🇯🇵' },
    'United Arab Emirates': { code: 'AED', symbol: 'AED ', rate: 3.67, decimals: 2, name: 'UAE Dirham', flag: '🇦🇪' },
    'Singapore': { code: 'SGD', symbol: 'S$', rate: 1.35, decimals: 2, name: 'Singapore Dollar', flag: '🇸🇬' },
    'India': { code: 'INR', symbol: '₹', rate: 84.50, decimals: 2, name: 'Indian Rupee', flag: '🇮🇳' },
    'Switzerland': { code: 'CHF', symbol: 'CHF ', rate: 0.90, decimals: 2, name: 'Swiss Franc', flag: '🇨🇭' },
    'China': { code: 'CNY', symbol: '¥', rate: 7.24, decimals: 2, name: 'Chinese Yuan', flag: '🇨🇳' },
    'Worldwide': { code: 'USD', symbol: '$', rate: 1.0, decimals: 2, name: 'US Dollar (International)', flag: '🌐' }
};

if (typeof window !== 'undefined') {
    window.COUNTRY_CURRENCY_MAP = COUNTRY_CURRENCY_MAP;
    window.getCountryCurrency = function(countryName) {
        if (!countryName) return COUNTRY_CURRENCY_MAP['Sri Lanka'];
        for (const [key, val] of Object.entries(COUNTRY_CURRENCY_MAP)) {
            if (countryName.toLowerCase().includes(key.toLowerCase())) {
                return val;
            }
        }
        return COUNTRY_CURRENCY_MAP['Worldwide'];
    };

    window.formatAmountInCurrency = function(amountUSD, countryOrCurr) {
        let curr = countryOrCurr;
        if (typeof countryOrCurr === 'string') {
            curr = window.getCountryCurrency ? window.getCountryCurrency(countryOrCurr) : null;
        }
        if (!curr) curr = { code: 'USD', symbol: '$', rate: 1.0, decimals: 2 };

        const converted = Math.round(Number(amountUSD || 0) * curr.rate * (curr.decimals === 0 ? 1 : 100)) / (curr.decimals === 0 ? 1 : 100);
        const formattedNum = converted.toLocaleString('en-US', {
            minimumFractionDigits: curr.decimals,
            maximumFractionDigits: curr.decimals
        });

        if (curr.code === 'LKR') return `Rs ${formattedNum} LKR`;
        if (curr.code === 'USD') return `$${formattedNum} USD`;
        if (curr.code === 'GBP') return `£${formattedNum} GBP`;
        if (curr.code === 'EUR') return `€${formattedNum} EUR`;
        if (curr.code === 'AUD') return `A$${formattedNum} AUD`;
        if (curr.code === 'CAD') return `C$${formattedNum} CAD`;
        if (curr.code === 'JPY') return `¥${formattedNum} JPY`;
        if (curr.code === 'CHF') return `${formattedNum} CHF`;
        if (curr.code === 'AED') return `${formattedNum} AED`;
        if (curr.code === 'SGD') return `S$${formattedNum} SGD`;
        if (curr.code === 'INR') return `₹${formattedNum} INR`;
        if (curr.code === 'CNY') return `¥${formattedNum} CNY`;
        return `${curr.symbol}${formattedNum} ${curr.code}`;
    };

    window.calculateProductShippingRates = function(product, quantity = 1) {
        const p = product || {};
        const bg = (typeof p.brewing_guide === 'string' ? (() => { try { return JSON.parse(p.brewing_guide); } catch (_) { return {}; } })() : p.brewing_guide) || {};
        const qty = Math.max(1, parseInt(quantity, 10) || 1);
        const extraQty = Math.max(0, qty - 1);

        const rawLkr = p.shipping_lkr !== undefined ? p.shipping_lkr : (p.shippingCharge_lkr !== undefined ? p.shippingCharge_lkr : bg.shipping_lkr);
        const baseLkr = (rawLkr !== undefined && rawLkr !== null && rawLkr !== '' && !isNaN(Number(rawLkr))) ? Math.max(0, Math.round(Number(rawLkr))) : 500;
        const rawExtraLkr = p.shipping_extra_lkr !== undefined ? p.shipping_extra_lkr : (p.shippingExtraLkr !== undefined ? p.shippingExtraLkr : bg.shipping_extra_lkr);
        const extraLkr = (rawExtraLkr !== undefined && rawExtraLkr !== null && rawExtraLkr !== '' && !isNaN(Number(rawExtraLkr))) ? Math.max(0, Math.round(Number(rawExtraLkr))) : 0;
        const localLkr = Math.round(baseLkr + extraQty * extraLkr);

        const rawEms = p.shipping_fee_usd !== undefined ? p.shipping_fee_usd : (p.shippingCharge !== undefined ? p.shippingCharge : (p.shippingFee !== undefined ? p.shippingFee : bg.shipping_fee_usd));
        const baseEms = (rawEms !== undefined && rawEms !== null && rawEms !== '' && !isNaN(Number(rawEms))) ? Math.max(0, Number(rawEms)) : 19.0;
        const rawEmsExtra = p.ems_extra_usd !== undefined ? p.ems_extra_usd : (p.emsShippingExtraUsd !== undefined ? p.emsShippingExtraUsd : bg.ems_extra_usd);
        const extraEms = (rawEmsExtra !== undefined && rawEmsExtra !== null && rawEmsExtra !== '' && !isNaN(Number(rawEmsExtra))) ? Math.max(0, Number(rawEmsExtra)) : 0;
        const emsUsd = Number((baseEms + extraQty * extraEms).toFixed(2));

        const rawDhlEnabled = p.dhl_enabled !== undefined ? p.dhl_enabled : (p.dhlEnabled !== undefined ? p.dhlEnabled : bg.dhl_enabled);
        const dhlEnabled = rawDhlEnabled !== undefined && rawDhlEnabled !== null
            ? (rawDhlEnabled === true || rawDhlEnabled === 'true' || rawDhlEnabled === 1 || rawDhlEnabled === '1')
            : true;
        const rawDhl = p.dhl_shipping_usd !== undefined ? p.dhl_shipping_usd : (p.dhlShippingCharge !== undefined ? p.dhlShippingCharge : (p.dhlShippingFee !== undefined ? p.dhlShippingFee : bg.dhl_shipping_usd));
        const baseDhl = (rawDhl !== undefined && rawDhl !== null && rawDhl !== '' && !isNaN(Number(rawDhl))) ? Math.max(0, Number(rawDhl)) : 45.0;
        const rawDhlExtra = p.dhl_extra_usd !== undefined ? p.dhl_extra_usd : (p.dhlShippingExtraUsd !== undefined ? p.dhlShippingExtraUsd : bg.dhl_extra_usd);
        const extraDhl = (rawDhlExtra !== undefined && rawDhlExtra !== null && rawDhlExtra !== '' && !isNaN(Number(rawDhlExtra))) ? Math.max(0, Number(rawDhlExtra)) : 0;
        const dhlUsd = dhlEnabled ? Number((baseDhl + extraQty * extraDhl).toFixed(2)) : 0;

        return {
            quantity: qty,
            baseLkr,
            extraLkr,
            localLkr,
            localUsd: Number((localLkr / 305).toFixed(4)),
            baseEms,
            extraEms,
            emsUsd,
            emsLkr: Math.round(emsUsd * 305),
            dhlEnabled,
            baseDhl,
            extraDhl,
            dhlUsd,
            dhlLkr: Math.round(dhlUsd * 305)
        };
    };

    window.calculateShippingFee = function(subtotalUSD, country, itemDefinedShipping = null, itemDefinedShippingLkr = null, opts = {}) {
        const isDomestic = !country || country === 'Sri Lanka' || country.toLowerCase().includes('sri lanka');
        subtotalUSD = Number(subtotalUSD || 0);
        const cfg = typeof opts === 'string' ? { method: opts } : (opts || {});
        const qty = Math.max(1, parseInt(cfg.quantity, 10) || 1);
        const extraQty = Math.max(0, qty - 1);
        const method = String(cfg.method || 'ems_express').toLowerCase();

        if (isDomestic) {
            // Domestic Sri Lanka Local Delivery (LKR -> USD exact ratio)
            const hasCustomLkr = itemDefinedShippingLkr !== null && itemDefinedShippingLkr !== undefined && itemDefinedShippingLkr !== '' && !isNaN(Number(itemDefinedShippingLkr));
            const baseLkr = hasCustomLkr ? Math.max(0, Number(itemDefinedShippingLkr)) : 500;
            const extraLkr = (cfg.extraLkr !== undefined && cfg.extraLkr !== null && !isNaN(Number(cfg.extraLkr))) ? Math.max(0, Number(cfg.extraLkr)) : 0;
            const lkrFee = baseLkr + extraQty * extraLkr;
            return Number((lkrFee / 305).toFixed(4));
        } else if (method === 'dhl_express') {
            // International DHL Express Worldwide Courier
            const hasDhl = cfg.dhlUsd !== undefined && cfg.dhlUsd !== null && cfg.dhlUsd !== '' && !isNaN(Number(cfg.dhlUsd));
            const baseDhl = hasDhl ? Math.max(0, Number(cfg.dhlUsd)) : 45.0;
            const extraDhl = (cfg.dhlExtraUsd !== undefined && cfg.dhlExtraUsd !== null && !isNaN(Number(cfg.dhlExtraUsd))) ? Math.max(0, Number(cfg.dhlExtraUsd)) : 0;
            return Number((baseDhl + extraQty * extraDhl).toFixed(2));
        } else {
            // International SL Post EMS Priority Air Courier
            if (itemDefinedShipping !== null && itemDefinedShipping !== undefined && itemDefinedShipping !== '' && !isNaN(Number(itemDefinedShipping))) {
                const baseEms = Math.max(0, Number(itemDefinedShipping));
                const extraEms = (cfg.extraUsd !== undefined && cfg.extraUsd !== null && !isNaN(Number(cfg.extraUsd))) ? Math.max(0, Number(cfg.extraUsd)) : 0;
                return Number((baseEms + extraQty * extraEms).toFixed(2));
            }
            return subtotalUSD >= 150 ? 0 : 19.0;
        }
    };

    window.calculateShippingFeeLkr = function(country, itemDefinedShippingLkr = null, itemDefinedShippingUsd = null, opts = {}) {
        const isDomestic = !country || country === 'Sri Lanka' || country.toLowerCase().includes('sri lanka');
        const cfg = typeof opts === 'string' ? { method: opts } : (opts || {});
        const qty = Math.max(1, parseInt(cfg.quantity, 10) || 1);
        const extraQty = Math.max(0, qty - 1);
        if (isDomestic) {
            const hasCustomLkr = itemDefinedShippingLkr !== null && itemDefinedShippingLkr !== undefined && itemDefinedShippingLkr !== '' && !isNaN(Number(itemDefinedShippingLkr));
            const baseLkr = hasCustomLkr ? Math.max(0, Number(itemDefinedShippingLkr)) : 500;
            const extraLkr = (cfg.extraLkr !== undefined && cfg.extraLkr !== null && !isNaN(Number(cfg.extraLkr))) ? Math.max(0, Number(cfg.extraLkr)) : 0;
            return Math.round(baseLkr + extraQty * extraLkr);
        }
        const usdFee = window.calculateShippingFee(0, country, itemDefinedShippingUsd, itemDefinedShippingLkr, cfg);
        return Math.round(usdFee * 305);
    };
}

class TeaFactoryStore {
    constructor() {
        this.storageKey = 'tea_factory_store_state';
        this.donationConfigKey = 'tea_factory_donation_config_v1';
        this.shippingConfigKey = 'tea_factory_shipping_config_v1';
        this.heroSlidesKey = 'tea_factory_hero_slides_v1';
        this.galleryKey = 'tea_factory_gallery_v1';
        this.tourGalleryKey = 'tea_factory_tour_gallery_v1';
        this._heroSlidesDirty = false;
        this._heroSlidesPending = 0;
        this._heroSlidesMutationSeq = 0;
        this._heroSlidesSyncPromise = Promise.resolve({ success: true });
        this._galleryDirty = false;
        this._galleryPending = 0;
        this._galleryMutationSeq = 0;
        this._gallerySyncPromise = Promise.resolve({ success: true });
        this._tourGalleryDirty = false;
        this._tourGalleryPending = 0;
        this._tourGalleryMutationSeq = 0;
        this._tourGallerySyncPromise = Promise.resolve({ success: true });
        this._productsDirty = false;
        this._productsPending = 0;
        this._productsMutationSeq = 0;
        this._productsSyncPromise = Promise.resolve({ success: true });
        this._productsFastPromise = null;
        this._themeMutationSeq = 0;
        this._themeFastPromise = null;
        this._activeSyncPromise = null;
        this._revenueSyncMeta = { ordersSource: 'pending', toursSource: 'pending', lastSyncedAt: null };
        this._shippingOverridesCache = null;
        this._donationOverridesCache = null;
        this._operationalSynced = false;
        this._operationalSyncPromise = null;
        this.loadState();
        if (typeof window !== 'undefined') {
            const routeStr = `${window.location.hash || ''} ${window.location.search || ''}`;
            const needsImmediateGallery = /gallery|admin/i.test(routeStr);
            const needsImmediateTourGallery = /tours|booking|admin/i.test(routeStr);

            setTimeout(() => this.syncSeasonalThemeFast(), 0);
            setTimeout(() => this.syncProductsFast(), 0);
            setTimeout(() => this.syncHeroSlides(), 15);
            setTimeout(() => this.syncWithBackend(), 35);

            const scheduleIdle = (fn, fallbackMs) => {
                if (typeof window.requestIdleCallback === 'function') {
                    window.requestIdleCallback(() => fn(), { timeout: fallbackMs });
                } else {
                    setTimeout(fn, Math.min(480, fallbackMs));
                }
            };

            if (needsImmediateGallery) {
                setTimeout(() => this.syncGallery(), 25);
            } else {
                scheduleIdle(() => this.syncGallery(), 900);
            }

            if (needsImmediateTourGallery) {
                setTimeout(() => this.syncTourGallery(), 30);
            } else {
                scheduleIdle(() => this.syncTourGallery(), 1000);
            }
        }
    }

    _getAllShippingOverrides() {
        if (this._shippingOverridesCache !== null) return this._shippingOverridesCache;
        try {
            if (typeof localStorage === 'undefined') {
                this._shippingOverridesCache = {};
                return this._shippingOverridesCache;
            }
            const raw = localStorage.getItem(this.shippingConfigKey);
            this._shippingOverridesCache = raw ? JSON.parse(raw) : {};
            return this._shippingOverridesCache;
        } catch (e) {
            return {};
        }
    }

    getSavedShippingConfig(productId) {
        if (!productId) return null;
        const map = this._getAllShippingOverrides();
        return map[String(productId)] || null;
    }

    saveShippingConfig(productId, shippingUsd, shippingLkr, extraCfg = {}) {
        if (!productId) return;
        try {
            if (typeof localStorage === 'undefined') return;
            const map = this._getAllShippingOverrides();
            const parsedUsd = parseFloat(shippingUsd);
            const parsedLkr = parseFloat(shippingLkr);
            const prev = map[String(productId)] || {};
            const cfg = extraCfg || {};
            const cleanUsd = (!isNaN(parsedUsd) && parsedUsd >= 0) ? parsedUsd : (prev.shippingUsd !== undefined ? prev.shippingUsd : 19.0);
            const cleanLkr = (!isNaN(parsedLkr) && parsedLkr >= 0) ? Math.round(parsedLkr) : (prev.shippingLkr !== undefined ? prev.shippingLkr : 500);
            const parsedEmsExtra = parseFloat(cfg.emsExtraUsd);
            const cleanEmsExtra = (!isNaN(parsedEmsExtra) && parsedEmsExtra >= 0) ? parsedEmsExtra : (prev.emsExtraUsd !== undefined ? prev.emsExtraUsd : 0);
            const parsedDhlUsd = parseFloat(cfg.dhlUsd);
            const cleanDhlUsd = (!isNaN(parsedDhlUsd) && parsedDhlUsd >= 0) ? parsedDhlUsd : (prev.dhlUsd !== undefined ? prev.dhlUsd : 45.0);
            const parsedDhlExtra = parseFloat(cfg.dhlExtraUsd);
            const cleanDhlExtra = (!isNaN(parsedDhlExtra) && parsedDhlExtra >= 0) ? parsedDhlExtra : (prev.dhlExtraUsd !== undefined ? prev.dhlExtraUsd : 0);
            const cleanDhlEnabled = cfg.dhlEnabled !== undefined ? Boolean(cfg.dhlEnabled) : (prev.dhlEnabled !== undefined ? Boolean(prev.dhlEnabled) : true);
            const parsedExtraLkr = parseFloat(cfg.shippingExtraLkr);
            const cleanExtraLkr = (!isNaN(parsedExtraLkr) && parsedExtraLkr >= 0) ? Math.round(parsedExtraLkr) : (prev.shippingExtraLkr !== undefined ? prev.shippingExtraLkr : 0);

            map[String(productId)] = {
                shippingUsd: cleanUsd,
                shippingLkr: cleanLkr,
                shippingExtraLkr: cleanExtraLkr,
                emsExtraUsd: cleanEmsExtra,
                dhlUsd: cleanDhlUsd,
                dhlExtraUsd: cleanDhlExtra,
                dhlEnabled: cleanDhlEnabled,
                updatedAt: Date.now()
            };
            this._shippingOverridesCache = map;
            localStorage.setItem(this.shippingConfigKey, JSON.stringify(map));
        } catch (e) {}
    }

    updateProductShipping(productId, shippingUsd, shippingLkr, extraCfg = {}) {
        const parsedUsd = parseFloat(shippingUsd);
        const parsedLkr = parseFloat(shippingLkr);
        const existing = (this.state.products || []).find(p => p && String(p.id) === String(productId)) || {};
        const fallbackUsd = existing.shipping_fee_usd !== undefined ? Number(existing.shipping_fee_usd) : 19.0;
        const fallbackLkr = existing.shipping_lkr !== undefined ? Number(existing.shipping_lkr) : 500;
        const cleanUsd = (!isNaN(parsedUsd) && parsedUsd >= 0) ? parsedUsd : fallbackUsd;
        const cleanLkr = (!isNaN(parsedLkr) && parsedLkr >= 0) ? Math.round(parsedLkr) : fallbackLkr;
        const cfg = extraCfg || {};
        const parsedEmsExtra = parseFloat(cfg.emsExtraUsd);
        const cleanEmsExtra = (!isNaN(parsedEmsExtra) && parsedEmsExtra >= 0) ? parsedEmsExtra : (existing.ems_extra_usd !== undefined ? Number(existing.ems_extra_usd) : 0);
        const parsedDhlUsd = parseFloat(cfg.dhlUsd);
        const cleanDhlUsd = (!isNaN(parsedDhlUsd) && parsedDhlUsd >= 0) ? parsedDhlUsd : (existing.dhl_shipping_usd !== undefined ? Number(existing.dhl_shipping_usd) : 45.0);
        const parsedDhlExtra = parseFloat(cfg.dhlExtraUsd);
        const cleanDhlExtra = (!isNaN(parsedDhlExtra) && parsedDhlExtra >= 0) ? parsedDhlExtra : (existing.dhl_extra_usd !== undefined ? Number(existing.dhl_extra_usd) : 0);
        const cleanDhlEnabled = cfg.dhlEnabled !== undefined ? Boolean(cfg.dhlEnabled) : (existing.dhl_enabled !== undefined ? Boolean(existing.dhl_enabled) : true);
        const parsedExtraLkr = parseFloat(cfg.shippingExtraLkr);
        const cleanExtraLkr = (!isNaN(parsedExtraLkr) && parsedExtraLkr >= 0) ? Math.round(parsedExtraLkr) : (existing.shipping_extra_lkr !== undefined ? Number(existing.shipping_extra_lkr) : 0);

        this.saveShippingConfig(productId, cleanUsd, cleanLkr, {
            emsExtraUsd: cleanEmsExtra,
            dhlUsd: cleanDhlUsd,
            dhlExtraUsd: cleanDhlExtra,
            dhlEnabled: cleanDhlEnabled,
            shippingExtraLkr: cleanExtraLkr
        });
        const updated = this.updateProduct(productId, {
            shippingCharge: cleanUsd,
            shippingFee: cleanUsd,
            shipping_fee_usd: cleanUsd,
            ems_extra_usd: cleanEmsExtra,
            emsShippingExtraUsd: cleanEmsExtra,
            dhl_shipping_usd: cleanDhlUsd,
            dhlShippingCharge: cleanDhlUsd,
            dhlShippingFee: cleanDhlUsd,
            dhl_extra_usd: cleanDhlExtra,
            dhlShippingExtraUsd: cleanDhlExtra,
            dhl_enabled: cleanDhlEnabled,
            dhlEnabled: cleanDhlEnabled,
            shippingCharge_lkr: cleanLkr,
            shipping_lkr: cleanLkr,
            shipping_extra_lkr: cleanExtraLkr,
            shippingExtraLkr: cleanExtraLkr
        });
        this.getCart();
        return updated;
    }

    _getAllDonationOverrides() {
        if (this._donationOverridesCache !== null) return this._donationOverridesCache;
        try {
            if (typeof localStorage === 'undefined') {
                this._donationOverridesCache = {};
                return this._donationOverridesCache;
            }
            const raw = localStorage.getItem(this.donationConfigKey);
            this._donationOverridesCache = raw ? JSON.parse(raw) : {};
            return this._donationOverridesCache;
        } catch (e) {
            return {};
        }
    }

    getSavedDonationConfig(productId) {
        if (!productId) return null;
        const map = this._getAllDonationOverrides();
        return map[String(productId)] || null;
    }

    saveDonationConfig(productId, donationPercent, donationCause) {
        if (!productId) return;
        try {
            if (typeof localStorage === 'undefined') return;
            const map = this._getAllDonationOverrides();
            const parsedPct = parseFloat(donationPercent);
            const cleanPct = (!isNaN(parsedPct) && parsedPct >= 0) ? Math.min(100, parsedPct) : 0;
            const cleanCause = (donationCause || '').trim() || 'Cancer Hospital, Sri Lanka';
            map[String(productId)] = {
                donationPercent: cleanPct,
                donationCause: cleanCause,
                updatedAt: Date.now()
            };
            this._donationOverridesCache = map;
            localStorage.setItem(this.donationConfigKey, JSON.stringify(map));
        } catch (e) {}
    }

    updateProductDonation(productId, donationPercent, donationCause) {
        const parsedPct = parseFloat(donationPercent);
        const cleanPct = (!isNaN(parsedPct) && parsedPct >= 0) ? Math.min(100, parsedPct) : 0;
        const cleanCause = (donationCause || '').trim() || 'Cancer Hospital, Sri Lanka';
        this.saveDonationConfig(productId, cleanPct, cleanCause);
        const updated = this.updateProduct(productId, {
            donationPercent: cleanPct,
            donationCause: cleanCause
        });
        // Also refresh cart items immediately so Reserve Bag reflects the new %
        this.getCart();
        return updated;
    }

    // Load state from localStorage or initialize with defaults
    loadState() {
        // Force flush legacy mock localStorage so Turso Cloud is authoritative
        if (typeof localStorage !== 'undefined' && localStorage.getItem('tea_store_db_synced_v5') !== 'true') {
            localStorage.removeItem(this.storageKey);
            localStorage.setItem('tea_store_db_synced_v5', 'true');
        }
        // Flush stale local shipping/donation overrides & cached product snapshots so live Turso prices win on load/login
        if (typeof localStorage !== 'undefined' && localStorage.getItem('tea_store_db_synced_v6') !== 'true') {
            try {
                localStorage.removeItem(this.shippingConfigKey);
                localStorage.removeItem(this.donationConfigKey);
                const rawExisting = localStorage.getItem(this.storageKey);
                if (rawExisting) {
                    const parsedExisting = JSON.parse(rawExisting);
                    if (parsedExisting && typeof parsedExisting === 'object') {
                        delete parsedExisting.products;
                        localStorage.setItem(this.storageKey, JSON.stringify(parsedExisting));
                    }
                }
            } catch (_) {}
            localStorage.setItem('tea_store_db_synced_v6', 'true');
        }

        // Flush stale local UAT/test orders & bookings so Turso Cloud is authoritative
        if (typeof localStorage !== 'undefined' && localStorage.getItem('tea_store_db_synced_v7') !== 'true') {
            try {
                const rawExisting = localStorage.getItem(this.storageKey);
                if (rawExisting) {
                    const parsedExisting = JSON.parse(rawExisting);
                    if (parsedExisting && typeof parsedExisting === 'object') {
                        parsedExisting.orders = [];
                        parsedExisting.bookings = [];
                        localStorage.setItem(this.storageKey, JSON.stringify(parsedExisting));
                    }
                }
            } catch (_) {}
            localStorage.setItem('tea_store_db_synced_v7', 'true');
        }

        const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(this.storageKey) : null;
        if (stored) {
            try {
                this.state = JSON.parse(stored);
                
                let needsSave = false;
                if (!this.state.currentSeason) {
                    this.state.currentSeason = { name: "Royal Emerald Reserve", seriesNumber: 1, pricePerBox: 150.00 };
                    needsSave = true;
                }
                if (!this.state.boxes || !Array.isArray(this.state.boxes)) {
                    this.state.boxes = [];
                    needsSave = true;
                }
                if (Array.isArray(this.state.reviews)) {
                    const beforeLen = this.state.reviews.length;
                    this.state.reviews = this.state.reviews.filter(r => r && r.id !== 'REV-MWZ6761R' && r.author !== 'Sophia H.' && r.name !== 'Sophia H.');
                    if (this.state.reviews.length !== beforeLen) {
                        needsSave = true;
                    }
                }
                const sampleProductIds = ['prod-01', 'prod-02', 'prod-03', 'prod-04'];
                if (Array.isArray(this.state.products)) {
                    this.state.products = this.state.products.filter(p => p && !sampleProductIds.includes(p.id));
                }
                if (!this.state.products || !Array.isArray(this.state.products) || this.state.products.length === 0) {
                    this.state.products = this.getDefaultProducts();
                    needsSave = true;
                } else {
                    const premierProd = this.getDefaultProducts()[0];
                    const existingIdx = this.state.products.findIndex(p => p && p.id === 'prod-rock-one-black-tea');
                    if (existingIdx >= 0) {
                        const prevProd = this.state.products[existingIdx] || {};
                        const overrideCfg = this.getSavedDonationConfig('prod-rock-one-black-tea');
                        const savedDonationPct = overrideCfg
                            ? Number(overrideCfg.donationPercent)
                            : (prevProd.donationPercent !== undefined && prevProd.donationPercent !== null ? Number(prevProd.donationPercent) : premierProd.donationPercent);
                        const savedDonationCause = (overrideCfg && overrideCfg.donationCause) || prevProd.donationCause || premierProd.donationCause;
                        const overrideShipCfg = this.getSavedShippingConfig('prod-rock-one-black-tea');
                        const prevShipUsdRaw = prevProd.shipping_fee_usd !== undefined ? prevProd.shipping_fee_usd : (prevProd.shippingCharge !== undefined ? prevProd.shippingCharge : prevProd.shippingFee);
                        const prevShipLkrRaw = prevProd.shipping_lkr !== undefined ? prevProd.shipping_lkr : prevProd.shippingCharge_lkr;
                        const savedShipUsd = overrideShipCfg && overrideShipCfg.shippingUsd !== undefined
                            ? Number(overrideShipCfg.shippingUsd)
                            : ((prevShipUsdRaw !== undefined && prevShipUsdRaw !== null && !isNaN(Number(prevShipUsdRaw))) ? Number(prevShipUsdRaw) : 19.0);
                        const savedShipLkr = overrideShipCfg && overrideShipCfg.shippingLkr !== undefined
                            ? Number(overrideShipCfg.shippingLkr)
                            : ((prevShipLkrRaw !== undefined && prevShipLkrRaw !== null && !isNaN(Number(prevShipLkrRaw))) ? Number(prevShipLkrRaw) : 500);
                        const savedDhlUsd = overrideShipCfg && overrideShipCfg.dhlUsd !== undefined
                            ? Number(overrideShipCfg.dhlUsd)
                            : ((prevProd.dhl_shipping_usd !== undefined && prevProd.dhl_shipping_usd !== null && !isNaN(Number(prevProd.dhl_shipping_usd))) ? Number(prevProd.dhl_shipping_usd) : 45.0);
                        const savedDhlExtraUsd = overrideShipCfg && overrideShipCfg.dhlExtraUsd !== undefined
                            ? Number(overrideShipCfg.dhlExtraUsd)
                            : (Number(prevProd.dhl_extra_usd || 0) || 0);
                        const savedDhlEnabled = overrideShipCfg && overrideShipCfg.dhlEnabled !== undefined
                            ? Boolean(overrideShipCfg.dhlEnabled)
                            : (prevProd.dhl_enabled !== undefined ? Boolean(prevProd.dhl_enabled) : true);
                        const savedEmsExtraUsd = overrideShipCfg && overrideShipCfg.emsExtraUsd !== undefined
                            ? Number(overrideShipCfg.emsExtraUsd)
                            : (Number(prevProd.ems_extra_usd || 0) || 0);
                        const savedShipExtraLkr = overrideShipCfg && overrideShipCfg.shippingExtraLkr !== undefined
                            ? Number(overrideShipCfg.shippingExtraLkr)
                            : (Number(prevProd.shipping_extra_lkr || 0) || 0);
                        const preservedImage = (prevProd.image && String(prevProd.image).trim()) ? prevProd.image : premierProd.image;
                        const preservedImages = (Array.isArray(prevProd.images) && prevProd.images.length > 0) ? prevProd.images : premierProd.images;
                        const preservedGallery = (Array.isArray(prevProd.gallery) && prevProd.gallery.length > 0) ? prevProd.gallery : preservedImages;
                        this.state.products[existingIdx] = Object.assign({}, prevProd, premierProd, {
                            name: (prevProd.name && String(prevProd.name).trim()) ? prevProd.name : premierProd.name,
                            subtitle: premierProd.subtitle,
                            specs: premierProd.specs,
                            origin: prevProd.origin || premierProd.origin,
                            cultivar: prevProd.cultivar || premierProd.cultivar,
                            teaType: prevProd.teaType || premierProd.teaType,
                            production: prevProd.production || premierProd.production,
                            packSize: prevProd.packSize || premierProd.packSize,
                            closingLine: prevProd.closingLine || premierProd.closingLine,
                            image: preservedImage,
                            images: preservedImages,
                            gallery: preservedGallery,
                            philosophy: prevProd.philosophy || premierProd.philosophy,
                            about: prevProd.about || premierProd.about,
                            desc: (prevProd.desc && String(prevProd.desc).trim()) ? prevProd.desc : premierProd.desc,
                            description: (prevProd.description && String(prevProd.description).trim()) ? prevProd.description : premierProd.description,
                            flavorProfile: prevProd.flavorProfile || premierProd.flavorProfile,
                            tastingNotes: (Array.isArray(prevProd.tastingNotes) && prevProd.tastingNotes.length > 0) ? prevProd.tastingNotes : premierProd.tastingNotes,
                            flavor_notes: (Array.isArray(prevProd.flavor_notes) && prevProd.flavor_notes.length > 0) ? prevProd.flavor_notes : premierProd.flavor_notes,
                            price: prevProd.price !== undefined && Number(prevProd.price) > 0 ? Number(prevProd.price) : 23.0,
                            price_usd: prevProd.price !== undefined && Number(prevProd.price) > 0 ? Number(prevProd.price) : 23.0,
                            shipping_fee_usd: savedShipUsd,
                            shippingCharge: savedShipUsd,
                            shippingFee: savedShipUsd,
                            ems_extra_usd: savedEmsExtraUsd,
                            emsShippingExtraUsd: savedEmsExtraUsd,
                            dhl_shipping_usd: savedDhlUsd,
                            dhlShippingCharge: savedDhlUsd,
                            dhlShippingFee: savedDhlUsd,
                            dhl_extra_usd: savedDhlExtraUsd,
                            dhlShippingExtraUsd: savedDhlExtraUsd,
                            dhl_enabled: savedDhlEnabled,
                            dhlEnabled: savedDhlEnabled,
                            shipping_lkr: savedShipLkr,
                            shippingCharge_lkr: savedShipLkr,
                            shipping_extra_lkr: savedShipExtraLkr,
                            shippingExtraLkr: savedShipExtraLkr,
                            weight: prevProd.weight || '50g',
                            netWeight: prevProd.netWeight || '50g Pack',
                            donationPercent: isNaN(savedDonationPct) ? 5 : savedDonationPct,
                            donationCause: savedDonationCause
                        });
                        if (existingIdx > 0) {
                            const [pItem] = this.state.products.splice(existingIdx, 1);
                            this.state.products.unshift(pItem);
                        }
                    } else {
                        this.state.products.unshift(premierProd);
                    }
                    // Ensure all already added products include Sri Lanka shipping & charity donation overrides
                    this.state.products.forEach(p => {
                        if (p) {
                            const shipCfg = this.getSavedShippingConfig(p.id);
                            if (shipCfg) {
                                p.shipping_fee_usd = Number(shipCfg.shippingUsd);
                                p.shippingCharge = Number(shipCfg.shippingUsd);
                                p.shippingFee = Number(shipCfg.shippingUsd);
                                p.shipping_lkr = Number(shipCfg.shippingLkr);
                                p.shippingCharge_lkr = Number(shipCfg.shippingLkr);
                                p.ems_extra_usd = Number(shipCfg.emsExtraUsd || 0);
                                p.emsShippingExtraUsd = p.ems_extra_usd;
                                p.dhl_shipping_usd = Number(shipCfg.dhlUsd !== undefined ? shipCfg.dhlUsd : 45.0);
                                p.dhlShippingCharge = p.dhl_shipping_usd;
                                p.dhlShippingFee = p.dhl_shipping_usd;
                                p.dhl_extra_usd = Number(shipCfg.dhlExtraUsd || 0);
                                p.dhlShippingExtraUsd = p.dhl_extra_usd;
                                p.dhl_enabled = shipCfg.dhlEnabled !== undefined ? Boolean(shipCfg.dhlEnabled) : true;
                                p.dhlEnabled = p.dhl_enabled;
                                p.shipping_extra_lkr = Number(shipCfg.shippingExtraLkr || 0);
                                p.shippingExtraLkr = p.shipping_extra_lkr;
                            } else {
                                if (p.shipping_lkr === undefined || p.shipping_lkr === null) p.shipping_lkr = 500;
                                if (p.shippingCharge_lkr === undefined || p.shippingCharge_lkr === null) p.shippingCharge_lkr = p.shipping_lkr;
                                if (p.dhl_shipping_usd === undefined || p.dhl_shipping_usd === null) {
                                    p.dhl_shipping_usd = 45.0;
                                    p.dhlShippingCharge = 45.0;
                                    p.dhlShippingFee = 45.0;
                                }
                                if (p.dhl_enabled === undefined) {
                                    p.dhl_enabled = true;
                                    p.dhlEnabled = true;
                                }
                            }
                            const cfg = this.getSavedDonationConfig(p.id);
                            if (cfg) {
                                p.donationPercent = Number(cfg.donationPercent);
                                p.donationCause = cfg.donationCause;
                            } else {
                                if (p.donationPercent === undefined || p.donationPercent === null) p.donationPercent = 5;
                                if (!p.donationCause) p.donationCause = 'Cancer Hospital, Sri Lanka';
                            }
                        }
                    });
                    needsSave = true;
                }
                if (!this.state.bookings || !Array.isArray(this.state.bookings)) {
                    this.state.bookings = [];
                    needsSave = true;
                }
                if (!this.state.tourSlots || !Array.isArray(this.state.tourSlots)) {
                    this.state.tourSlots = [];
                    needsSave = true;
                }
                if (!this.state.announcements || !Array.isArray(this.state.announcements)) {
                    this.state.announcements = [];
                    needsSave = true;
                }
                if (!this.state.emailLogs || !Array.isArray(this.state.emailLogs)) {
                    this.state.emailLogs = [];
                    needsSave = true;
                }
                if (!this.state.orders || !Array.isArray(this.state.orders)) {
                    this.state.orders = [];
                    needsSave = true;
                }
                if (!this.state.reviews || !Array.isArray(this.state.reviews)) {
                    this.state.reviews = [];
                    needsSave = true;
                }
                if (Array.isArray(this.state.products)) {
                    this.state.products.forEach(p => {
                        if (p.reviewsCount === 38 || p.reviewsCount === 2) {
                            p.reviewsCount = 0;
                            p.rating = 0;
                            needsSave = true;
                        }
                    });
                }
                if (!this.state.inquiries || !Array.isArray(this.state.inquiries)) {
                    this.state.inquiries = [];
                    needsSave = true;
                }
                if (!this.state.users || !Array.isArray(this.state.users)) {
                    this.state.users = [];
                    needsSave = true;
                }
                if (!this.state.traceabilityBatches || !Array.isArray(this.state.traceabilityBatches)) {
                    this.state.traceabilityBatches = [];
                    needsSave = true;
                }
                if (!this.state.cart || !Array.isArray(this.state.cart)) {
                    this.state.cart = [];
                    needsSave = true;
                }
                if (!this.state.activeCurrency || !CURRENCIES[this.state.activeCurrency]) {
                    this.state.activeCurrency = 'USD';
                    needsSave = true;
                }
                if (!this.state.coupons || !Array.isArray(this.state.coupons) || this.state.coupons.length === 0) {
                    this.state.coupons = [
                        { id: 'cpn-1', code: 'ESTATE15', percent: 15, label: '15% OFF Championship Reserve', status: 'active', min_spend: 0, start_date: null, expiry_date: null, visibility: 'private', created_at: new Date().toISOString() },
                        { id: 'cpn-2', code: 'WILD10', percent: 10, label: '10% OFF Single-Estate Harvest', status: 'active', min_spend: 0, start_date: null, expiry_date: null, visibility: 'private', created_at: new Date().toISOString() },
                        { id: 'cpn-3', code: 'CEYLON20', percent: 20, label: '20% OFF Highland Flush', status: 'active', min_spend: 0, start_date: null, expiry_date: null, visibility: 'private', created_at: new Date().toISOString() },
                        { id: 'cpn-4', code: 'COLLECTOR', percent: 10, label: '10% OFF Collector Allocation', status: 'active', min_spend: 0, start_date: null, expiry_date: null, visibility: 'private', created_at: new Date().toISOString() },
                        { id: 'cpn-5', code: 'ROCKONE', percent: 10, label: '10% OFF Welcome Privilege', status: 'active', min_spend: 0, start_date: null, expiry_date: null, visibility: 'public', created_at: new Date().toISOString() }
                    ];
                    needsSave = true;
                }
                
                if (needsSave) {
                    this.saveState();
                }
                return;
            } catch (e) {
                console.error("Failed to parse store state, initializing default state.", e);
            }
        }
        this.initializeDefaultState();
    }

    getDefaultReviews() {
        return [];
    }

    // ─── Promotional Coupons & VIP Vouchers Engine ──────────────────────────
    getCoupons() {
        return this.state.coupons || [];
    }

    isCouponInActivePeriod(coupon) {
        if (!coupon) return false;
        const today = new Date().toISOString().slice(0, 10);
        if (coupon.start_date && String(coupon.start_date).trim() && today < String(coupon.start_date).trim()) {
            return false;
        }
        if (coupon.expiry_date && String(coupon.expiry_date).trim() && today > String(coupon.expiry_date).trim()) {
            return false;
        }
        return true;
    }

    getActiveCoupons() {
        return (this.state.coupons || []).filter(c => c && c.status === 'active');
    }

    getActivePublicCoupons() {
        return (this.state.coupons || []).filter(c => {
            return c && c.status === 'active' && c.visibility === 'public' && this.isCouponInActivePeriod(c);
        });
    }

    addCoupon(couponData) {
        if (!this.state.coupons) this.state.coupons = [];
        const code = String(couponData.code || '').trim().toUpperCase();
        if (!code) throw new Error('Coupon code is required.');
        
        if (this.state.coupons.some(c => c.code === code)) {
            throw new Error(`Coupon with code "${code}" already exists.`);
        }

        const newCoupon = {
            id: 'cpn-' + Date.now().toString(36) + '-' + Math.random().toString(36).substr(2, 4),
            code,
            percent: parseInt(couponData.percent, 10) || 10,
            label: couponData.label || `${couponData.percent}% OFF Privilege Reserve`,
            min_spend: Number(couponData.min_spend) || 0,
            start_date: couponData.start_date ? String(couponData.start_date).trim() : null,
            expiry_date: couponData.expiry_date ? String(couponData.expiry_date).trim() : null,
            visibility: couponData.visibility === 'public' ? 'public' : 'private',
            status: couponData.status || 'active',
            created_at: new Date().toISOString()
        };

        this.state.coupons.unshift(newCoupon);
        this.saveState();

        try {
            if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.createCoupon === 'function') {
                TeaFactoryAPI.createCoupon(newCoupon).catch(() => {});
            }
        } catch (e) {}

        return newCoupon;
    }

    toggleCouponStatus(id) {
        if (!this.state.coupons) return false;
        const cpn = this.state.coupons.find(c => String(c.id) === String(id));
        if (!cpn) return false;
        cpn.status = cpn.status === 'active' ? 'paused' : 'active';
        this.saveState();

        try {
            if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.updateCoupon === 'function') {
                TeaFactoryAPI.updateCoupon(id, { status: cpn.status }).catch(() => {});
            }
        } catch (e) {}

        return cpn;
    }

    deleteCoupon(id) {
        if (!this.state.coupons) return false;
        this.state.coupons = this.state.coupons.filter(c => String(c.id) !== String(id));
        this.saveState();

        try {
            if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.deleteCoupon === 'function') {
                TeaFactoryAPI.deleteCoupon(id).catch(() => {});
            }
        } catch (e) {}

        return true;
    }

    getReviews() {
        const blockedDemoAuthors = new Set(['sophia h.', 'lord julian sterling', 'elena rostova', 'kenji takahashi', 'eleanor vance']);
        return (this.state.reviews || []).filter(r => {
            if (!r || r.id === 'REV-MWZ6761R') return false;
            const authorLower = String(r.author || r.name || '').trim().toLowerCase();
            return !blockedDemoAuthors.has(authorLower);
        });
    }

    addReview(reviewData) {
        if (!this.state.reviews) this.state.reviews = [];
        const newReview = {
            id: reviewData.id || ("REV-" + Date.now().toString(36).toUpperCase()),
            name: reviewData.name || reviewData.author || "Anonymous Connoisseur",
            author: reviewData.author || reviewData.name || "Anonymous Connoisseur",
            location: reviewData.location || "Verified Collector",
            title: reviewData.title || "Tea Enthusiast",
            rating: Math.min(5, Math.max(1, parseInt(reviewData.rating, 10) || 5)),
            experienceType: reviewData.experienceType || "Single-Estate Experience",
            role: reviewData.role || reviewData.experienceType || "Estate Visitor",
            comment: reviewData.comment || reviewData.content || "",
            content: reviewData.content || reviewData.comment || "",
            date: reviewData.date || reviewData.date_str || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
        };
        this.state.reviews.unshift(newReview);
        this.saveState();

        if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.createReview === 'function') {
            TeaFactoryAPI.createReview({
                author: newReview.name,
                role: newReview.experienceType,
                location: newReview.location,
                rating: newReview.rating,
                title: newReview.title,
                content: newReview.comment
            }).catch(e => console.warn('Backend createReview error:', e));
        }

        return newReview;
    }

    async deleteReview(reviewId) {
        if (!this.state.reviews) this.state.reviews = [];
        this.state.reviews = this.state.reviews.filter(r => String(r.id) !== String(reviewId));
        this.saveState();

        try {
            if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.deleteReview === 'function') {
                await TeaFactoryAPI.deleteReview(reviewId);
            }
        } catch (e) {
            console.warn('Backend delete review error:', e);
        }
    }

    getGoogleReviewsState() {
        const def = {
            configured: true,
            placeId: 'ChIJu8y8EwBj5DoRv6N-RywIPUU',
            placeName: 'Rock One Wild Tea (Pvt) Ltd',
            formattedAddress: 'Wellawela, Gannilawaththa, Ettampitiya, Sri Lanka',
            rating: 0,
            userRatingCount: 0,
            googleMapsUri: 'https://maps.google.com/?cid=4989152948467442623',
            writeReviewUri: 'https://search.google.com/local/writereview?placeid=ChIJu8y8EwBj5DoRv6N-RywIPUU',
            reviewsUri: 'https://maps.google.com/?cid=4989152948467442623',
            lastSyncedAt: null,
            source: 'default',
            distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
            reviews: []
        };
        const cur = (this.state && this.state.googleReviewsData) ? this.state.googleReviewsData : {};
        return {
            ...def,
            ...cur,
            reviews: Array.isArray(cur.reviews) ? cur.reviews : []
        };
    }

    getGoogleReviews() {
        return this.getGoogleReviewsState().reviews || [];
    }

    async refreshGoogleReviews(force = false) {
        if (typeof TeaFactoryAPI === 'undefined') return this.getGoogleReviewsState();
        const res = force && typeof TeaFactoryAPI.syncGoogleReviews === 'function'
            ? await TeaFactoryAPI.syncGoogleReviews()
            : (typeof TeaFactoryAPI.fetchGoogleReviews === 'function' ? await TeaFactoryAPI.fetchGoogleReviews(force) : null);
        if (res && res.success) {
            this.state.googleReviewsData = {
                configured: Boolean(res.configured),
                placeId: res.placeId || 'ChIJu8y8EwBj5DoRv6N-RywIPUU',
                placeName: res.placeName || 'Rock One Wild Tea (Pvt) Ltd',
                formattedAddress: res.formattedAddress || 'Wellawela, Gannilawaththa, Ettampitiya, Sri Lanka',
                rating: Number(res.rating || 0),
                userRatingCount: Number(res.userRatingCount || 0),
                googleMapsUri: res.googleMapsUri || 'https://maps.google.com/?cid=4989152948467442623',
                writeReviewUri: res.writeReviewUri || 'https://search.google.com/local/writereview?placeid=ChIJu8y8EwBj5DoRv6N-RywIPUU',
                reviewsUri: res.reviewsUri || res.googleMapsUri || 'https://maps.google.com/?cid=4989152948467442623',
                lastSyncedAt: res.lastSyncedAt || new Date().toISOString(),
                source: res.source || 'google-places-v1',
                warning: res.warning || '',
                distribution: res.distribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
                reviews: Array.isArray(res.reviews) ? res.reviews : []
            };
            this.saveState();
            window.dispatchEvent(new CustomEvent('tea_google_reviews_synced', { detail: this.state.googleReviewsData }));
        }
        return this.getGoogleReviewsState();
    }

    getReviewStats() {
        const reviews = this.getReviews();
        if (!reviews || reviews.length === 0) {
            return { average: "0.0", count: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
        }
        const total = reviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0);
        const avg = (total / reviews.length).toFixed(1);
        const dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        reviews.forEach(r => {
            const star = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5)));
            dist[star] = (dist[star] || 0) + 1;
        });
        return {
            average: avg,
            count: reviews.length,
            distribution: dist
        };
    }

    getDefaultInquiries() {
        return [];
    }

    getInquiries() {
        return this.state.inquiries || [];
    }

    addInquiry(inquiryData) {
        if (!this.state.inquiries) this.state.inquiries = [];
        const newInquiry = {
            id: inquiryData.id || ("INQ-" + Math.floor(10000 + Math.random() * 90000)),
            fullName: inquiryData.fullName || "Anonymous Patron",
            email: inquiryData.email || "",
            phone: inquiryData.phone || "",
            country: inquiryData.country || "Global Connoisseur",
            organization: inquiryData.organization || "Private Reserve Member",
            interests: Array.isArray(inquiryData.interests) && inquiryData.interests.length > 0 
                ? inquiryData.interests 
                : [inquiryData.interests || "Numbered Collector Teak Wood Chests (Series 01–10)"],
            volumeTier: inquiryData.volumeTier || "Connoisseur Private Tier (1 – 5 Chests / Season)",
            contactMethod: inquiryData.contactMethod || "WhatsApp Priority Desk",
            notes: inquiryData.notes || "",
            date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
            status: "Pending Concierge Review",
            timestamp: Date.now()
        };
        this.state.inquiries.unshift(newInquiry);
        this.logMockInquiryEmail(newInquiry);
        this.saveState();

        if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.submitInquiry === 'function') {
            TeaFactoryAPI.submitInquiry({
                id: newInquiry.id,
                full_name: newInquiry.fullName,
                email: newInquiry.email,
                phone: newInquiry.phone,
                service_interested: Array.isArray(newInquiry.interests) ? newInquiry.interests.join(', ') : (newInquiry.interests || 'Private Reserve'),
                budget_range: newInquiry.volumeTier || 'VIP Tier',
                message: newInquiry.notes || ''
            }).catch(e => console.warn('Turso inquiry submit error:', e));
        }

        return newInquiry;
    }

    updateInquiryStatus(inquiryId, newStatus) {
        if (!this.state.inquiries) return;
        const inq = this.state.inquiries.find(i => String(i.id) === String(inquiryId));
        if (inq) {
            inq.status = newStatus;
            this.saveState();

            if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.updateInquiryStatus === 'function') {
                TeaFactoryAPI.updateInquiryStatus(inquiryId, newStatus).catch(e => console.warn('Turso inquiry status update error:', e));
            } else {
                fetch(`/api/inquiries/${encodeURIComponent(inquiryId)}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status: newStatus })
                }).catch(e => console.warn('Inquiry status update error:', e));
            }
        }
    }

    deleteInquiry(inquiryId) {
        if (!this.state.inquiries) return;
        this.state.inquiries = this.state.inquiries.filter(i => String(i.id) !== String(inquiryId));
        this.saveState();

        if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.deleteInquiry === 'function') {
            TeaFactoryAPI.deleteInquiry(inquiryId).catch(e => console.warn('Turso inquiry delete error:', e));
        } else {
            fetch(`/api/inquiries/${encodeURIComponent(inquiryId)}`, { method: 'DELETE' }).catch(e => console.warn('Inquiry delete error:', e));
        }
    }

    getDefaultProducts() {
        return [
            {
                id: 'prod-rock-one-black-tea',
                name: 'ROCK ONE WILD TEA – PREMIUM BLACK TEA',
                subtitle: 'A Distinctive Expression of Sri Lanka’s Uva Region.',
                specs: '50g | Orthodox Hand-Rolled Black Tea | Uva Medium, Sri Lanka',
                category: 'Black Tea',
                type: 'Orthodox Hand-Rolled Black Tea',
                teaType: 'Orthodox Hand-Rolled Black Tea',
                price: 23.0,
                price_usd: 23.0,
                shipping_fee_usd: 37.0,
                shippingCharge: 37.0,
                shippingFee: 37.0,
                ems_extra_usd: 0,
                emsShippingExtraUsd: 0,
                dhl_shipping_usd: 45.0,
                dhlShippingCharge: 45.0,
                dhlShippingFee: 45.0,
                dhl_extra_usd: 0,
                dhlShippingExtraUsd: 0,
                dhl_enabled: true,
                dhlEnabled: true,
                shipping_lkr: 500,
                shippingCharge_lkr: 500,
                shipping_extra_lkr: 0,
                shippingExtraLkr: 0,
                donationPercent: 5,
                donationCause: 'Cancer Hospital, Sri Lanka',
                weight: '50g',
                packSize: '50g',
                netWeight: '50g Pack',
                stock: 'In Stock',
                stock_quantity: 50,
                image: 'images/products/rock_one_black_tea_7.jpg',
                images: [
                    'images/products/rock_one_black_tea_7.jpg',
                    'images/products/rock_one_black_tea_1.jpg',
                    'images/products/rock_one_black_tea_3.jpg',
                    'images/products/rock_one_black_tea_5.jpg',
                    'images/1 (5).jpeg'
                ],
                gallery: [
                    'images/products/rock_one_black_tea_7.jpg',
                    'images/products/rock_one_black_tea_1.jpg',
                    'images/products/rock_one_black_tea_3.jpg',
                    'images/products/rock_one_black_tea_5.jpg',
                    'images/1 (5).jpeg'
                ],
                desc: 'Discover our handcrafted premium Ceylon black tea, grown in our family-owned tea garden surrounded by natural forest landscapes in Sri Lanka’s Uva Medium Growing Region. Made from TRI 2025 tea cultivar, each small batch is carefully hand-rolled and traditionally crafted by our family. Experience a smooth, naturally sweet cup with delicate floral notes, a gentle honey-like aroma and distinctive citrus character.',
                description: 'Discover our handcrafted premium Ceylon black tea, grown in our family-owned tea garden surrounded by natural forest landscapes in Sri Lanka’s Uva Medium Growing Region. Made from TRI 2025 tea cultivar, each small batch is carefully hand-rolled and traditionally crafted by our family. Experience a smooth, naturally sweet cup with delicate floral notes, a gentle honey-like aroma and distinctive citrus character.',
                leafGrade: 'Orthodox Hand-Rolled Black Tea (TRI 2025)',
                elevation: 'Uva Medium, Sri Lanka (3,000–5,000 ft)',
                harvestSeason: 'Uva Seasonal Flush 2026',
                steepTemp: '95°C - 100°C',
                steepTime: '3 - 4 mins',
                steepSeconds: 180,
                headline: 'A Distinctive Expression of Sri Lanka’s Uva Region.',
                tagline: 'A Distinctive Expression of Sri Lanka’s Uva Region.',
                closingLine: 'From Our Wild Forest Tea Garden to Your Cup.',
                flavorProfile: 'Wintergreen Aroma • Balanced Strength • Elegant Snappy Finish',
                tastingNotes: ['Wintergreen & Mint', 'Oak & Cedar', 'Edged with Honey', 'Balanced & Elegant'],
                flavor_notes: ['Wintergreen & Mint', 'Oak & Cedar', 'Edged with Honey', 'Balanced & Elegant'],
                tastingAroma: 'Wintergreen opening into mint, oak and cedar, edged with honey.',
                tastingStrength: 'Balanced, with modest astringency and a light, snappy character.',
                tastingFinish: 'Elegant and rewarding, tapering swiftly on the palate.',
                sensoryRadar: { floral: 92, malty: 78, sweetness: 88, astringency: 32, body: 82, aroma: 94 },
                rating: 0,
                reviewsCount: 0,
                cultivar: 'TRI 2025',
                origin: 'Uva Medium, Sri Lanka',
                caffeine: 'Naturally Contains Caffeine',
                serving: 'Morning and Afternoon',
                production: 'Small-Batch Family Craftsmanship',
                teaGarden: 'Family-Owned Tea Garden',
                processing: 'Orthodox Hand-Rolled Black Tea',
                philosophy: 'Small Batches. Personal Care. Exceptional Ceylon Tea. We believe exceptional tea begins with nature and is perfected through craftsmanship. Our family personally cares for our own tea garden and handcrafts every small batch with dedication and attention to detail. Surrounded by natural forest landscapes in Sri Lanka’s Uva region, our tea reflects our connection to the land and our passion for sharing authentic Ceylon tea with the world. From Our Wild Forest Tea Garden to Your Cup.',
                about: 'Discover our handcrafted premium Ceylon black tea, grown in our family-owned tea garden surrounded by natural forest landscapes in Sri Lanka’s Uva Medium Growing Region. Made from TRI 2025 tea cultivar, each small batch is carefully hand-rolled and traditionally crafted by our family. Experience a smooth, naturally sweet cup with delicate floral notes, a gentle honey-like aroma and distinctive citrus character.',
                variants: [
                    { id: 'v1', label: '1x 50g Pack ($17.00)', multiplier: 1.0, stock: 50, default: true },
                    { id: 'v2', label: '2x 50g Packs (100g) ($32.00)', multiplier: 1.882, stock: 25 },
                    { id: 'v3', label: '5x 50g Master Pack (250g) ($75.00)', multiplier: 4.412, stock: 12 }
                ]
            }
        ];
    }

    initializeDefaultState() {
        this.state = {
            currentSeason: {
                name: "Royal Emerald Reserve",
                seriesNumber: 1,
                pricePerBox: 150.00
            },
            boxes: [],
            products: [],
            bookings: [],
            tourSlots: [],
            announcements: [],
            gallery: [...DEFAULT_GALLERY_IMAGES],
            emailLogs: [],
            orders: [],
            reviews: [],
            googleReviewsData: null,
            inquiries: [],
            users: [],
            cart: [],
            activeCurrency: "USD",
            coupons: [
                { id: 'cpn-1', code: 'ESTATE15', percent: 15, label: '15% OFF Championship Reserve', status: 'active', min_spend: 0, start_date: null, expiry_date: null, visibility: 'private', created_at: new Date().toISOString() },
                { id: 'cpn-2', code: 'WILD10', percent: 10, label: '10% OFF Single-Estate Harvest', status: 'active', min_spend: 0, start_date: null, expiry_date: null, visibility: 'private', created_at: new Date().toISOString() },
                { id: 'cpn-3', code: 'CEYLON20', percent: 20, label: '20% OFF Highland Flush', status: 'active', min_spend: 0, start_date: null, expiry_date: null, visibility: 'private', created_at: new Date().toISOString() },
                { id: 'cpn-4', code: 'COLLECTOR', percent: 10, label: '10% OFF Collector Allocation', status: 'active', min_spend: 0, start_date: null, expiry_date: null, visibility: 'private', created_at: new Date().toISOString() },
                { id: 'cpn-5', code: 'ROCKONE', percent: 10, label: '10% OFF Welcome Privilege', status: 'active', min_spend: 0, start_date: null, expiry_date: null, visibility: 'public', created_at: new Date().toISOString() }
            ]
        };
        this.saveState();
    }

    _stripLargeDataUris(value, seen = new WeakSet()) {
        if (typeof value === 'string') {
            return (value.startsWith('data:') && value.length > 2048) ? '' : value;
        }
        if (!value || typeof value !== 'object') return value;
        if (seen.has(value)) return undefined;
        seen.add(value);
        if (Array.isArray(value)) {
            return value
                .map(v => this._stripLargeDataUris(v, seen))
                .filter(v => v !== '');
        }
        const out = {};
        for (const k of Object.keys(value)) {
            out[k] = this._stripLargeDataUris(value[k], seen);
        }
        return out;
    }

    _buildCompactStorageState() {
        const base = { ...(this.state || {}) };
        delete base.heroSlides;
        delete base.gallery;
        delete base.tourGallery;
        delete base.announcements;
        return this._stripLargeDataUris(base);
    }

    saveState() {
        try {
            const fullJson = JSON.stringify(this.state);
            if (fullJson.length <= 1500000) {
                localStorage.setItem(this.storageKey, fullJson);
                return true;
            }
        } catch (_) {}

        try {
            if (this.heroSlidesKey) localStorage.removeItem(this.heroSlidesKey);
            if (this.galleryKey) localStorage.removeItem(this.galleryKey);
            if (this.tourGalleryKey) localStorage.removeItem(this.tourGalleryKey);
        } catch (_) {}

        try {
            if (this.state) {
                const compactState = this._buildCompactStorageState();
                localStorage.setItem(this.storageKey, JSON.stringify(compactState));
                return true;
            }
        } catch (err) {
            // Last-resort minimal transactional save (cart + orders + auth + currency)
            try {
                const minimalState = this._stripLargeDataUris({
                    cart: this.state.cart || [],
                    orders: (this.state.orders || []).slice(0, 25),
                    bookings: (this.state.bookings || []).slice(0, 25),
                    activeCurrency: this.state.activeCurrency || 'USD',
                    currentUser: this.state.currentUser || null,
                    recentOrderIds: this.state.recentOrderIds || [],
                    currentSeason: this.state.currentSeason || null,
                    tourSettings: this.state.tourSettings || null
                });
                localStorage.setItem(this.storageKey, JSON.stringify(minimalState));
                return true;
            } catch (err2) {
                console.error('[Store] Failed to save state to localStorage:', err2 || err);
            }
        }
        return false;
    }

    // ─── Multi-Currency Engine ────────────────────────────────────────────────
    getCurrencies() {
        return CURRENCIES;
    }

    getActiveCurrency() {
        return (this.state && this.state.activeCurrency && CURRENCIES[this.state.activeCurrency]) 
            ? this.state.activeCurrency 
            : 'USD';
    }

    setActiveCurrency(currencyCode) {
        const code = (currencyCode || '').toUpperCase();
        if (CURRENCIES[code]) {
            this.state.activeCurrency = code;
            this.saveState();
            return true;
        }
        return false;
    }

    formatCurrency(usdAmount, targetCurrency = null) {
        const code = targetCurrency || this.getActiveCurrency();
        const curr = CURRENCIES[code] || CURRENCIES.USD;
        const num = typeof usdAmount === 'number' ? usdAmount : parseFloat(usdAmount || 0);
        const converted = num * curr.rate;
        
        let formattedVal;
        if (curr.decimals === 0) {
            formattedVal = Math.round(converted).toLocaleString('en-US');
        } else {
            formattedVal = converted.toLocaleString('en-US', {
                minimumFractionDigits: curr.decimals,
                maximumFractionDigits: curr.decimals
            });
        }
        return `${curr.symbol}${formattedVal}`;
    }

    // ─── Seasonal Themes & International Occasions Engine ─────────────────────
    getSeasonalThemes() {
        const customGreetings = this.getThemeGreetings();
        return DEFAULT_SEASONAL_THEMES.map(t => {
            const customText = customGreetings[t.id];
            const isCustom = customText !== undefined && customText !== null && customText.trim() !== '' && customText.trim() !== t.bannerText;
            return {
                ...t,
                bannerText: isCustom ? customText.trim() : t.bannerText,
                isCustomGreeting: isCustom,
                defaultBannerText: t.bannerText
            };
        });
    }

    getThemeGreetings() {
        if (!this.state.themeGreetings) {
            try {
                const saved = localStorage.getItem('tea_factory_theme_greetings');
                this.state.themeGreetings = saved ? JSON.parse(saved) : {};
            } catch(e) {
                this.state.themeGreetings = {};
            }
        }
        return this.state.themeGreetings || {};
    }

    getThemeGreeting(themeId) {
        const greetings = this.getThemeGreetings();
        if (greetings && greetings[themeId] !== undefined && greetings[themeId] !== null && greetings[themeId].trim() !== '') {
            return greetings[themeId].trim();
        }
        const found = DEFAULT_SEASONAL_THEMES.find(t => t.id === themeId);
        return found ? found.bannerText : '';
    }

    setThemeGreeting(themeId, newGreeting) {
        const greetings = this.getThemeGreetings();
        const trimmed = (newGreeting || '').trim();
        greetings[themeId] = trimmed;
        this.state.themeGreetings = greetings;
        try {
            localStorage.setItem('tea_factory_theme_greetings', JSON.stringify(greetings));
        } catch(e) {}

        const activeId = this.getActiveThemeId();
        if (activeId === themeId) {
            this.updateThemeSettings({
                activeThemeId: themeId,
                customBannerText: trimmed
            });
            try { sessionStorage.removeItem(`tea_banner_dismissed_${themeId}`); } catch(e){}
            if (typeof window !== 'undefined' && window.appApplyTheme) {
                window.appApplyTheme(themeId);
            }
        }
        this.saveState();
        this._persistThemeConfigRemote();
        return true;
    }

    resetThemeGreeting(themeId) {
        const greetings = this.getThemeGreetings();
        delete greetings[themeId];
        this.state.themeGreetings = greetings;
        try {
            localStorage.setItem('tea_factory_theme_greetings', JSON.stringify(greetings));
        } catch(e) {}

        const targetTheme = DEFAULT_SEASONAL_THEMES.find(t => t.id === themeId);
        const defaultText = targetTheme ? targetTheme.bannerText : '';

        const activeId = this.getActiveThemeId();
        if (activeId === themeId) {
            this.updateThemeSettings({
                activeThemeId: themeId,
                customBannerText: defaultText
            });
            try { sessionStorage.removeItem(`tea_banner_dismissed_${themeId}`); } catch(e){}
            if (typeof window !== 'undefined' && window.appApplyTheme) {
                window.appApplyTheme(themeId);
            }
        }
        this.saveState();
        this._persistThemeConfigRemote();
        return defaultText;
    }

    getActiveThemeId() {
        const id = (this.state && this.state.activeTheme) || localStorage.getItem('tea_factory_active_theme') || 'classic';
        const exists = DEFAULT_SEASONAL_THEMES.some(t => t.id === id);
        return exists ? id : 'classic';
    }

    getActiveTheme() {
        const themeId = this.getActiveThemeId();
        const themes = this.getSeasonalThemes();
        return themes.find(t => t.id === themeId) || themes[0];
    }

    getThemeSettings() {
        const currentTheme = this.getActiveTheme();
        if (!this.state.themeSettings) {
            this.state.themeSettings = {
                activeThemeId: currentTheme.id,
                bannerEnabled: true,
                customBannerText: currentTheme.bannerText,
                effectsEnabled: true
            };
        }
        return this.state.themeSettings;
    }

    setActiveTheme(themeId, customBannerText = null, enableEffects = true) {
        const found = DEFAULT_SEASONAL_THEMES.find(t => t.id === themeId);
        if (!found) return false;

        this.state.activeTheme = themeId;
        if (!this.state.themeSettings) {
            this.state.themeSettings = { activeThemeId: themeId, bannerEnabled: true, customBannerText: found.bannerText, effectsEnabled: true };
        }
        this.state.themeSettings.activeThemeId = themeId;
        this.state.themeSettings.customBannerText = (customBannerText !== null) ? customBannerText : found.bannerText;
        if (enableEffects !== undefined) {
            this.state.themeSettings.effectsEnabled = enableEffects;
        }

        localStorage.setItem('tea_factory_active_theme', themeId);
        this.saveState();
        this._persistThemeConfigRemote();

        if (typeof window !== 'undefined' && window.appApplyTheme) {
            window.appApplyTheme(themeId);
        }
        return true;
    }

    updateThemeSettings(settings) {
        if (!this.state.themeSettings) {
            const currentTheme = this.getActiveTheme();
            this.state.themeSettings = { activeThemeId: currentTheme.id, bannerEnabled: true, customBannerText: currentTheme.bannerText, effectsEnabled: true };
        }
        const prevThemeId = this.state.activeTheme || 'classic';
        this.state.themeSettings = { ...this.state.themeSettings, ...settings };
        if (settings.activeThemeId) {
            this.state.activeTheme = settings.activeThemeId;
            localStorage.setItem('tea_factory_active_theme', settings.activeThemeId);

            // If theme changed and no customBannerText was specifically provided, sync to new theme's celebratory greeting
            if (settings.activeThemeId !== prevThemeId && !settings.customBannerText) {
                const targetTheme = DEFAULT_SEASONAL_THEMES.find(t => t.id === settings.activeThemeId);
                if (targetTheme) {
                    this.state.themeSettings.customBannerText = targetTheme.bannerText;
                }
            }
        }
        this.saveState();
        this._persistThemeConfigRemote();

        if (typeof window !== 'undefined' && window.appApplyTheme) {
            window.appApplyTheme(this.state.activeTheme || 'classic');
        }
        return this.state.themeSettings;
    }

    _buildThemeSyncPayload() {
        const activeThemeId = this.getActiveThemeId();
        const themeSettings = this.getThemeSettings();
        const themeGreetings = this.getThemeGreetings();
        return {
            activeThemeId,
            themeSettings: {
                activeThemeId,
                bannerEnabled: themeSettings.bannerEnabled !== false,
                customBannerText: themeSettings.customBannerText || '',
                effectsEnabled: themeSettings.effectsEnabled !== false
            },
            themeGreetings,
            updatedAt: new Date().toISOString()
        };
    }

    _persistThemeConfigRemote() {
        this._themeMutationSeq = (this._themeMutationSeq || 0) + 1;
        if (typeof TeaFactoryAPI === 'undefined' || typeof TeaFactoryAPI.saveThemeConfig !== 'function') return;
        const payload = this._buildThemeSyncPayload();
        TeaFactoryAPI.saveThemeConfig(payload).catch(e => {
            console.warn('Seasonal theme Turso sync notice:', e);
        });
    }

    _applyServerThemeConfig(serverRes) {
        if (!serverRes || !serverRes.success || !serverRes.configured || !serverRes.data) return false;
        const cfg = serverRes.data;
        const remoteId = String(cfg.activeThemeId || (cfg.themeSettings && cfg.themeSettings.activeThemeId) || 'classic').trim();
        const validTheme = DEFAULT_SEASONAL_THEMES.find(t => t.id === remoteId);
        const finalId = validTheme ? validTheme.id : 'classic';
        const finalThemeObj = validTheme || DEFAULT_SEASONAL_THEMES[0];

        if (cfg.themeGreetings && typeof cfg.themeGreetings === 'object') {
            this.state.themeGreetings = { ...cfg.themeGreetings };
            try {
                localStorage.setItem('tea_factory_theme_greetings', JSON.stringify(this.state.themeGreetings));
            } catch (_) {}
        }

        const remoteSettings = (cfg.themeSettings && typeof cfg.themeSettings === 'object') ? cfg.themeSettings : {};
        const customGreetingForActive = (this.state.themeGreetings && this.state.themeGreetings[finalId]) || '';
        this.state.activeTheme = finalId;
        this.state.themeSettings = {
            activeThemeId: finalId,
            bannerEnabled: remoteSettings.bannerEnabled !== false,
            customBannerText: remoteSettings.customBannerText || customGreetingForActive || finalThemeObj.bannerText,
            effectsEnabled: remoteSettings.effectsEnabled !== false
        };
        try {
            localStorage.setItem('tea_factory_active_theme', finalId);
        } catch (_) {}
        this.saveState();

        if (typeof window !== 'undefined') {
            if (typeof window.appApplyTheme === 'function') {
                window.appApplyTheme(finalId);
            }
            window.dispatchEvent(new CustomEvent('tea_theme_synced', { detail: { themeId: finalId, themeSettings: this.state.themeSettings } }));
        }
        return true;
    }

    async syncSeasonalThemeFast() {
        if (typeof TeaFactoryAPI === 'undefined' || typeof TeaFactoryAPI.fetchThemeConfig !== 'function') return false;
        if (this._themeFastPromise) return this._themeFastPromise;
        const seqAtStart = this._themeMutationSeq || 0;
        this._themeFastPromise = (async () => {
            try {
                const res = await TeaFactoryAPI.fetchThemeConfig();
                if (res && res.configured && seqAtStart === (this._themeMutationSeq || 0)) {
                    return this._applyServerThemeConfig(res);
                }
                return false;
            } catch (_) {
                return false;
            } finally {
                this._themeFastPromise = null;
            }
        })();
        return this._themeFastPromise;
    }

    _normalizeTourSettings(rawObj) {
        const raw = rawObj || {};
        const merged = { ...DEFAULT_TOUR_SETTINGS, ...raw };
        if (!merged.maxCapacityVersion && Number(merged.maxCapacity) === 8) {
            merged.maxCapacity = DEFAULT_TOUR_SETTINGS.maxCapacity;
        }
        // Keep two-experience defaults populated seamlessly when migrating older saved settings
        if (!raw.gongfuPackageName) {
            merged.gongfuPackageName = DEFAULT_TOUR_SETTINGS.gongfuPackageName;
        }
        if (raw.gongfuLocalPriceLkr !== undefined) merged.gongfuLocalPriceLkr = Math.max(0, Number(raw.gongfuLocalPriceLkr) || 0);
        else if (raw.gongfuPriceLkr !== undefined) merged.gongfuLocalPriceLkr = Math.max(0, Number(raw.gongfuPriceLkr) || 0);
        else merged.gongfuLocalPriceLkr = Number(merged.priceLkr) || DEFAULT_TOUR_SETTINGS.gongfuLocalPriceLkr;
        merged.gongfuPriceLkr = merged.gongfuLocalPriceLkr;

        if (raw.gongfuForeignPriceUsd !== undefined) merged.gongfuForeignPriceUsd = Math.max(0, Number(raw.gongfuForeignPriceUsd) || 0);
        else if (raw.gongfuPriceUsd !== undefined) merged.gongfuForeignPriceUsd = Math.max(0, Number(raw.gongfuPriceUsd) || 0);
        else merged.gongfuForeignPriceUsd = Number(merged.priceUsd) || DEFAULT_TOUR_SETTINGS.gongfuForeignPriceUsd;
        merged.gongfuPriceUsd = merged.gongfuForeignPriceUsd;

        if (raw.gongfuForeignFreeEnabled !== undefined) merged.gongfuForeignFreeEnabled = Boolean(raw.gongfuForeignFreeEnabled);
        else if (raw.gongfuPromoFreeEnabled !== undefined) merged.gongfuForeignFreeEnabled = Boolean(raw.gongfuPromoFreeEnabled);
        else merged.gongfuForeignFreeEnabled = true;

        if (raw.gongfuLocalFreeEnabled !== undefined) merged.gongfuLocalFreeEnabled = Boolean(raw.gongfuLocalFreeEnabled);
        else merged.gongfuLocalFreeEnabled = false;

        merged.gongfuPromoFreeEnabled = merged.gongfuForeignFreeEnabled || merged.gongfuLocalFreeEnabled;
        if (raw.gongfuPromoEndDate === undefined) merged.gongfuPromoEndDate = DEFAULT_TOUR_SETTINGS.gongfuPromoEndDate;
        else merged.gongfuPromoEndDate = String(raw.gongfuPromoEndDate || '').trim();
        if (!raw.gongfuPromoLabel) merged.gongfuPromoLabel = DEFAULT_TOUR_SETTINGS.gongfuPromoLabel;
        if (raw.gongfuMaxCapacity === undefined) merged.gongfuMaxCapacity = Math.min(10, Math.max(1, Number(merged.maxCapacity) || DEFAULT_TOUR_SETTINGS.gongfuMaxCapacity));
        else merged.gongfuMaxCapacity = Math.min(10, Math.max(1, Number(raw.gongfuMaxCapacity) || 10));
        if (!raw.gongfuOperatingHours) merged.gongfuOperatingHours = DEFAULT_TOUR_SETTINGS.gongfuOperatingHours;
        if (!raw.gongfuSessionDuration) merged.gongfuSessionDuration = DEFAULT_TOUR_SETTINGS.gongfuSessionDuration;
        if (!Array.isArray(merged.gongfuTimeSlots) || merged.gongfuTimeSlots.length === 0) {
            merged.gongfuTimeSlots = [...DEFAULT_GONGFU_TOUR_SLOTS];
        }

        if (!raw.specialPackageName) merged.specialPackageName = DEFAULT_TOUR_SETTINGS.specialPackageName;
        if (raw.specialPriceLkr === undefined) merged.specialPriceLkr = Number(merged.priceLkr) || DEFAULT_TOUR_SETTINGS.specialPriceLkr;
        if (raw.specialPriceUsd === undefined) merged.specialPriceUsd = Number(merged.priceUsd) || DEFAULT_TOUR_SETTINGS.specialPriceUsd;
        if (raw.specialMaxCapacity === undefined) merged.specialMaxCapacity = Math.min(10, Math.max(1, Number(merged.maxCapacity) || DEFAULT_TOUR_SETTINGS.specialMaxCapacity));
        else merged.specialMaxCapacity = Math.min(10, Math.max(1, Number(raw.specialMaxCapacity) || 10));
        if (!raw.specialOperatingHours) merged.specialOperatingHours = DEFAULT_TOUR_SETTINGS.specialOperatingHours;
        if (!raw.specialSessionDuration) merged.specialSessionDuration = DEFAULT_TOUR_SETTINGS.specialSessionDuration;
        if (!Array.isArray(merged.specialTimeSlots) || merged.specialTimeSlots.length === 0) {
            merged.specialTimeSlots = [...DEFAULT_SPECIAL_TOUR_SLOTS];
        }

        if (!merged.highlandTerroir) merged.highlandTerroir = DEFAULT_TOUR_SETTINGS.highlandTerroir;
        if (!merged.locationSummary) merged.locationSummary = DEFAULT_TOUR_SETTINGS.locationSummary;
        return merged;
    }

    getTourSettings() {
        if (!this.state.tourSettings) {
            try {
                const saved = localStorage.getItem('tea_factory_tour_settings');
                if (saved) {
                    this.state.tourSettings = this._normalizeTourSettings(JSON.parse(saved));
                } else {
                    this.state.tourSettings = { ...DEFAULT_TOUR_SETTINGS };
                }
            } catch (e) {
                this.state.tourSettings = { ...DEFAULT_TOUR_SETTINGS };
            }
        } else {
            this.state.tourSettings = this._normalizeTourSettings(this.state.tourSettings);
        }
        return this.state.tourSettings;
    }

    isGongfuPromoDateValid(settingsObj = null) {
        const cfg = settingsObj || this.getTourSettings();
        const endStr = String((cfg && cfg.gongfuPromoEndDate) || '').trim();
        if (!endStr) return true;
        const todayLk = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().split('T')[0];
        return todayLk <= endStr;
    }

    isGongfuPromoFreeActive(settingsObj = null, visitorCountry = 'Worldwide') {
        const cfg = settingsObj || this.getTourSettings();
        if (!cfg || !this.isGongfuPromoDateValid(cfg)) return false;
        const cStr = String(visitorCountry || '').trim().toLowerCase();
        const isLocal = cStr === 'sri lanka' || cStr === 'local';
        if (isLocal) {
            return Boolean(cfg.gongfuLocalFreeEnabled);
        }
        return cfg.gongfuForeignFreeEnabled !== undefined
            ? Boolean(cfg.gongfuForeignFreeEnabled)
            : Boolean(cfg.gongfuPromoFreeEnabled);
    }

    getTourRateForCountry(expType = 'gongfu', country = 'Sri Lanka', settingsObj = null) {
        const cfg = settingsObj || this.getTourSettings();
        const resolvedExp = expType === 'special' ? 'special' : 'gongfu';
        const countryClean = String(country || 'Sri Lanka').trim();
        const isLocal = countryClean.toLowerCase() === 'sri lanka' || countryClean.toLowerCase() === 'local';

        if (resolvedExp === 'special') {
            const sLkr = Math.max(0, Number(cfg.specialPriceLkr ?? cfg.priceLkr ?? 1450));
            const sUsd = Math.max(0, Number(cfg.specialPriceUsd ?? cfg.priceUsd ?? (Number((sLkr / 305).toFixed(2)) || 4.75)));
            const priceLkr = isLocal ? sLkr : Math.round(sUsd * 305);
            const priceUsd = isLocal ? Number((sLkr / 305).toFixed(2)) : sUsd;
            return {
                expType: 'special',
                country: countryClean,
                isLocal,
                visitorType: isLocal ? 'local' : 'foreign',
                visitorLabel: isLocal ? 'Sri Lankan Resident (Local Rate)' : 'International Visitor (Foreign Rate)',
                promoFreeActive: false,
                isFree: isLocal ? sLkr <= 0 : sUsd <= 0,
                priceLkr,
                priceUsd,
                regularPriceLkr: sLkr,
                regularPriceUsd: sUsd
            };
        }

        const gLocalLkr = Math.max(0, Number(cfg.gongfuLocalPriceLkr ?? cfg.gongfuPriceLkr ?? cfg.priceLkr ?? 1450));
        const gForeignUsd = Math.max(0, Number(cfg.gongfuForeignPriceUsd ?? cfg.gongfuPriceUsd ?? cfg.priceUsd ?? 4.75));
        const localPromo = this.isGongfuPromoFreeActive(cfg, 'Sri Lanka');
        const foreignPromo = this.isGongfuPromoFreeActive(cfg, 'Worldwide');

        if (isLocal) {
            const effLkr = localPromo ? 0 : gLocalLkr;
            const effUsd = localPromo ? 0 : Number((gLocalLkr / 305).toFixed(2));
            return {
                expType: 'gongfu',
                country: countryClean,
                isLocal: true,
                visitorType: 'local',
                visitorLabel: 'Sri Lankan Resident (Local Rate)',
                promoFreeActive: localPromo,
                isFree: localPromo || effLkr <= 0,
                priceLkr: effLkr,
                priceUsd: effUsd,
                regularPriceLkr: gLocalLkr,
                regularPriceUsd: Number((gLocalLkr / 305).toFixed(2))
            };
        }

        const effUsd = foreignPromo ? 0 : gForeignUsd;
        const effLkr = foreignPromo ? 0 : Math.round(gForeignUsd * 305);
        return {
            expType: 'gongfu',
            country: countryClean,
            isLocal: false,
            visitorType: 'foreign',
            visitorLabel: 'Foreign / International Visitor',
            promoFreeActive: foreignPromo,
            isFree: foreignPromo || effUsd <= 0,
            priceLkr: effLkr,
            priceUsd: effUsd,
            regularPriceLkr: Math.round(gForeignUsd * 305),
            regularPriceUsd: gForeignUsd
        };
    }

    getTourExperienceCatalog() {
        const cfg = this.getTourSettings();
        const gLocalLkr = cfg.gongfuLocalPriceLkr !== undefined ? Math.max(0, Number(cfg.gongfuLocalPriceLkr)) : (cfg.gongfuPriceLkr !== undefined ? Math.max(0, Number(cfg.gongfuPriceLkr)) : 1450);
        const gLocalUsd = Number((gLocalLkr / 305).toFixed(2));
        const gForeignUsd = cfg.gongfuForeignPriceUsd !== undefined ? Math.max(0, Number(cfg.gongfuForeignPriceUsd)) : (cfg.gongfuPriceUsd !== undefined ? Math.max(0, Number(cfg.gongfuPriceUsd)) : 4.75);
        const gForeignLkr = Math.round(gForeignUsd * 305);
        const foreignPromoActive = this.isGongfuPromoFreeActive(cfg, 'Worldwide');
        const localPromoActive = this.isGongfuPromoFreeActive(cfg, 'Sri Lanka');
        const promoEndDate = String(cfg.gongfuPromoEndDate || '').trim();
        const promoLabel = String(cfg.gongfuPromoLabel || DEFAULT_TOUR_SETTINGS.gongfuPromoLabel).trim();
        const sLkr = Number(cfg.specialPriceLkr ?? cfg.priceLkr) || 1450;
        const sUsd = Number(cfg.specialPriceUsd ?? cfg.priceUsd) || Number((sLkr / 305).toFixed(2)) || 4.75;

        return {
            gongfu: {
                id: 'gongfu',
                order: 1,
                badge: '01 • Main Experience',
                packageName: String(cfg.gongfuPackageName || DEFAULT_TOUR_SETTINGS.gongfuPackageName).replace(/^\s*0?[12]\.\s*/, '').trim(),
                subtitle: cfg.gongfuSubtitle || DEFAULT_TOUR_SETTINGS.gongfuSubtitle,
                operatingHours: cfg.gongfuOperatingHours || '8:30 AM – 7:00 PM',
                sessionDuration: cfg.gongfuSessionDuration || '1 Hour',
                priceLkr: localPromoActive ? 0 : gLocalLkr,
                priceUsd: foreignPromoActive ? 0 : gForeignUsd,
                regularPriceLkr: gLocalLkr,
                regularPriceUsd: gForeignUsd,
                localPriceLkr: localPromoActive ? 0 : gLocalLkr,
                localRegularPriceLkr: gLocalLkr,
                localPriceUsd: localPromoActive ? 0 : gLocalUsd,
                foreignPriceUsd: foreignPromoActive ? 0 : gForeignUsd,
                foreignRegularPriceUsd: gForeignUsd,
                foreignPriceLkr: foreignPromoActive ? 0 : gForeignLkr,
                foreignFreeEnabled: cfg.gongfuForeignFreeEnabled !== undefined ? Boolean(cfg.gongfuForeignFreeEnabled) : Boolean(cfg.gongfuPromoFreeEnabled),
                localFreeEnabled: Boolean(cfg.gongfuLocalFreeEnabled),
                foreignPromoActive,
                localPromoActive,
                promoFreeEnabled: Boolean(cfg.gongfuForeignFreeEnabled ?? cfg.gongfuPromoFreeEnabled),
                promoFreeActive: foreignPromoActive,
                promoEndDate,
                promoLabel,
                maxCapacity: Math.max(1, Math.min(10, Number(cfg.gongfuMaxCapacity ?? cfg.maxCapacity) || 10)),
                timeSlots: Array.isArray(cfg.gongfuTimeSlots) && cfg.gongfuTimeSlots.length > 0 ? [...cfg.gongfuTimeSlots] : [...DEFAULT_GONGFU_TOUR_SLOTS],
                image: 'images/New%20folder/IMG_1315.HEIC.jpeg',
                oneGroupPerDay: false
            },
            special: {
                id: 'special',
                order: 2,
                badge: '02 • Intimate Family Estate Experience',
                packageName: String(cfg.specialPackageName || DEFAULT_TOUR_SETTINGS.specialPackageName).replace(/^\s*0?[12]\.\s*/, '').trim(),
                subtitle: cfg.specialSubtitle || DEFAULT_TOUR_SETTINGS.specialSubtitle,
                operatingHours: cfg.specialOperatingHours || '9:30 AM / 11:30 AM / 2:00 PM',
                sessionDuration: cfg.specialSessionDuration || 'Approximately 1.5–2 hours',
                priceLkr: sLkr,
                priceUsd: sUsd,
                regularPriceLkr: sLkr,
                regularPriceUsd: sUsd,
                promoFreeEnabled: false,
                promoFreeActive: false,
                promoEndDate: '',
                promoLabel: '',
                maxCapacity: Math.max(1, Math.min(10, Number(cfg.specialMaxCapacity ?? cfg.maxCapacity) || 10)),
                timeSlots: Array.isArray(cfg.specialTimeSlots) && cfg.specialTimeSlots.length > 0 ? [...cfg.specialTimeSlots] : [...DEFAULT_SPECIAL_TOUR_SLOTS],
                image: 'images/New%20folder/IMG_2345.JPG.jpeg',
                oneGroupPerDay: true
            }
        };
    }

    updateTourSettings(newSettings) {
        this.getTourSettings();
        this.state.tourSettings = this._normalizeTourSettings({
            ...this.state.tourSettings,
            ...newSettings
        });
        const cat = this.getTourExperienceCatalog();
        if (Array.isArray(this.state.tourSlots) && this.state.tourSlots.length > 0) {
            this.state.tourSlots = this.state.tourSlots.map(s => {
                const exp = this.resolveTourExperienceType(s.experienceType || s.category || s.package || s.name, s.timeSlot || s.time_slot);
                const meta = exp === 'special' ? cat.special : cat.gongfu;
                return {
                    ...s,
                    experienceType: exp,
                    category: exp === 'special' ? 'special_experience' : 'gongfu_experience',
                    package: meta.packageName,
                    name: meta.packageName,
                    max_capacity: meta.maxCapacity,
                    price: meta.priceUsd,
                    price_lkr: meta.priceLkr
                };
            });
        }
        try {
            localStorage.setItem('tea_factory_tour_settings', JSON.stringify(this.state.tourSettings));
            if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.markPublicCacheMutated === 'function') {
                TeaFactoryAPI.markPublicCacheMutated();
            }
            fetch('/api/tours/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(this.state.tourSettings)
            }).catch(() => {});
        } catch (e) {}
        this.saveState();
        return this.state.tourSettings;
    }

    getTourBookings() {
        return (this.state.bookings || []).filter(b => b.type === 'tour');
    }

    getGongfuTourTimeSlots() {
        const cfg = this.getTourSettings();
        return Array.isArray(cfg.gongfuTimeSlots) && cfg.gongfuTimeSlots.length > 0
            ? [...cfg.gongfuTimeSlots]
            : [...DEFAULT_GONGFU_TOUR_SLOTS];
    }

    getSpecialTourTimeSlots() {
        const cfg = this.getTourSettings();
        return Array.isArray(cfg.specialTimeSlots) && cfg.specialTimeSlots.length > 0
            ? [...cfg.specialTimeSlots]
            : [...DEFAULT_SPECIAL_TOUR_SLOTS];
    }

    getCanonicalTourTimeSlots(experienceType = 'special') {
        return experienceType === 'gongfu' ? this.getGongfuTourTimeSlots() : this.getSpecialTourTimeSlots();
    }

    resolveTourExperienceType(experienceOrPkg = '', timeSlot = '') {
        const raw = String(experienceOrPkg || '').trim().toLowerCase();
        const slotStr = String(timeSlot || '').trim().replace(/^0/, '');
        if (raw === 'special' || raw === 'family_special' || raw === 'special_experience' || /one\s*family|one\s*estate|one\s*special/.test(raw)) {
            return 'special';
        }
        if (raw === 'gongfu' || raw === 'gongfu_experience') {
            return 'gongfu';
        }
        if (DEFAULT_GONGFU_TOUR_SLOTS.some(s => s.toLowerCase() === slotStr.toLowerCase()) || slotStr.includes('-')) {
            return 'gongfu';
        }
        if (DEFAULT_SPECIAL_TOUR_SLOTS.some(s => s.toLowerCase() === slotStr.toLowerCase())) {
            return 'special';
        }
        return 'gongfu';
    }

    _parseClockMinutes(timeStr) {
        const clean = String(timeStr || '').trim().toUpperCase().replace(/\./g, ':');
        const m = clean.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
        if (!m) return null;
        let h = parseInt(m[1], 10);
        const mins = parseInt(m[2], 10);
        const ampm = (m[3] || '').toUpperCase();
        if (isNaN(h) || isNaN(mins) || mins < 0 || mins > 59) return null;
        if (ampm === 'PM' && h < 12) h += 12;
        if (ampm === 'AM' && h === 12) h = 0;
        return h * 60 + mins;
    }

    _formatMinutesClock(mins) {
        const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(mins)));
        const h24 = Math.floor(clamped / 60);
        const m = clamped % 60;
        const ampm = h24 >= 12 ? 'PM' : 'AM';
        const h12 = h24 % 12 === 0 ? 12 : (h24 % 12);
        return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
    }

    _normalizeTourSlotTime(raw, experienceType = '') {
        const clean = String(raw || '').trim().replace(/\s*[\u2013\u2014-]\s*/g, ' - ').replace(/^0/, '');
        const exp = this.resolveTourExperienceType(experienceType, clean);
        if (exp === 'gongfu') {
            const matched = DEFAULT_GONGFU_TOUR_SLOTS.find(s => s.toLowerCase() === clean.toLowerCase());
            if (matched) return matched;
            const upper = clean.toUpperCase();
            const prefixMatch = DEFAULT_GONGFU_TOUR_SLOTS.find(s => s.toUpperCase().startsWith(upper + ' '));
            if (prefixMatch) return prefixMatch;
            if (clean.includes(' - ')) {
                const [sPart, ePart] = clean.split(' - ');
                const sMin = this._parseClockMinutes(sPart);
                const eMin = this._parseClockMinutes(ePart);
                if (sMin !== null && eMin !== null && eMin > sMin) {
                    return `${this._formatMinutesClock(sMin)} - ${this._formatMinutesClock(eMin)}`;
                }
            }
            const single = this._parseClockMinutes(clean);
            if (single !== null && single >= 510 && single <= 1080) {
                return `${this._formatMinutesClock(single)} - ${this._formatMinutesClock(single + 60)}`;
            }
            return clean || DEFAULT_GONGFU_TOUR_SLOTS[0];
        }
        const upper = clean.toUpperCase().replace(/^0/, '');
        if (upper.startsWith('9:30')) return '9:30 AM';
        if (upper.startsWith('11:30')) return '11:30 AM';
        if (upper.startsWith('2:00') || upper.startsWith('14:00')) return '2:00 PM';
        return clean || '9:30 AM';
    }

    _parseTourSlotWindow(timeSlot, experienceType = '', packageName = '') {
        const exp = this.resolveTourExperienceType(experienceType || packageName, timeSlot);
        const norm = this._normalizeTourSlotTime(timeSlot, exp);
        if (exp === 'special' || DEFAULT_SPECIAL_SLOT_WINDOWS[norm]) {
            if (DEFAULT_SPECIAL_SLOT_WINDOWS[norm]) return DEFAULT_SPECIAL_SLOT_WINDOWS[norm];
            const st = this._parseClockMinutes(norm);
            return st !== null ? [st, st + 120] : [570, 690];
        }
        if (norm.includes(' - ')) {
            const [sPart, ePart] = norm.split(' - ');
            const sMin = this._parseClockMinutes(sPart);
            const eMin = this._parseClockMinutes(ePart);
            if (sMin !== null && eMin !== null && eMin > sMin) return [sMin, eMin];
        }
        const st = this._parseClockMinutes(norm);
        return st !== null ? [st, st + 60] : [510, 570];
    }

    _tourWindowsOverlap(winA, winB) {
        return Array.isArray(winA) && Array.isArray(winB) && winA[0] < winB[1] && winB[0] < winA[1];
    }

    _isTourBookingActive(booking) {
        if (!booking) return false;
        const st = String(booking.status || '').trim().toLowerCase();
        return !['cancelled', 'canceled', 'rejected', 'slip rejected', 'declined', 'pending_card', 'awaiting card payment', 'card declined'].includes(st);
    }

    getActiveTourBookingsForDate(dateStr) {
        const cleanDate = String(dateStr || '').trim();
        if (!cleanDate) return [];
        const byId = new Map();

        const serverDateSummary = this.state && this.state.tourDateSummaries && this.state.tourDateSummaries[cleanDate];
        if (serverDateSummary && Array.isArray(serverDateSummary.activeBookings)) {
            serverDateSummary.activeBookings.forEach(item => {
                if (!item) return;
                const exp = this.resolveTourExperienceType(item.experienceType || item.packageName, item.timeSlot);
                const key = String(item.id || `${cleanDate}-${exp}-${item.timeSlot}`);
                byId.set(key, {
                    id: item.id || key,
                    tourDate: cleanDate,
                    experienceType: exp,
                    packageName: item.packageName || '',
                    timeSlot: this._normalizeTourSlotTime(item.timeSlot, exp),
                    guestCount: Number(item.guestCount) || 1,
                    status: item.status || 'reserved'
                });
            });
        }

        if (this.state && this.state.tourReservedDates && this.state.tourReservedDates[cleanDate]) {
            const info = this.state.tourReservedDates[cleanDate];
            const list = Array.isArray(info.bookings) && info.bookings.length > 0 ? info.bookings : [info];
            list.forEach(entry => {
                if (!entry || !this._isTourBookingActive(entry)) return;
                const exp = this.resolveTourExperienceType(entry.experienceType || entry.packageName, entry.timeSlot || entry.time_slot);
                const slot = this._normalizeTourSlotTime(entry.timeSlot || entry.time_slot, exp);
                const id = String(entry.bookingId || entry.id || `${cleanDate}-${exp}-${slot}`);
                if (!byId.has(id)) {
                    byId.set(id, {
                        id,
                        tourDate: cleanDate,
                        experienceType: exp,
                        packageName: entry.packageName || '',
                        timeSlot: slot,
                        guestCount: Number(entry.guestCount || entry.guest_count) || 1,
                        status: entry.status || 'reserved'
                    });
                }
            });
        }

        (this.state.bookings || []).forEach(b => {
            if (!b || b.type !== 'tour' || !this._isTourBookingActive(b)) return;
            const dKey = String(b.tourDate || b.tour_date || '').trim();
            if (dKey !== cleanDate) return;
            const exp = this.resolveTourExperienceType(b.experienceType || b.packageName, b.timeSlot || b.time_slot);
            const slot = this._normalizeTourSlotTime(b.timeSlot || b.time_slot, exp);
            const id = String(b.id || b.bookingId || `${cleanDate}-${exp}-${slot}`);
            if (!byId.has(id)) {
                byId.set(id, {
                    id,
                    tourDate: cleanDate,
                    experienceType: exp,
                    packageName: b.packageName || '',
                    timeSlot: slot,
                    guestCount: Number(b.guests || b.guestCount || b.guest_count) || 1,
                    status: b.status || 'Pending Verification'
                });
            }
        });

        return Array.from(byId.values());
    }

    checkTourBookingConflict(dateStr, timeSlot, experienceType = 'gongfu', excludeBookingId = '') {
        const cleanDate = String(dateStr || '').trim();
        if (!cleanDate) return { isBlocked: false };

        const targetExp = this.resolveTourExperienceType(experienceType, timeSlot);
        const normTargetSlot = this._normalizeTourSlotTime(timeSlot, targetExp);
        const targetWin = this._parseTourSlotWindow(normTargetSlot, targetExp);
        const activeRows = this.getActiveTourBookingsForDate(cleanDate);

        for (const r of activeRows) {
            if (!r) continue;
            if (excludeBookingId && String(r.id) === String(excludeBookingId)) continue;
            const rExp = this.resolveTourExperienceType(r.experienceType || r.packageName, r.timeSlot);
            const rSlot = this._normalizeTourSlotTime(r.timeSlot, rExp);
            const rWin = this._parseTourSlotWindow(rSlot, rExp, r.packageName);

            if (targetExp === 'special' && rExp === 'special') {
                return {
                    isBlocked: true,
                    code: 'DATE_ALREADY_BOOKED',
                    blockedByExperience: 'special',
                    blockedBySlot: rSlot,
                    bookingId: r.id,
                    reason: `${cleanDate} already has a ONE FAMILY. ONE ESTATE. ONE SPECIAL EXPERIENCE. reservation at ${rSlot} (1 group per day).`
                };
            }

            if (this._tourWindowsOverlap(targetWin, rWin)) {
                if (targetExp === 'gongfu' && rExp === 'special') {
                    return {
                        isBlocked: true,
                        code: 'TIME_SLOT_CONFLICT',
                        blockedByExperience: 'special',
                        blockedBySlot: rSlot,
                        bookingId: r.id,
                        reason: `Blocked by ONE FAMILY. ONE ESTATE. ONE SPECIAL EXPERIENCE. (${rSlot}).`
                    };
                }
                if (targetExp === 'special' && rExp === 'gongfu') {
                    return {
                        isBlocked: true,
                        code: 'TIME_SLOT_CONFLICT',
                        blockedByExperience: 'gongfu',
                        blockedBySlot: rSlot,
                        bookingId: r.id,
                        reason: `Overlaps Gongfu-Style Black Tea Brewing Experience (${rSlot}).`
                    };
                }
                return {
                    isBlocked: true,
                    code: 'TIME_SLOT_CONFLICT',
                    blockedByExperience: 'gongfu',
                    blockedBySlot: rSlot,
                    bookingId: r.id,
                    reason: `This 1-hour Gongfu session (${rSlot}) is already reserved.`
                };
            }
        }
        return { isBlocked: false };
    }

    getTourSlotAvailabilityForDate(dateStr, experienceType = 'gongfu', excludeBookingId = '') {
        const cleanDate = String(dateStr || '').trim();
        const targetExp = this.resolveTourExperienceType(experienceType);
        const slotList = targetExp === 'special' ? this.getSpecialTourTimeSlots() : this.getGongfuTourTimeSlots();
        const activeRows = this.getActiveTourBookingsForDate(cleanDate);
        const specialBooking = activeRows.find(r => this.resolveTourExperienceType(r.experienceType || r.packageName, r.timeSlot) === 'special') || null;

        const slots = slotList.map(slot => {
            const c = this.checkTourBookingConflict(cleanDate, slot, targetExp, excludeBookingId);
            return {
                slot,
                available: !c.isBlocked,
                isBlocked: Boolean(c.isBlocked),
                code: c.code || null,
                blockedByExperience: c.blockedByExperience || null,
                blockedBySlot: c.blockedBySlot || null,
                blockedById: c.bookingId || null,
                reason: c.reason || null
            };
        });

        return {
            date: cleanDate,
            experienceType: targetExp,
            specialBooked: Boolean(specialBooking),
            specialBookedSlot: specialBooking ? specialBooking.timeSlot : null,
            activeBookings: activeRows,
            slots,
            hasAvailableSlots: slots.some(s => s.available)
        };
    }

    getReservedTourDatesMap() {
        const map = {};
        const addBookingToMap = (entry) => {
            if (!entry || !entry.date || !this._isTourBookingActive(entry)) return;
            const dKey = String(entry.date).trim();
            if (!/^\d{4}-\d{2}-\d{2}$/.test(dKey)) return;
            const exp = this.resolveTourExperienceType(entry.experienceType || entry.packageName, entry.timeSlot);
            const item = {
                date: dKey,
                experienceType: exp,
                packageName: entry.packageName || '',
                timeSlot: this._normalizeTourSlotTime(entry.timeSlot, exp),
                bookingId: entry.bookingId || entry.id || '',
                status: entry.status || 'reserved',
                guestCount: Number(entry.guestCount) || 1
            };
            if (!map[dKey]) {
                map[dKey] = { ...item, bookings: [item] };
            } else {
                const dup = map[dKey].bookings.some(b => String(b.bookingId) === String(item.bookingId) && b.timeSlot === item.timeSlot);
                if (!dup) map[dKey].bookings.push(item);
                if (exp === 'special' && map[dKey].experienceType !== 'special') {
                    map[dKey] = { ...item, bookings: map[dKey].bookings };
                }
            }
        };

        if (this.state && this.state.tourReservedDates && typeof this.state.tourReservedDates === 'object') {
            Object.entries(this.state.tourReservedDates).forEach(([dKey, info]) => {
                if (!info) return;
                const list = Array.isArray(info.bookings) && info.bookings.length > 0 ? info.bookings : [info];
                list.forEach(item => addBookingToMap({
                    date: dKey,
                    experienceType: item.experienceType || item.packageName,
                    packageName: item.packageName,
                    timeSlot: item.timeSlot || item.time_slot,
                    bookingId: item.bookingId || item.id,
                    status: item.status || 'reserved',
                    guestCount: item.guestCount || item.guest_count || 1
                }));
            });
        }
        (this.state.bookings || []).forEach(b => {
            if (!b || b.type !== 'tour' || !this._isTourBookingActive(b)) return;
            addBookingToMap({
                date: b.tourDate || b.tour_date,
                experienceType: b.experienceType || b.packageName,
                packageName: b.packageName,
                timeSlot: b.timeSlot || b.time_slot,
                bookingId: b.id || b.bookingId,
                status: b.status || 'Pending Verification',
                guestCount: b.guests || b.guestCount || b.guest_count || 1
            });
        });
        return map;
    }

    getTourDateLockInfo(dateStr, experienceType = 'special') {
        const cleanDate = String(dateStr || '').trim();
        if (!cleanDate) return { isReserved: false, isSpecialReserved: false, date: cleanDate, reservedSlot: null, bookings: [] };
        const avail = this.getTourSlotAvailabilityForDate(cleanDate, experienceType);
        const allBooked = !avail.hasAvailableSlots;
        return {
            isReserved: experienceType === 'special' ? avail.specialBooked : allBooked,
            isSpecialReserved: avail.specialBooked,
            hasAnyBookings: avail.activeBookings.length > 0,
            date: cleanDate,
            reservedSlot: avail.specialBookedSlot || (avail.activeBookings[0] ? avail.activeBookings[0].timeSlot : null),
            bookings: avail.activeBookings,
            slots: avail.slots
        };
    }

    findFirstAvailableTourDate(minDateStr, experienceType = 'gongfu') {
        const start = minDateStr && /^\d{4}-\d{2}-\d{2}$/.test(minDateStr)
            ? new Date(minDateStr + 'T12:00:00')
            : new Date(Date.now() + 86400000);
        for (let i = 0; i < 90; i++) {
            const d = new Date(start.getTime() + i * 86400000);
            const iso = d.toISOString().split('T')[0];
            const avail = this.getTourSlotAvailabilityForDate(iso, experienceType);
            if (avail.hasAvailableSlots) return iso;
        }
        return start.toISOString().split('T')[0];
    }

    _setTourDateLockLocal(tourDate, timeSlot, bookingId, status = 'reserved', guestCount = 1, experienceType = '', packageName = '') {
        const dKey = String(tourDate || '').trim();
        if (!dKey || !/^\d{4}-\d{2}-\d{2}$/.test(dKey)) return;
        if (!this.state.tourReservedDates || typeof this.state.tourReservedDates !== 'object') {
            this.state.tourReservedDates = {};
        }
        const exp = this.resolveTourExperienceType(experienceType || packageName, timeSlot);
        const normSlot = this._normalizeTourSlotTime(timeSlot, exp);
        const entry = {
            date: dKey,
            experienceType: exp,
            packageName: packageName || '',
            timeSlot: normSlot,
            bookingId: bookingId || '',
            status,
            guestCount: Number(guestCount) || 1
        };
        if (this._isTourBookingActive(entry)) {
            const prev = this.state.tourReservedDates[dKey];
            const prevList = prev && Array.isArray(prev.bookings) ? [...prev.bookings] : (prev ? [prev] : []);
            const filtered = prevList.filter(x => String(x.bookingId) !== String(entry.bookingId));
            filtered.push(entry);
            this.state.tourReservedDates[dKey] = {
                ...entry,
                bookings: filtered
            };
        }
    }

    saveTourBooking(bookingData = {}) {
        if (!this.state.bookings) this.state.bookings = [];
        const id = bookingData.id || ('TB-' + Date.now().toString(36).toUpperCase());
        const tourDate = String(bookingData.tourDate || bookingData.tour_date || '').trim();
        const rawPkg = String(bookingData.packageName || bookingData.package_name || '').replace(/^\s*0?[12]\.\s*/, '').trim();
        const expType = this.resolveTourExperienceType(bookingData.experienceType || bookingData.experience_type || rawPkg, bookingData.timeSlot || bookingData.time_slot);
        const cat = this.getTourExperienceCatalog();
        const pkgName = rawPkg || (expType === 'special' ? cat.special.packageName : cat.gongfu.packageName);
        const timeSlot = this._normalizeTourSlotTime(bookingData.timeSlot || bookingData.time_slot, expType);
        const rec = {
            id,
            bookingId: id,
            type: 'tour',
            experienceType: expType,
            customerName: bookingData.customerName || 'Estate Guest',
            email: bookingData.email || '',
            phone: bookingData.phone || '',
            country: bookingData.country || 'International',
            tourDate,
            timeSlot,
            guests: Number(bookingData.guests) || 1,
            guestCount: Number(bookingData.guests) || 1,
            packageName: pkgName,
            formattedPrice: bookingData.formattedPrice || '',
            price: Number(bookingData.price) || 0,
            totalPrice: Number(bookingData.price) || 0,
            priceLkr: Number(bookingData.priceLkr) || Math.round((Number(bookingData.price) || 0) * 305),
            paymentMethod: bookingData.paymentMethod || 'arrival',
            status: bookingData.status || 'Pending Verification',
            slipImage: bookingData.slipImage || '',
            bookingDate: bookingData.bookingDate || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
            date: bookingData.bookingDate || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
        };
        const existingIdx = this.state.bookings.findIndex(b => String(b.id) === String(id));
        if (existingIdx >= 0) {
            this.state.bookings[existingIdx] = { ...this.state.bookings[existingIdx], ...rec };
        } else {
            this.state.bookings.unshift(rec);
        }
        if (this._isTourBookingActive(rec) && tourDate && /^\d{4}-\d{2}-\d{2}$/.test(tourDate)) {
            this._setTourDateLockLocal(tourDate, timeSlot, id, rec.status, rec.guests, expType, pkgName);
        }
        this.saveRecentOrderId(id);
        this.saveState();
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('tea_tour_availability_changed', { detail: { tourDate, timeSlot, experienceType: expType, bookingId: id } }));
        }
        return rec;
    }

    async cancelTourBooking(bookingId, reason = 'Cancelled by Admin') {
        const cleanId = String(bookingId || '').trim();
        let releasedDate = '';
        if (Array.isArray(this.state.bookings)) {
            const idx = this.state.bookings.findIndex(b => String(b.id) === cleanId || String(b.bookingId) === cleanId);
            if (idx !== -1) {
                releasedDate = String(this.state.bookings[idx].tourDate || this.state.bookings[idx].tour_date || '').trim();
                this.state.bookings[idx].status = 'Cancelled';
                this.state.bookings[idx].validationNote = reason;
            }
        }
        if (releasedDate) {
            if (this.state.tourDateSummaries && this.state.tourDateSummaries[releasedDate]) {
                delete this.state.tourDateSummaries[releasedDate];
            }
            if (this.state.tourReservedDates && this.state.tourReservedDates[releasedDate]) {
                const entry = this.state.tourReservedDates[releasedDate];
                if (Array.isArray(entry.bookings)) {
                    const remaining = entry.bookings.filter(x => String(x.bookingId || x.id) !== cleanId);
                    if (remaining.length > 0) {
                        const first = remaining[0];
                        this.state.tourReservedDates[releasedDate] = { ...first, bookings: remaining };
                    } else {
                        delete this.state.tourReservedDates[releasedDate];
                    }
                } else if (String(entry.bookingId || entry.id) === cleanId) {
                    delete this.state.tourReservedDates[releasedDate];
                }
            }
        }
        this.saveState();
        let remoteRes = { success: true };
        if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.cancelTourBookingRemote === 'function') {
            remoteRes = await TeaFactoryAPI.cancelTourBookingRemote(cleanId, reason);
        }
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('tea_tour_availability_changed', { detail: { releasedDate, bookingId: cleanId } }));
        }
        return remoteRes;
    }

    convertCurrency(usdAmount, targetCurrency = null) {
        const code = targetCurrency || this.getActiveCurrency();
        const curr = CURRENCIES[code] || CURRENCIES.USD;
        const num = typeof usdAmount === 'number' ? usdAmount : parseFloat(usdAmount || 0);
        return num * curr.rate;
    }

    // Getters
    getCurrentSeason() { return this.state.currentSeason || { name: "Royal Emerald Reserve", seriesNumber: 1, pricePerBox: 150.00 }; }
    getBoxes() { return this.state.boxes || []; }
    getProducts() {
        if (!this.state.products || !Array.isArray(this.state.products)) {
            this.state.products = [];
            this.saveState();
        }
        return this.state.products.map(p => {
            if (!p) return p;
            if (p.id === 'prod-rock-one-black-tea') {
                p.name = 'ROCK ONE WILD TEA – PREMIUM BLACK TEA';
                p.subtitle = 'A Distinctive Expression of Sri Lanka’s Uva Region.';
                p.specs = '50g | Orthodox Hand-Rolled Black Tea | Uva Medium, Sri Lanka';
                p.origin = 'Uva Medium, Sri Lanka';
                p.cultivar = 'TRI 2025';
                p.teaType = 'Orthodox Hand-Rolled Black Tea';
                p.production = 'Small-Batch Family Craftsmanship';
                p.packSize = '50g';
                p.closingLine = 'From Our Wild Forest Tea Garden to Your Cup.';
                if (!p.price || isNaN(Number(p.price))) p.price = 23.0;
                p.price_usd = Number(p.price);
                const savedShipCfg = this.getSavedShippingConfig(p.id);
                const rawSU = (p.shipping_fee_usd !== undefined && p.shipping_fee_usd !== null) ? p.shipping_fee_usd : ((p.shippingCharge !== undefined && p.shippingCharge !== null) ? p.shippingCharge : (p.shippingFee !== undefined ? p.shippingFee : (savedShipCfg ? savedShipCfg.shippingUsd : undefined)));
                const rawSL = (p.shipping_lkr !== undefined && p.shipping_lkr !== null) ? p.shipping_lkr : (p.shippingCharge_lkr !== undefined ? p.shippingCharge_lkr : (savedShipCfg ? savedShipCfg.shippingLkr : undefined));
                const finalSU = (rawSU !== undefined && rawSU !== null && !isNaN(Number(rawSU))) ? Math.max(0, Number(rawSU)) : 37.0;
                const finalSL = (rawSL !== undefined && rawSL !== null && !isNaN(Number(rawSL))) ? Math.max(0, Math.round(Number(rawSL))) : 500;
                const rockBgShip = (typeof p.brewing_guide === 'string' ? (() => { try { return JSON.parse(p.brewing_guide); } catch(e) { return {}; } })() : p.brewing_guide) || {};
                const rawEmsExtraRock = p.ems_extra_usd !== undefined ? p.ems_extra_usd : (p.emsShippingExtraUsd !== undefined ? p.emsShippingExtraUsd : (rockBgShip.ems_extra_usd !== undefined ? rockBgShip.ems_extra_usd : (savedShipCfg ? savedShipCfg.emsExtraUsd : undefined)));
                const rawDhlUsdRock = p.dhl_shipping_usd !== undefined ? p.dhl_shipping_usd : (p.dhlShippingCharge !== undefined ? p.dhlShippingCharge : (p.dhlShippingFee !== undefined ? p.dhlShippingFee : (rockBgShip.dhl_shipping_usd !== undefined ? rockBgShip.dhl_shipping_usd : (savedShipCfg ? savedShipCfg.dhlUsd : undefined))));
                const rawDhlExtraRock = p.dhl_extra_usd !== undefined ? p.dhl_extra_usd : (p.dhlShippingExtraUsd !== undefined ? p.dhlShippingExtraUsd : (rockBgShip.dhl_extra_usd !== undefined ? rockBgShip.dhl_extra_usd : (savedShipCfg ? savedShipCfg.dhlExtraUsd : undefined)));
                const rawDhlEnRock = p.dhl_enabled !== undefined ? p.dhl_enabled : (p.dhlEnabled !== undefined ? p.dhlEnabled : (rockBgShip.dhl_enabled !== undefined ? rockBgShip.dhl_enabled : (savedShipCfg ? savedShipCfg.dhlEnabled : undefined)));
                const rawExtraLkrRock = p.shipping_extra_lkr !== undefined ? p.shipping_extra_lkr : (p.shippingExtraLkr !== undefined ? p.shippingExtraLkr : (rockBgShip.shipping_extra_lkr !== undefined ? rockBgShip.shipping_extra_lkr : (savedShipCfg ? savedShipCfg.shippingExtraLkr : undefined)));
                const finalEmsExtraRock = (rawEmsExtraRock !== undefined && rawEmsExtraRock !== null && !isNaN(Number(rawEmsExtraRock))) ? Math.max(0, Number(rawEmsExtraRock)) : 0;
                const finalDhlUsdRock = (rawDhlUsdRock !== undefined && rawDhlUsdRock !== null && !isNaN(Number(rawDhlUsdRock))) ? Math.max(0, Number(rawDhlUsdRock)) : 45.0;
                const finalDhlExtraRock = (rawDhlExtraRock !== undefined && rawDhlExtraRock !== null && !isNaN(Number(rawDhlExtraRock))) ? Math.max(0, Number(rawDhlExtraRock)) : 0;
                const finalDhlEnRock = rawDhlEnRock !== undefined && rawDhlEnRock !== null ? (rawDhlEnRock === true || rawDhlEnRock === 'true' || rawDhlEnRock === 1 || rawDhlEnRock === '1') : true;
                const finalExtraLkrRock = (rawExtraLkrRock !== undefined && rawExtraLkrRock !== null && !isNaN(Number(rawExtraLkrRock))) ? Math.max(0, Math.round(Number(rawExtraLkrRock))) : 0;
                p.shipping_fee_usd = finalSU;
                p.shippingCharge = finalSU;
                p.shippingFee = finalSU;
                p.ems_extra_usd = finalEmsExtraRock;
                p.emsShippingExtraUsd = finalEmsExtraRock;
                p.dhl_shipping_usd = finalDhlUsdRock;
                p.dhlShippingCharge = finalDhlUsdRock;
                p.dhlShippingFee = finalDhlUsdRock;
                p.dhl_extra_usd = finalDhlExtraRock;
                p.dhlShippingExtraUsd = finalDhlExtraRock;
                p.dhl_enabled = finalDhlEnRock;
                p.dhlEnabled = finalDhlEnRock;
                p.shipping_lkr = finalSL;
                p.shippingCharge_lkr = finalSL;
                p.shipping_extra_lkr = finalExtraLkrRock;
                p.shippingExtraLkr = finalExtraLkrRock;
                p.weight = '50g';
                const existingProdImg = String(p.image || p.image_url || '').trim();
                const firstGalleryImg = Array.isArray(p.images) && p.images.length > 0 ? String(p.images[0] || '').trim() : '';
                p.image = (existingProdImg && existingProdImg !== 'images/Product.jpeg')
                    ? existingProdImg
                    : (firstGalleryImg || 'images/products/rock_one_black_tea_7.jpg');
                if (Array.isArray(p.images) && p.images.length > 0) {
                    const cleanImgs = p.images.map(s => String(s || '').trim()).filter(Boolean);
                    p.images = [p.image, ...cleanImgs.filter(s => s !== p.image)];
                    p.gallery = p.images;
                }
                p.desc = 'Discover our handcrafted premium Ceylon black tea, grown in our family-owned tea garden surrounded by natural forest landscapes in Sri Lanka’s Uva Medium Growing Region. Made from TRI 2025 tea cultivar, each small batch is carefully hand-rolled and traditionally crafted by our family. Experience a smooth, naturally sweet cup with delicate floral notes, a gentle honey-like aroma and distinctive citrus character.';
                p.description = p.desc;
                p.about = p.desc;
                p.headline = 'A Distinctive Expression of Sri Lanka’s Uva Region.';
                p.tagline = 'A Distinctive Expression of Sri Lanka’s Uva Region.';
                const rockBg = (typeof p.brewing_guide === 'string' ? (() => { try { return JSON.parse(p.brewing_guide); } catch(e) { return {}; } })() : p.brewing_guide) || {};
                const defTasting = this.getDefaultTastingProfile();
                p.tastingAroma = (p.tastingAroma || rockBg.tastingAroma || defTasting.tastingAroma).trim();
                p.tastingStrength = (p.tastingStrength || rockBg.tastingStrength || defTasting.tastingStrength).trim();
                p.tastingFinish = (p.tastingFinish || rockBg.tastingFinish || defTasting.tastingFinish).trim();
                if (!p.flavorProfile || /Citrus Character/i.test(p.flavorProfile)) {
                    p.flavorProfile = 'Wintergreen Aroma • Balanced Strength • Elegant Snappy Finish';
                }
                const oldRockNotes = Array.isArray(p.tastingNotes) ? p.tastingNotes : [];
                if (oldRockNotes.length === 0 || oldRockNotes.some(n => /Citrus Character/i.test(String(n)))) {
                    p.tastingNotes = ['Wintergreen & Mint', 'Oak & Cedar', 'Edged with Honey', 'Balanced & Elegant'];
                    p.flavor_notes = [...p.tastingNotes];
                }
                p.philosophy = 'Small Batches. Personal Care. Exceptional Ceylon Tea. We believe exceptional tea begins with nature and is perfected through craftsmanship. Our family personally cares for our own tea garden and handcrafts every small batch with dedication and attention to detail. Surrounded by natural forest landscapes in Sri Lanka’s Uva region, our tea reflects our connection to the land and our passion for sharing authentic Ceylon tea with the world. From Our Wild Forest Tea Garden to Your Cup.';
                p.leafGrade = 'Orthodox Hand-Rolled Black Tea (TRI 2025)';
                p.elevation = 'Uva Medium, Sri Lanka (3,000–5,000 ft)';
            }
            const priceNum = Number(p.price !== undefined ? p.price : (p.price_usd !== undefined ? p.price_usd : 0)) || 0;
            p.price = priceNum;
            p.price_usd = priceNum;
            const bgObj = (typeof p.brewing_guide === 'string' ? (() => { try { return JSON.parse(p.brewing_guide); } catch(e) { return {}; } })() : p.brewing_guide) || {};
            const savedCfg = this.getSavedDonationConfig(p.id);
            const rawDonationPct = (p.donationPercent !== undefined && p.donationPercent !== null)
                ? Number(p.donationPercent)
                : ((bgObj.donationPercent !== undefined && bgObj.donationPercent !== null)
                    ? Number(bgObj.donationPercent)
                    : (savedCfg ? Number(savedCfg.donationPercent) : 5));
            p.donationPercent = isNaN(rawDonationPct) ? 5 : Math.max(0, Math.min(100, rawDonationPct));
            p.donationCause = (p.donationCause || bgObj.donationCause || (savedCfg && savedCfg.donationCause) || 'Cancer Hospital, Sri Lanka').trim();
            const savedProdShipCfg = this.getSavedShippingConfig(p.id);
            const rawProdShipUsd = (p.shipping_fee_usd !== undefined && p.shipping_fee_usd !== null)
                ? p.shipping_fee_usd
                : ((p.shippingCharge !== undefined && p.shippingCharge !== null)
                    ? p.shippingCharge
                    : ((p.shippingFee !== undefined && p.shippingFee !== null)
                        ? p.shippingFee
                        : ((bgObj.shipping_fee_usd !== undefined && bgObj.shipping_fee_usd !== null)
                            ? bgObj.shipping_fee_usd
                            : (savedProdShipCfg ? savedProdShipCfg.shippingUsd : undefined))));
            const rawProdShipLkr = (p.shipping_lkr !== undefined && p.shipping_lkr !== null)
                ? p.shipping_lkr
                : ((p.shippingCharge_lkr !== undefined && p.shippingCharge_lkr !== null)
                    ? p.shippingCharge_lkr
                    : ((bgObj.shipping_lkr !== undefined && bgObj.shipping_lkr !== null)
                        ? bgObj.shipping_lkr
                        : (savedProdShipCfg ? savedProdShipCfg.shippingLkr : undefined)));
            const finalProdShipUsd = (rawProdShipUsd !== undefined && rawProdShipUsd !== null && !isNaN(Number(rawProdShipUsd))) ? Math.max(0, Number(rawProdShipUsd)) : 37.0;
            const finalProdShipLkr = (rawProdShipLkr !== undefined && rawProdShipLkr !== null && !isNaN(Number(rawProdShipLkr))) ? Math.max(0, Math.round(Number(rawProdShipLkr))) : 500;
            const rawProdEmsExtra = p.ems_extra_usd !== undefined ? p.ems_extra_usd : (p.emsShippingExtraUsd !== undefined ? p.emsShippingExtraUsd : (bgObj.ems_extra_usd !== undefined ? bgObj.ems_extra_usd : (savedProdShipCfg ? savedProdShipCfg.emsExtraUsd : undefined)));
            const rawProdDhlUsd = p.dhl_shipping_usd !== undefined ? p.dhl_shipping_usd : (p.dhlShippingCharge !== undefined ? p.dhlShippingCharge : (p.dhlShippingFee !== undefined ? p.dhlShippingFee : (bgObj.dhl_shipping_usd !== undefined ? bgObj.dhl_shipping_usd : (savedProdShipCfg ? savedProdShipCfg.dhlUsd : undefined))));
            const rawProdDhlExtra = p.dhl_extra_usd !== undefined ? p.dhl_extra_usd : (p.dhlShippingExtraUsd !== undefined ? p.dhlShippingExtraUsd : (bgObj.dhl_extra_usd !== undefined ? bgObj.dhl_extra_usd : (savedProdShipCfg ? savedProdShipCfg.dhlExtraUsd : undefined)));
            const rawProdDhlEn = p.dhl_enabled !== undefined ? p.dhl_enabled : (p.dhlEnabled !== undefined ? p.dhlEnabled : (bgObj.dhl_enabled !== undefined ? bgObj.dhl_enabled : (savedProdShipCfg ? savedProdShipCfg.dhlEnabled : undefined)));
            const rawProdExtraLkr = p.shipping_extra_lkr !== undefined ? p.shipping_extra_lkr : (p.shippingExtraLkr !== undefined ? p.shippingExtraLkr : (bgObj.shipping_extra_lkr !== undefined ? bgObj.shipping_extra_lkr : (savedProdShipCfg ? savedProdShipCfg.shippingExtraLkr : undefined)));
            const finalProdEmsExtra = (rawProdEmsExtra !== undefined && rawProdEmsExtra !== null && !isNaN(Number(rawProdEmsExtra))) ? Math.max(0, Number(rawProdEmsExtra)) : 0;
            const finalProdDhlUsd = (rawProdDhlUsd !== undefined && rawProdDhlUsd !== null && !isNaN(Number(rawProdDhlUsd))) ? Math.max(0, Number(rawProdDhlUsd)) : 45.0;
            const finalProdDhlExtra = (rawProdDhlExtra !== undefined && rawProdDhlExtra !== null && !isNaN(Number(rawProdDhlExtra))) ? Math.max(0, Number(rawProdDhlExtra)) : 0;
            const finalProdDhlEn = rawProdDhlEn !== undefined && rawProdDhlEn !== null ? (rawProdDhlEn === true || rawProdDhlEn === 'true' || rawProdDhlEn === 1 || rawProdDhlEn === '1') : true;
            const finalProdExtraLkr = (rawProdExtraLkr !== undefined && rawProdExtraLkr !== null && !isNaN(Number(rawProdExtraLkr))) ? Math.max(0, Math.round(Number(rawProdExtraLkr))) : 0;
            p.shipping_fee_usd = finalProdShipUsd;
            p.shippingCharge = finalProdShipUsd;
            p.shippingFee = finalProdShipUsd;
            p.ems_extra_usd = finalProdEmsExtra;
            p.emsShippingExtraUsd = finalProdEmsExtra;
            p.dhl_shipping_usd = finalProdDhlUsd;
            p.dhlShippingCharge = finalProdDhlUsd;
            p.dhlShippingFee = finalProdDhlUsd;
            p.dhl_extra_usd = finalProdDhlExtra;
            p.dhlShippingExtraUsd = finalProdDhlExtra;
            p.dhl_enabled = finalProdDhlEn;
            p.dhlEnabled = finalProdDhlEn;
            p.shipping_lkr = finalProdShipLkr;
            p.shippingCharge_lkr = finalProdShipLkr;
            p.shipping_extra_lkr = finalProdExtraLkr;
            p.shippingExtraLkr = finalProdExtraLkr;
            if (!p.leafGrade && p.leaf_grade) p.leafGrade = p.leaf_grade;
            if (!p.desc && p.description) p.desc = p.description;
            if (!p.image && p.image_url) p.image = p.image_url;
            if (!p.sensoryRadar) {
                const bg = (typeof p.brewing_guide === 'string' ? JSON.parse(p.brewing_guide) : p.brewing_guide) || {};
                p.sensoryRadar = bg.sensoryRadar || { floral: 80, malty: 75, sweetness: 80, astringency: 40, body: 80, aroma: 90 };
            }
            if (!p.flavorProfile || !p.tastingNotes) {
                const bg = (typeof p.brewing_guide === 'string' ? JSON.parse(p.brewing_guide) : p.brewing_guide) || {};
                const notes = p.tastingNotes || p.flavor_notes || bg.tastingNotes || [];
                const notesArr = Array.isArray(notes) ? notes : (typeof notes === 'string' ? notes.split(',').map(s => s.trim()).filter(Boolean) : []);
                if (!p.tastingNotes) p.tastingNotes = notesArr;
                if (!p.flavorProfile) p.flavorProfile = bg.flavorProfile || (notesArr.length > 0 ? notesArr.join(', ') : 'Single-Estate Reserve');
            }
            if (!p.tastingAroma) p.tastingAroma = bgObj.tastingAroma || '';
            if (!p.tastingStrength) p.tastingStrength = bgObj.tastingStrength || '';
            if (!p.tastingFinish) p.tastingFinish = bgObj.tastingFinish || '';
            if (!p.steepSeconds) {
                const bg = (typeof p.brewing_guide === 'string' ? JSON.parse(p.brewing_guide) : p.brewing_guide) || {};
                p.steepSeconds = bg.steepSeconds || (parseInt(p.steepTime, 10) ? parseInt(p.steepTime, 10) * 60 : 180);
            }
            if (!p.headline) p.headline = p.tagline || 'Smooth & Naturally Sweet • Delicate Floral Notes • Gentle Honey-Like Aroma • Distinctive Citrus Finish.';
            if (!p.about) p.about = p.desc || p.description || 'Golden Sprout delivers a delicate, naturally sweet taste with a smooth, silky finish. Made from young tea buds and crafted through traditional artisanal processing, this rare tea offers a gentle yet layered flavor and a beautiful golden liquor—perfect for anyone who enjoys a clean, comforting cup.';
            if (!p.origin) p.origin = 'Passara & Wellawela Sanctuary, Badulla District, Uva Highlands, Sri Lanka (Elevation: ' + (p.elevation || '1,240m – 1,320m') + '). High montane cloud forest enriched by natural granite springs and dry August katabatic winds.';
            if (!p.caffeine) p.caffeine = 'Medium (approx. 38mg – 45mg per 250ml brewed cup). Naturally balanced by exceptionally high concentrations of calming L-theanine, promoting alert tranquility and steady cognitive focus.';
            if (!p.preparation) p.preparation = 'Water: ' + (p.steepTemp || '90°C – 95°C (194°F – 203°F)') + ' soft mountain or filtered water. Leaf-to-Water Ratio: 3.5g per 150ml (Gongfu gaiwan) or 2.5g per 250ml (Western teapot). Infusion Timing: 1st: 35s, 2nd: 50s, 3rd: 80s, 4th & 5th: 120s.';
            if (!p.benefits) p.benefits = 'Abundant in polyphenols, EGCG, and theaflavins. Promotes cellular longevity, supports metabolic balance, enhances cardiovascular wellness, and delivers calm sustained clarity.';
            return p;
        });
    }

    getUsers() {
        return this.state.users || [];
    }

    getProductById(id) {
        const prod = (this.getProducts() || []).find(p => p && (p.id == id || String(p.id) === String(id)));
        if (prod) {
            const priceNum = Number(prod.price !== undefined ? prod.price : (prod.price_usd !== undefined ? prod.price_usd : 0)) || 0;
            prod.price = priceNum;
            prod.price_usd = priceNum;
        }
        return prod || null;
    }
    getBookings() { return this.state.bookings || []; }
    _isLegacyTourSlotSet(slots) {
        if (!Array.isArray(slots) || slots.length === 0) return true;
        const legacyTimes = new Set(['11:00 AM', '01:30 PM', '03:30 PM', '10:00 AM - 11:30 AM', '01:00 PM - 02:30 PM', '10:15 AM - 11:15 AM']);
        const isOldSingle3 = slots.length <= 3 && slots.every(s => s && ['tour-01', 'tour-02', 'tour-03'].includes(String(s.id))) && !slots.some(s => String(s.id || '').startsWith('gongfu-'));
        return isOldSingle3
            || slots.some(s => s && (legacyTimes.has(String(s.timeSlot || s.time_slot || '').trim()) || String(s.id || '') === 'tour-04'))
            || slots.every(s => s && ['tour-01', 'tour-02', 'tour-03', 'tour-04', 1, 2, 3, 4].includes(s.id) && Number(s.price_usd || s.price) === 65);
    }

    getTourSlots() {
        if (!Array.isArray(this.state.tourSlots) || this.state.tourSlots.length === 0 || this._isLegacyTourSlotSet(this.state.tourSlots)) {
            this.resetTourSlots();
        }
        const cat = this.getTourExperienceCatalog();
        const todayLk = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().split('T')[0];

        const activeBookings = (this.getTourBookings() || [])
            .filter(b => this._isTourBookingActive(b))
            .map(b => {
                const exp = this.resolveTourExperienceType(b.experienceType || b.packageName, b.timeSlot || b.time_slot);
                return {
                    ...b,
                    _expType: exp,
                    _normSlot: this._normalizeTourSlotTime(b.timeSlot || b.time_slot, exp),
                    _dateStr: String(b.tourDate || b.tour_date || '').trim()
                };
            });

        return (this.state.tourSlots || []).map((slot, idx) => {
            const exp = this.resolveTourExperienceType(slot.experienceType || slot.experience_type || slot.category || slot.package || slot.name, slot.timeSlot || slot.time_slot || slot.time);
            const expMeta = exp === 'special' ? cat.special : cat.gongfu;
            const normTime = this._normalizeTourSlotTime(slot.timeSlot || slot.time_slot || slot.time || (exp === 'special' ? '9:30 AM' : DEFAULT_GONGFU_TOUR_SLOTS[0]), exp);
            const capRaw = Number(slot.max_capacity);
            const maxCap = (capRaw === 8 || capRaw === 12 || !capRaw) ? expMeta.maxCapacity : capRaw;
            const rawUsd = Number(slot.price_usd ?? slot.price ?? 0);
            const priceUsd = rawUsd > 0 && rawUsd !== 65 ? rawUsd : expMeta.priceUsd;
            const priceLkr = Number(slot.price_lkr) || Math.round(priceUsd * 305) || expMeta.priceLkr;
            const pkgName = String(slot.package || slot.name || expMeta.packageName).replace(/^\s*0?[12]\.\s*/, '').trim() || expMeta.packageName;

            const matchingBookings = activeBookings
                .filter(b => b._normSlot === normTime && b._expType === exp)
                .sort((a, b) => String(a._dateStr || '').localeCompare(String(b._dateStr || '')));
            const upcomingBookings = matchingBookings.filter(b => !b._dateStr || b._dateStr >= todayLk);
            const featuredBooking = upcomingBookings[0] || matchingBookings[matchingBookings.length - 1] || null;
            const hasManualLock = slot.status === 'Booked' && !featuredBooking && Number(slot.booked_seats || 0) > 0;

            return {
                ...slot,
                id: slot.id || `${exp}-${String(idx + 1).padStart(2, '0')}`,
                displayNumber: idx + 1,
                experienceType: exp,
                category: exp === 'special' ? 'special_experience' : 'gongfu_experience',
                durationLabel: expMeta.sessionDuration,
                timeSlot: normTime,
                time_slot: normTime,
                package: pkgName,
                name: pkgName,
                max_capacity: maxCap,
                price: priceUsd,
                price_lkr: priceLkr,
                upcomingBookingsCount: upcomingBookings.length,
                activeBookingsCount: matchingBookings.length,
                booked_seats: featuredBooking ? (Number(featuredBooking.guests || featuredBooking.guestCount) || 1) : (hasManualLock ? Number(slot.booked_seats || 0) : 0),
                booking: featuredBooking ? {
                    bookingId: featuredBooking.id,
                    customerName: featuredBooking.customerName || 'Estate Guest',
                    guests: Number(featuredBooking.guests || featuredBooking.guestCount) || 1,
                    tourDate: featuredBooking._dateStr,
                    status: featuredBooking.status || 'Confirmed',
                    package: featuredBooking.packageName || pkgName
                } : null,
                status: (slot.status === 'Booked' && (featuredBooking || hasManualLock)) || upcomingBookings.length > 0 ? 'Booked' : 'Available'
            };
        });
    }
    getAnnouncements() { return this.state.announcements || []; }
    getGalleryImages() {
        if ((!this.state.gallery || !Array.isArray(this.state.gallery) || this.state.gallery.length === 0) && typeof localStorage !== 'undefined') {
            try {
                const cachedGalleryRaw = localStorage.getItem(this.galleryKey);
                if (cachedGalleryRaw) {
                    const parsedGallery = JSON.parse(cachedGalleryRaw);
                    if (Array.isArray(parsedGallery) && parsedGallery.length > 0) {
                        this.state.gallery = parsedGallery;
                    }
                }
            } catch (_) {}
        }

        if (!this.state.gallery || !Array.isArray(this.state.gallery) || this.state.gallery.length === 0) {
            this.state.gallery = [...DEFAULT_GALLERY_IMAGES];
            this._saveGalleryCacheOnly();
        } else {
            const validPhotos = this.state.gallery.filter(g =>
                g && g.src && !g.src.includes('tea_garden_hand_plucking') && !g.src.includes('landmark_') && !g.src.includes('luxury_')
            );
            if (validPhotos.length !== this.state.gallery.length) {
                this.state.gallery = validPhotos;
                this._saveGalleryCacheOnly();
            }
        }
        return this.state.gallery;
    }

    _saveDedicatedMediaCache(key, data) {
        if (typeof localStorage === 'undefined' || !key) return;
        try {
            const json = JSON.stringify(data || []);
            if (json.length <= 450000) {
                localStorage.setItem(key, json);
            } else {
                localStorage.removeItem(key);
            }
        } catch (_) {
            try { localStorage.removeItem(key); } catch (__) {}
        }
    }

    _saveGalleryCacheOnly() {
        this._saveDedicatedMediaCache(this.galleryKey, this.state.gallery || []);
        this.saveState();
    }

    // ── Hero Slideshow Desk Store Methods ──
    _getHeroImageMap() {
        return {
            'images/1 (1).jpeg': 'images/hero_slide_1.jpg?v=3.70.0',
            'images/1 (2).jpeg': 'images/hero_slide_2.jpg?v=3.70.0',
            'images/1 (3).jpeg': 'images/hero_slide_2.jpg?v=3.70.0',
            'images/1 (4).jpeg': 'images/hero_slide_4.jpg?v=3.70.0',
            'images/1 (5).jpeg': 'images/hero_slide_3.jpg?v=3.70.0',
            'images/1 (7).jpeg': 'images/hero_slide_4.jpg?v=3.70.0',
            'images/1 (8).jpeg': 'images/hero_slide_2.jpg?v=3.70.0',
            'images/1 (9).jpeg': 'images/hero_slide_4.jpg?v=3.70.0',
            'images/1 (10).jpeg': 'images/hero_slide_4.jpg?v=3.70.0',
            'images/1 (12).jpeg': 'images/hero_slide_5.jpg?v=3.70.0',
            'images/1 (13).jpeg': 'images/hero_slide_5.jpg?v=3.70.0',
            'images/1 (14).jpeg': 'images/hero_slide_7.jpg?v=3.70.0',
            'images/1 (15).jpeg': 'images/hero_slide_6.jpg?v=3.70.0',
            'images/1 (16).jpeg': 'images/hero_slide_6.jpg?v=3.70.0',
            'images/1 (17).jpeg': 'images/hero_slide_7.jpg?v=3.70.0',
            'images/1 (18).jpeg': 'images/hero_slide_7.jpg?v=3.70.0',
            'images/1 (19).jpeg': 'images/hero_slide_6.jpg?v=3.70.0',
            'images/1 (20).jpeg': 'images/hero_slide_3.jpg?v=3.70.0',
            'images/1 (21).jpeg': 'images/hero_slide_1.jpg?v=3.70.0',
            'images/1 (22).jpeg': 'images/hero_slide_3.jpg?v=3.70.0',
            'images/1 (23).jpeg': 'images/hero_slide_3.jpg?v=3.70.0',
            'images/1 (24).jpeg': 'images/hero_slide_2.jpg?v=3.70.0',
            'images/1 (25).jpeg': 'images/hero_slide_2.jpg?v=3.70.0',
            'images/1 (26).jpeg': 'images/hero_slide_6.jpg?v=3.70.0',
            'images/1 (27).jpeg': 'images/hero_slide_7.jpg?v=3.70.0',
            'images/1 (28).jpeg': 'images/hero_slide_7.jpg?v=3.70.0',
            'images/1 (29).jpeg': 'images/hero_slide_7.jpg?v=3.70.0',
            'images/Gift box 2.jpeg': 'images/hero_slide_8.jpg?v=3.70.0',
            'images/Gift Box.jpeg': 'images/hero_slide_8.jpg?v=3.70.0'
        };
    }

    _resolveHeroSlideImage(imgStr) {
        if (!imgStr) return 'images/hero_slide_1.jpg?v=3.90.0';
        const trimmed = String(imgStr).trim();
        if (trimmed.startsWith('data:') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
            return trimmed;
        }
        const base = trimmed.split('?')[0];
        // Always serve the latest Cancer Care hero image for Slide 9 unless admin picked a different image
        if (base === 'images/hero_slide_9.jpg') {
            return 'images/hero_slide_9.jpg?v=3.98.6';
        }
        // Preserve user-selected gallery photos (e.g. images/1 (5).jpeg) and all other custom paths untouched!
        return trimmed;
    }

    getHeroSlides() {
        const CURRENT_SLIDES_VERSION = "v3.98.6";
        // Recover from dedicated lightweight heroSlides cache if main state lost slides or hit storage quota
        if ((!this.state.heroSlides || !Array.isArray(this.state.heroSlides) || this.state.heroSlides.length === 0) && typeof localStorage !== 'undefined') {
            try {
                const cachedSlidesRaw = localStorage.getItem(this.heroSlidesKey);
                if (cachedSlidesRaw) {
                    const parsedCached = JSON.parse(cachedSlidesRaw);
                    if (Array.isArray(parsedCached) && parsedCached.length > 0) {
                        this.state.heroSlides = parsedCached;
                    }
                }
            } catch (_) {}
        }

        if (!this.state.heroSlides || !Array.isArray(this.state.heroSlides) || this.state.heroSlides.length === 0) {
            this.state.heroSlides = JSON.parse(JSON.stringify(DEFAULT_HERO_SLIDES));
            this.state.heroSlidesVersion = CURRENT_SLIDES_VERSION;
            this._persistHeroSlides(false);
            return this.state.heroSlides;
        }

        // Non-destructive migration: preserve all admin-edited slides while ensuring Slide 9 exists and uses latest Cancer Care photo
        let updated = false;
        const hasSlide9 = this.state.heroSlides.some(s => s && s.id === 'slide_09');
        if (!hasSlide9) {
            const defaultSlide9 = DEFAULT_HERO_SLIDES.find(s => s.id === 'slide_09');
            if (defaultSlide9) {
                this.state.heroSlides.push(JSON.parse(JSON.stringify(defaultSlide9)));
                updated = true;
            }
        }
        this.state.heroSlides.forEach(s => {
            if (s && s.image) {
                const resolved = this._resolveHeroSlideImage(s.image);
                if (resolved !== s.image) {
                    s.image = resolved;
                    updated = true;
                }
            }
        });
        if (this.state.heroSlidesVersion !== CURRENT_SLIDES_VERSION) {
            this.state.heroSlidesVersion = CURRENT_SLIDES_VERSION;
            updated = true;
        }
        if (updated) {
            this._persistHeroSlides(false);
        }
        return this.state.heroSlides;
    }

    waitForHeroSlidesSync() {
        return this._heroSlidesSyncPromise || Promise.resolve({ success: true });
    }

    async syncHeroSlides(forceRefresh = false) {
        if (typeof TeaFactoryAPI === 'undefined' || typeof TeaFactoryAPI.fetchHeroSlides !== 'function') {
            return null;
        }
        const seqAtStart = this._heroSlidesMutationSeq;
        try {
            const heroData = await TeaFactoryAPI.fetchHeroSlides();
            if (!this._heroSlidesDirty && this._heroSlidesPending === 0 && (forceRefresh || seqAtStart === this._heroSlidesMutationSeq) && Array.isArray(heroData)) {
                if (heroData.length > 0) {
                    const prevJson = JSON.stringify(this.state.heroSlides || []);
                    const nextJson = JSON.stringify(heroData);
                    this.state.heroSlides = heroData;
                    this._saveDedicatedMediaCache(this.heroSlidesKey, heroData);
                    this.saveState();
                    if (prevJson !== nextJson && typeof window !== 'undefined' && typeof window.initHeroSlider === 'function') {
                        window.initHeroSlider();
                    }
                    return heroData;
                } else {
                    const currentSlides = this.getHeroSlides();
                    if (Array.isArray(currentSlides) && currentSlides.length > 0) {
                        TeaFactoryAPI.saveHeroSlides(currentSlides).catch(() => {});
                    }
                }
            }
        } catch (he) {}
        return null;
    }

    _persistHeroSlides(syncRemote = true, remoteOp = null) {
        this._saveDedicatedMediaCache(this.heroSlidesKey, this.state.heroSlides || []);
        this.saveState();

        if (syncRemote && typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.saveHeroSlides === 'function') {
            this._heroSlidesMutationSeq += 1;
            const mySeq = this._heroSlidesMutationSeq;
            this._heroSlidesPending += 1;
            this._heroSlidesDirty = true;

            const runRemote = () => {
                if (typeof remoteOp === 'function') {
                    return remoteOp();
                }
                return TeaFactoryAPI.saveHeroSlides(this.state.heroSlides || []);
            };

            const syncPromise = Promise.resolve()
                .then(runRemote)
                .then((res) => {
                    this._heroSlidesPending = Math.max(0, this._heroSlidesPending - 1);
                    this._heroSlidesDirty = this._heroSlidesPending > 0;
                    if (res && res.success) {
                        if (Array.isArray(res.data) && mySeq === this._heroSlidesMutationSeq) {
                            this.state.heroSlides = res.data;
                            this._saveDedicatedMediaCache(this.heroSlidesKey, this.state.heroSlides);
                            this.saveState();
                        }
                        return res;
                    }
                    return { success: false, error: (res && res.error) || 'Could not save hero slides to server.' };
                })
                .catch((err) => {
                    this._heroSlidesPending = Math.max(0, this._heroSlidesPending - 1);
                    this._heroSlidesDirty = this._heroSlidesPending > 0;
                    console.warn('⚠️ [Store] Hero slides cloud sync error:', err?.message || err);
                    return { success: false, error: err?.message || 'Network error while saving hero slides.' };
                });

            this._heroSlidesSyncPromise = syncPromise;
            return syncPromise;
        }
        return Promise.resolve({ success: true });
    }

    addHeroSlide(slideData) {
        if (!this.state.heroSlides) this.state.heroSlides = [...DEFAULT_HERO_SLIDES];
        const mappedImg = this._resolveHeroSlideImage(slideData.image);

        const newSlide = {
            id: `slide_${Date.now()}`,
            sort_order: this.state.heroSlides.length,
            image: mappedImg,
            subtitle: slideData.subtitle || "Rock One Wild Tea (Pvt) Limited",
            title: slideData.title || "From Our Wild Forest Garden <span>to Your Cup.</span>",
            description: slideData.description || "Hand made with Care, Crafted from Ceylon — small-batch processing in our family factory.",
            enabled: slideData.enabled !== false,
            ctaPrimaryText: slideData.ctaPrimaryText || "Explore Tea Shop &rarr;",
            ctaPrimaryTarget: slideData.ctaPrimaryTarget || "catalog",
            ctaSecondaryText: slideData.ctaSecondaryText || "Book Estate Tour",
            ctaSecondaryTarget: slideData.ctaSecondaryTarget || "tours"
        };
        this.state.heroSlides.push(newSlide);
        this._persistHeroSlides(true, () => {
            if (typeof TeaFactoryAPI.createHeroSlide === 'function') {
                return TeaFactoryAPI.createHeroSlide(newSlide);
            }
            return TeaFactoryAPI.saveHeroSlides(this.state.heroSlides || []);
        });
        return newSlide;
    }

    updateHeroSlide(id, patch) {
        if (!this.state.heroSlides) return null;
        const idx = this.state.heroSlides.findIndex(s => s.id === id);
        if (idx !== -1) {
            const mappedPatch = { ...patch };
            if (mappedPatch.image) {
                mappedPatch.image = this._resolveHeroSlideImage(mappedPatch.image);
            }
            this.state.heroSlides[idx] = { ...this.state.heroSlides[idx], sort_order: idx, ...mappedPatch };
            const targetSlide = this.state.heroSlides[idx];
            this._persistHeroSlides(true, () => {
                if (typeof TeaFactoryAPI.updateHeroSlideRemote === 'function') {
                    return TeaFactoryAPI.updateHeroSlideRemote(id, targetSlide);
                }
                return TeaFactoryAPI.saveHeroSlides(this.state.heroSlides || []);
            });
            return targetSlide;
        }
        return null;
    }

    deleteHeroSlide(id) {
        if (!this.state.heroSlides) return false;
        const initialLen = this.state.heroSlides.length;
        this.state.heroSlides = this.state.heroSlides.filter(s => s.id !== id);
        if (this.state.heroSlides.length !== initialLen) {
            this._persistHeroSlides(true, () => {
                if (typeof TeaFactoryAPI.deleteHeroSlideRemote === 'function') {
                    return TeaFactoryAPI.deleteHeroSlideRemote(id);
                }
                return TeaFactoryAPI.saveHeroSlides(this.state.heroSlides || []);
            });
            return true;
        }
        return false;
    }

    toggleHeroSlide(id) {
        if (!this.state.heroSlides) return null;
        const idx = this.state.heroSlides.findIndex(s => s.id === id);
        if (idx !== -1) {
            const slide = this.state.heroSlides[idx];
            slide.enabled = !slide.enabled;
            slide.sort_order = idx;
            this._persistHeroSlides(true, () => {
                if (typeof TeaFactoryAPI.updateHeroSlideRemote === 'function') {
                    return TeaFactoryAPI.updateHeroSlideRemote(id, slide);
                }
                return TeaFactoryAPI.saveHeroSlides(this.state.heroSlides || []);
            });
            return slide;
        }
        return null;
    }

    moveHeroSlide(id, direction) {
        if (!this.state.heroSlides || this.state.heroSlides.length <= 1) return false;
        const idx = this.state.heroSlides.findIndex(s => s.id === id);
        if (idx === -1) return false;

        const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= this.state.heroSlides.length) return false;

        const [item] = this.state.heroSlides.splice(idx, 1);
        this.state.heroSlides.splice(targetIdx, 0, item);
        this._persistHeroSlides(true);
        return true;
    }

    resetHeroSlides() {
        this.state.heroSlides = JSON.parse(JSON.stringify(DEFAULT_HERO_SLIDES));
        this.state.heroSlidesVersion = "v3.98.6";
        this._persistHeroSlides(true);
        return this.state.heroSlides;
    }

    // ── Tea Experience Photography (Estate Moments & High-Mountain Terroir) ──
    getTourPhotoCategories() {
        return [
            { id: 'tourist', label: 'Tourist Experience', defaultTag: 'Tourist Experience' },
            { id: 'mountain', label: 'Mountain Terroir', defaultTag: 'Mountain Landscape' },
            { id: 'harvest', label: 'Harvest & Plucking', defaultTag: 'Imperial Pluck' },
            { id: 'craft', label: 'Artisan Craft', defaultTag: 'Traditional Processing' },
            { id: 'cupping', label: 'Gongfu Cupping', defaultTag: 'Sensory Cupping' }
        ];
    }

    getTourGallery(includeDisabled = false) {
        if ((!this.state.tourGallery || !Array.isArray(this.state.tourGallery) || this.state.tourGallery.length === 0) && typeof localStorage !== 'undefined') {
            try {
                const cachedRaw = localStorage.getItem(this.tourGalleryKey);
                if (cachedRaw) {
                    const parsed = JSON.parse(cachedRaw);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        this.state.tourGallery = parsed;
                    }
                }
            } catch (_) {}
        }

        if (!this.state.tourGallery || !Array.isArray(this.state.tourGallery) || this.state.tourGallery.length === 0) {
            this.state.tourGallery = JSON.parse(JSON.stringify(DEFAULT_TOUR_GALLERY_ITEMS));
            this._persistTourGallery(false);
        }

        const list = this.state.tourGallery;
        return includeDisabled ? list : list.filter(p => p && p.enabled !== false);
    }

    waitForTourGallerySync() {
        return this._tourGallerySyncPromise || Promise.resolve({ success: true });
    }

    async syncTourGallery(forceRefresh = false) {
        if (typeof TeaFactoryAPI === 'undefined' || typeof TeaFactoryAPI.fetchTourGallery !== 'function') {
            return null;
        }
        const seqAtStart = this._tourGalleryMutationSeq;
        try {
            const remotePhotos = await TeaFactoryAPI.fetchTourGallery();
            if (!this._tourGalleryDirty && this._tourGalleryPending === 0 && (forceRefresh || seqAtStart === this._tourGalleryMutationSeq) && Array.isArray(remotePhotos)) {
                if (remotePhotos.length > 0) {
                    const prevJson = JSON.stringify(this.state.tourGallery || []);
                    const nextJson = JSON.stringify(remotePhotos);
                    this.state.tourGallery = remotePhotos;
                    this._saveDedicatedMediaCache(this.tourGalleryKey, remotePhotos);
                    this.saveState();
                    if (prevJson !== nextJson && typeof window !== 'undefined') {
                        window.dispatchEvent(new CustomEvent('tea_tour_gallery_synced', { detail: remotePhotos }));
                    }
                    return remotePhotos;
                }
            }
        } catch (_) {}
        return null;
    }

    _persistTourGallery(syncRemote = true, remoteOp = null) {
        this._saveDedicatedMediaCache(this.tourGalleryKey, this.state.tourGallery || []);
        this.saveState();

        if (syncRemote && typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.saveTourGallery === 'function') {
            this._tourGalleryMutationSeq += 1;
            const mySeq = this._tourGalleryMutationSeq;
            this._tourGalleryPending += 1;
            this._tourGalleryDirty = true;

            const runRemote = () => {
                if (typeof remoteOp === 'function') return remoteOp();
                return TeaFactoryAPI.saveTourGallery(this.state.tourGallery || []);
            };

            const syncPromise = Promise.resolve()
                .then(runRemote)
                .then((res) => {
                    this._tourGalleryPending = Math.max(0, this._tourGalleryPending - 1);
                    this._tourGalleryDirty = this._tourGalleryPending > 0;
                    if (res && res.success) {
                        if (Array.isArray(res.data) && mySeq === this._tourGalleryMutationSeq) {
                            this.state.tourGallery = res.data;
                            this._saveDedicatedMediaCache(this.tourGalleryKey, this.state.tourGallery);
                            this.saveState();
                        }
                        if (typeof window !== 'undefined') {
                            window.dispatchEvent(new CustomEvent('tea_tour_gallery_synced', { detail: this.state.tourGallery }));
                        }
                        return res;
                    }
                    return { success: false, error: (res && res.error) || 'Could not save Tea Experience photo to server.' };
                })
                .catch((err) => {
                    this._tourGalleryPending = Math.max(0, this._tourGalleryPending - 1);
                    this._tourGalleryDirty = this._tourGalleryPending > 0;
                    console.warn('⚠️ [Store] Tour gallery cloud sync error:', err?.message || err);
                    return { success: false, error: err?.message || 'Network error while saving Tea Experience photos.' };
                });

            this._tourGallerySyncPromise = syncPromise;
            return syncPromise;
        }
        return Promise.resolve({ success: true });
    }

    addTourPhoto(photoData) {
        const list = this.getTourGallery(true);
        const newPhoto = {
            id: `tp_${Date.now()}`,
            sort_order: list.length + 1,
            src: String(photoData.src || '').trim(),
            category: String(photoData.category || 'mountain').trim().toLowerCase(),
            tag: String(photoData.tag || 'Estate Moment').trim(),
            title: String(photoData.title || 'Estate Moment').trim(),
            desc: String(photoData.desc || '').trim(),
            enabled: photoData.enabled !== false
        };
        this.state.tourGallery = [...list, newPhoto];
        this._persistTourGallery(true, () => {
            if (typeof TeaFactoryAPI.createTourPhoto === 'function') {
                return TeaFactoryAPI.createTourPhoto(newPhoto);
            }
            return TeaFactoryAPI.saveTourGallery(this.state.tourGallery || []);
        });
        return newPhoto;
    }

    updateTourPhoto(id, patch) {
        const list = this.getTourGallery(true);
        const idx = list.findIndex(p => String(p.id) === String(id));
        if (idx === -1) return null;
        this.state.tourGallery[idx] = {
            ...list[idx],
            ...patch,
            sort_order: idx + 1
        };
        const targetPhoto = this.state.tourGallery[idx];
        this._persistTourGallery(true, () => {
            if (typeof TeaFactoryAPI.updateTourPhotoRemote === 'function') {
                return TeaFactoryAPI.updateTourPhotoRemote(id, targetPhoto);
            }
            return TeaFactoryAPI.saveTourGallery(this.state.tourGallery || []);
        });
        return targetPhoto;
    }

    toggleTourPhoto(id) {
        const list = this.getTourGallery(true);
        const idx = list.findIndex(p => String(p.id) === String(id));
        if (idx === -1) return null;
        const item = this.state.tourGallery[idx];
        item.enabled = item.enabled === false ? true : false;
        item.sort_order = idx + 1;
        this._persistTourGallery(true, () => {
            if (typeof TeaFactoryAPI.updateTourPhotoRemote === 'function') {
                return TeaFactoryAPI.updateTourPhotoRemote(id, item);
            }
            return TeaFactoryAPI.saveTourGallery(this.state.tourGallery || []);
        });
        return item;
    }

    deleteTourPhoto(id) {
        const list = this.getTourGallery(true);
        const before = list.length;
        this.state.tourGallery = list.filter(p => String(p.id) !== String(id));
        if (this.state.tourGallery.length !== before) {
            this._persistTourGallery(true, () => {
                if (typeof TeaFactoryAPI.deleteTourPhotoRemote === 'function') {
                    return TeaFactoryAPI.deleteTourPhotoRemote(id);
                }
                return TeaFactoryAPI.saveTourGallery(this.state.tourGallery || []);
            });
            return true;
        }
        return false;
    }

    moveTourPhoto(id, direction) {
        const list = this.getTourGallery(true);
        if (list.length <= 1) return false;
        const idx = list.findIndex(p => String(p.id) === String(id));
        if (idx === -1) return false;
        const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= list.length) return false;
        const [item] = this.state.tourGallery.splice(idx, 1);
        this.state.tourGallery.splice(targetIdx, 0, item);
        this.state.tourGallery.forEach((p, i) => { p.sort_order = i + 1; });
        this._persistTourGallery(true);
        return true;
    }

    resetTourGallery() {
        this.state.tourGallery = JSON.parse(JSON.stringify(DEFAULT_TOUR_GALLERY_ITEMS));
        this._persistTourGallery(true);
        return this.state.tourGallery;
    }
    getEmailLogs() { return this.state.emailLogs || []; }
    getOrders() { return this.state.orders || []; }
    _formatSyncedOrderAmount(usdAmount, currencyCode = 'USD', currencyRate = 1.0, totalInCurrency = 0) {
        const code = String(currencyCode || 'USD').toUpperCase();
        const currAmt = Number(totalInCurrency || 0);
        const usdAmt = Number(usdAmount || 0);
        const rate = Number(currencyRate || 1.0) || 1.0;

        if (code === 'LKR') {
            const lkrVal = currAmt > 0 ? Math.round(currAmt) : Math.round(usdAmt * 305);
            return `Rs ${lkrVal.toLocaleString()} LKR`;
        }

        const matchedCurr = (typeof window !== 'undefined' && typeof window.COUNTRY_CURRENCY_MAP === 'object')
            ? (Object.values(window.COUNTRY_CURRENCY_MAP).find(c => c && c.code === code) || CURRENCIES[code])
            : CURRENCIES[code];

        if (matchedCurr) {
            if (currAmt > 0 && code !== 'USD') {
                const dec = matchedCurr.decimals !== undefined ? matchedCurr.decimals : 2;
                const formattedNum = currAmt.toLocaleString('en-US', {
                    minimumFractionDigits: dec,
                    maximumFractionDigits: dec
                });
                return `${matchedCurr.symbol}${formattedNum} ${code}`;
            }
            const effectiveUsd = usdAmt > 0 ? usdAmt : (currAmt > 0 && rate > 0 ? currAmt / rate : 0);
            if (typeof window !== 'undefined' && typeof window.formatAmountInCurrency === 'function') {
                return window.formatAmountInCurrency(effectiveUsd, matchedCurr);
            }
            return `${this.formatCurrency(effectiveUsd, code)} ${code}`;
        }

        const fallbackUsd = usdAmt > 0 ? usdAmt : (currAmt > 0 && rate > 0 ? currAmt / rate : 0);
        return `$${fallbackUsd.toFixed(2)} USD`;
    }

    _normalizeOrderRecord(ord) {
        if (!ord) return ord;
        const currCode = String(ord.currencyCode || ord.currency_code || ord.currency || 'USD').toUpperCase();
        const currRate = Number(ord.currencyRate || ord.currency_rate || (currCode === 'LKR' ? 305 : 1.0)) || 1.0;
        const totalInCurr = Number(ord.totalInCurrency ?? ord.total_in_currency ?? ord.convertedTotal ?? 0) || 0;
        const rawUsd = Number(ord.price ?? ord.total_usd ?? ord.total ?? 0) || 0;
        const totalUsd = rawUsd > 0 ? rawUsd : (totalInCurr > 0 && currRate > 0 ? totalInCurr / currRate : 0);

        const rawItems = Array.isArray(ord.items) ? ord.items : (Array.isArray(ord.order_items) ? ord.order_items : []);
        const normItems = rawItems.map(it => {
            const qty = Number(it.quantity) || 1;
            const unitUsd = Number(it.unitPrice ?? it.unit_price_usd ?? it.price ?? 0) || 0;
            const lineUsd = Number(it.totalPrice ?? it.total_price_usd ?? (unitUsd * qty)) || 0;
            const prodName = it.productName || it.product_name || it.name || 'Artisanal Tea Item';
            return {
                ...it,
                name: it.name || prodName,
                productName: prodName,
                quantity: qty,
                unitPrice: unitUsd,
                price: it.price !== undefined ? Number(it.price) : unitUsd,
                totalPrice: lineUsd,
                formattedTotalPrice: it.formattedTotalPrice || this._formatSyncedOrderAmount(lineUsd, currCode, currRate, currCode === 'USD' ? lineUsd : lineUsd * currRate)
            };
        });

        const totalQty = normItems.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
        const derivedBoxName = ord.boxName || ord.productName || ord.packageName
            || (normItems.length === 1 ? normItems[0].productName : (normItems.length > 1 ? `Multi-Item Reserve Batch (${normItems.length} items)` : 'Rock One Wild Tea Reserve'));
        const derivedSeasonName = ord.seasonName
            || (totalQty > 0 ? `${totalQty} ${totalQty === 1 ? 'Item' : 'Items'} • Single-Estate Reserve` : 'Single-Estate Reserve');
        const derivedFormattedPrice = ord.formattedPrice || this._formatSyncedOrderAmount(totalUsd, currCode, currRate, totalInCurr);

        return {
            ...ord,
            price: totalUsd,
            total: totalUsd,
            total_usd: totalUsd,
            currency: ord.currency || currCode,
            currencyCode: currCode,
            currencyRate: currRate,
            convertedTotal: ord.convertedTotal ?? totalInCurr,
            totalInCurrency: totalInCurr || (currCode === 'USD' ? totalUsd : Math.round(totalUsd * currRate * 100) / 100),
            formattedPrice: derivedFormattedPrice,
            boxName: derivedBoxName,
            seasonName: derivedSeasonName,
            ownerNote: ord.ownerNote || ord.validationNote || ord.bespokeNotes || '',
            fulfillmentStatus: String(ord.fulfillmentStatus || ord.fulfillment_status || 'processing').toLowerCase(),
            dispatchCourier: ord.dispatchCourier || ord.dispatch_courier || '',
            trackingNumber: ord.trackingNumber || ord.tracking_number || '',
            dispatchedAt: ord.dispatchedAt || ord.dispatched_at || '',
            deliveredAt: ord.deliveredAt || ord.delivered_at || '',
            dispatchNote: ord.dispatchNote || ord.dispatch_note || '',
            packedBy: ord.packedBy || ord.packed_by || '',
            items: normItems
        };
    }

    getOrderById(orderId) {
        if (!orderId) return null;
        const cleanId = String(orderId).trim().toUpperCase();

        // 1. Check in state.orders
        const foundOrder = (this.state.orders || []).find(o => 
            String(o.id).toUpperCase() === cleanId || 
            (o.bookingId && String(o.bookingId).toUpperCase() === cleanId)
        );
        if (foundOrder) return this._normalizeOrderRecord(foundOrder);

        // 2. Check in state.bookings (Tour Bookings, Product Orders & Experience Bookings)
        const foundBooking = (this.state.bookings || []).find(b => 
            String(b.id).toUpperCase() === cleanId
        );
        if (foundBooking) {
            const isTour = foundBooking.type === 'tour' || cleanId.startsWith('TB-') || cleanId.startsWith('TR-');
            let status = foundBooking.status || 'Awaiting Payment';
            if (status === 'confirmed' || status === 'Paid & Confirmed') {
                status = 'Paid & Confirmed';
            } else if (foundBooking.slipImage && status !== 'Slip Rejected') {
                status = 'Slip Submitted';
            }

            const rawPrice = (foundBooking.price !== undefined && foundBooking.price !== null) 
                ? foundBooking.price 
                : ((foundBooking.totalPrice !== undefined && foundBooking.totalPrice !== null) 
                    ? foundBooking.totalPrice 
                    : (foundBooking.depositPaid !== undefined ? foundBooking.depositPaid : (foundBooking.deposit || 0)));

            return {
                id: foundBooking.id,
                bookingId: foundBooking.id,
                type: isTour ? 'tour' : (foundBooking.type || 'product'),
                isTour: isTour,
                boxName: isTour ? (foundBooking.packageName || 'Highland Estate Factory Tour') : (foundBooking.productName || foundBooking.boxName || 'Single-Estate Reserve'),
                seasonName: isTour ? `${foundBooking.tourDate || 'Scheduled Date'} @ ${foundBooking.timeSlot || ''} (${foundBooking.guests || 1} Guest${(foundBooking.guests || 1) > 1 ? 's' : ''})` : (foundBooking.weight ? `${foundBooking.weight} Artisanal Tin` : (foundBooking.seasonName || 'Artisanal Reserve')),
                customerName: foundBooking.customerName || foundBooking.name || 'Estate Guest',
                email: foundBooking.email || '',
                phone: foundBooking.phone || '',
                price: parseFloat(rawPrice) || 0,
                formattedPrice: foundBooking.formattedPrice || (isTour ? `$${Number(rawPrice).toFixed(2)} USD (Deposit)` : `$${Number(rawPrice).toFixed(2)} USD`),
                status: status,
                slipImage: foundBooking.slipImage || '',
                tourDate: foundBooking.tourDate || '',
                timeSlot: foundBooking.timeSlot || '',
                guests: parseInt(foundBooking.guests) || 1,
                packageName: foundBooking.packageName || 'Highland Estate Factory Tour',
                dietaryNotes: foundBooking.dietaryNotes || '',
                transportRequired: foundBooking.transportRequired || '',
                createdAt: foundBooking.bookingDate || new Date().toLocaleDateString('en-US'),
                validatedAt: foundBooking.validatedAt || null,
                validationNote: foundBooking.validationNote || '',
                bankName: 'Bank of Ceylon (Kandy / Badulla Branch)',
                accountName: 'Rock One Wild Tea (Pvt) Ltd',
                accountNo: '0083-1001-5271-8843',
                referenceNote: foundBooking.id
            };
        }

        return null;
    }

    // ─── Recent Order Memory (device-local, separate key) ─────────────────────
    static get RECENT_ORDERS_KEY() { return 'tf_recent_order_ids'; }

    // Save an order ID viewed/placed on this device (max 5, newest first)
    saveRecentOrderId(orderId) {
        if (!orderId) return;
        try {
            const raw = localStorage.getItem(TeaFactoryStore.RECENT_ORDERS_KEY);
            let ids = raw ? JSON.parse(raw) : [];
            // Remove duplicate then prepend
            ids = ids.filter(id => id !== orderId);
            ids.unshift(orderId);
            // Keep at most 5
            ids = ids.slice(0, 5);
            localStorage.setItem(TeaFactoryStore.RECENT_ORDERS_KEY, JSON.stringify(ids));
        } catch(e) { /* silently ignore */ }
    }

    // Returns array of recent order IDs (newest first), cross-referenced against orders that actually exist
    getRecentOrderIds() {
        try {
            const raw = localStorage.getItem(TeaFactoryStore.RECENT_ORDERS_KEY);
            if (!raw) return [];
            const ids = JSON.parse(raw);
            // Only return IDs whose orders still exist
            return ids.filter(id => this.getOrderById(id));
        } catch(e) { return []; }
    }

    // Clear all remembered recent orders from this device
    clearRecentOrders() {
        try { localStorage.removeItem(TeaFactoryStore.RECENT_ORDERS_KEY); } catch(e) {}
    }

    // ─── Order Management ──────────────────────────────────────────────────────
    // Creates a payment order from an existing enquiry booking
    createOrder(bookingId, orderData) {
        if (!this.state.orders) this.state.orders = [];
        const booking = this.state.bookings.find(b => b.id === bookingId);
        if (!booking) return { success: false, message: 'Booking not found' };

        const orderId = 'ORD-' + Date.now().toString().slice(-8);
        const newOrder = {
            id: orderId,
            bookingId: bookingId,
            boxId: booking.boxId,
            boxName: booking.boxName,
            seasonName: booking.seasonName,
            customerName: booking.customerName,
            email: booking.email,
            phone: booking.phone,
            price: parseFloat(orderData.price) || booking.price,
            paymentMethod: orderData.paymentMethod || 'both',  // 'online' | 'bank' | 'both'
            paymentLink: orderData.paymentLink || '',
            bankName: orderData.bankName || '',
            accountName: orderData.accountName || '',
            accountNo: orderData.accountNo || '',
            referenceNote: orderData.referenceNote || '',
            ownerNote: orderData.ownerNote || '',
            status: 'Awaiting Payment',    // Awaiting Payment → Slip Submitted → Paid & Confirmed → Cancelled
            slipImage: '',
            createdAt: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })
        };
        this.state.orders.unshift(newOrder);

        // Update the original booking status to reflect order created
        const bIdx = this.state.bookings.findIndex(b => b.id === bookingId);
        if (bIdx !== -1) this.state.bookings[bIdx].status = 'Order Created';

        this.saveRecentOrderId(orderId);
        this.saveState();
        return { success: true, order: newOrder };
    }

    // Updates order status; optionally attaches deposit slip image
    updateOrderStatus(orderId, status, slipImage) {
        let updated = false;

        if (this.state.orders) {
            const idx = this.state.orders.findIndex(o => o.id === orderId);
            if (idx !== -1) {
                this.state.orders[idx].status = status;
                if (slipImage) this.state.orders[idx].slipImage = slipImage;
                updated = true;

                // Sync the linked booking status too
                const linkedBookingId = this.state.orders[idx].bookingId;
                const bIdx = this.state.bookings.findIndex(b => b.id === linkedBookingId);
                if (bIdx !== -1) {
                    if (status === 'Paid & Confirmed') {
                        this.state.bookings[bIdx].status = 'Paid & Confirmed';
                        const boxIdx = this.state.boxes.findIndex(b => b.id === this.state.orders[idx].boxId);
                        if (boxIdx !== -1) this.state.boxes[boxIdx].status = 'Booked';
                    } else if (status === 'Cancelled') {
                        this.state.bookings[bIdx].status = 'Cancelled';
                    } else if (status === 'Slip Submitted') {
                        this.state.bookings[bIdx].status = 'Slip Submitted';
                        if (slipImage) this.state.bookings[bIdx].slipImage = slipImage;
                    }
                }
            }
        }

        // Also check if orderId is a direct booking in state.bookings (e.g. tour booking)
        if (this.state.bookings) {
            const bIdx = this.state.bookings.findIndex(b => b.id === orderId);
            if (bIdx !== -1) {
                this.state.bookings[bIdx].status = status;
                if (slipImage) this.state.bookings[bIdx].slipImage = slipImage;
                updated = true;
            }
        }

        if (updated) {
            this.saveRecentOrderId(orderId);
            this.saveState();
            return true;
        }
        return false;
    }

    // Updates factory package dispatch / fulfillment tracking for any order or product/box booking
    updateOrderDispatch(id, dispatchData = {}) {
        const stage = String(dispatchData.fulfillmentStatus || dispatchData.fulfillment_status || 'dispatched').toLowerCase();
        const courier = dispatchData.courierName ?? dispatchData.dispatchCourier ?? dispatchData.dispatch_courier ?? '';
        const tracking = dispatchData.trackingNumber ?? dispatchData.tracking_number ?? '';
        const note = dispatchData.dispatchNote ?? dispatchData.dispatch_note ?? '';
        const packedBy = dispatchData.packedBy ?? dispatchData.packed_by ?? '';
        const nowReadable = new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        let matched = false;
        const applyFields = (rec) => {
            rec.fulfillmentStatus = stage;
            rec.fulfillment_status = stage;
            if (courier !== undefined) {
                rec.dispatchCourier = courier;
                rec.dispatch_courier = courier;
            }
            if (tracking !== undefined) {
                rec.trackingNumber = tracking;
                rec.tracking_number = tracking;
            }
            if (note !== undefined) {
                rec.dispatchNote = note;
                rec.dispatch_note = note;
            }
            if (packedBy !== undefined) {
                rec.packedBy = packedBy;
                rec.packed_by = packedBy;
            }
            if (stage === 'dispatched') {
                rec.dispatchedAt = dispatchData.dispatchedAt || dispatchData.dispatched_at || rec.dispatchedAt || nowReadable;
                rec.dispatched_at = rec.dispatchedAt;
            } else if (stage === 'delivered') {
                rec.dispatchedAt = dispatchData.dispatchedAt || dispatchData.dispatched_at || rec.dispatchedAt || nowReadable;
                rec.dispatched_at = rec.dispatchedAt;
                rec.deliveredAt = dispatchData.deliveredAt || dispatchData.delivered_at || rec.deliveredAt || nowReadable;
                rec.delivered_at = rec.deliveredAt;
            }
        };

        if (Array.isArray(this.state.orders)) {
            const ord = this.state.orders.find(o => o.id === id || o.orderId === id || o.bookingId === id);
            if (ord) {
                applyFields(ord);
                matched = true;
            }
        }
        if (Array.isArray(this.state.bookings)) {
            const bk = this.state.bookings.find(b => b.id === id);
            if (bk) {
                applyFields(bk);
                matched = true;
            }
        }

        if (matched) {
            this.saveState();
            return { success: true };
        }
        return { success: false, message: 'Order record not found in local store.' };
    }

    // Universal Bank Slip Validation for all transactions (Orders & Bookings)
    validateDepositSlip(id, isValid, reason = '') {
        const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        let matched = false;

        // 1. Check if ID matches an order in state.orders
        if (this.state.orders) {
            const orderIdx = this.state.orders.findIndex(o => o.id === id || o.bookingId === id);
            if (orderIdx !== -1) {
                matched = true;
                const newStatus = isValid ? 'Paid & Confirmed' : 'Slip Rejected';
                this.state.orders[orderIdx].status = newStatus;
                this.state.orders[orderIdx].validatedAt = dateStr;
                if (reason) this.state.orders[orderIdx].validationNote = reason;

                // Sync linked booking
                const bId = this.state.orders[orderIdx].bookingId;
                if (bId) this.updateBookingStatus(bId, newStatus);
            }
        }

        // 2. Check if ID matches a booking in state.bookings
        if (this.state.bookings) {
            const bookingIdx = this.state.bookings.findIndex(b => b.id === id);
            if (bookingIdx !== -1) {
                matched = true;
                const newStatus = isValid ? 'Paid & Confirmed' : 'Slip Rejected';
                this.state.bookings[bookingIdx].status = newStatus;
                this.state.bookings[bookingIdx].validatedAt = dateStr;
                if (reason) this.state.bookings[bookingIdx].validationNote = reason;

                if (isValid) {
                    if (this.state.bookings[bookingIdx].boxId) {
                        const boxIdx = this.state.boxes.findIndex(bx => bx.id === this.state.bookings[bookingIdx].boxId);
                        if (boxIdx !== -1) this.state.boxes[boxIdx].status = 'Booked';
                    }
                } else {
                    if (this.state.bookings[bookingIdx].boxId) {
                        const boxIdx = this.state.boxes.findIndex(bx => bx.id === this.state.bookings[bookingIdx].boxId);
                        if (boxIdx !== -1) this.state.boxes[boxIdx].status = 'Available';
                    } else if (this.state.bookings[bookingIdx].slotId) {
                        const slotIdx = this.state.tourSlots.findIndex(s => s.id === this.state.bookings[bookingIdx].slotId);
                        if (slotIdx !== -1) this.state.tourSlots[slotIdx].status = 'Available';
                    }
                }
            }
        }

        if (matched) {
            this.saveState();
            return { success: true };
        }
        return { success: false, message: 'Transaction record not found.' };
    }

    /**
     * Mark an order or booking Paid & Confirmed after Commercial Bank Paycorp verification
     */
    markOrderPaidByCard(orderId, cardResult = {}, options = {}) {
        const cleanId = String(orderId || '').trim();
        if (!cleanId) return false;

        const nowStr = new Date().toLocaleDateString('en-US', {
            year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
        });
        const cardBrand = cardResult.cardBrand || 'Card';
        const cardLast4 = cardResult.cardLast4 || (cardResult.cardMasked ? String(cardResult.cardMasked).slice(-4) : '');
        const txnRef = cardResult.txnReference || cardResult.reqid || '';
        const note = `Paid via Commercial Bank PLC (${cardBrand}${cardLast4 ? ` ending ${cardLast4}` : ''}${txnRef ? ` • Ref: ${txnRef}` : ''})`;
        let matched = false;

        if (Array.isArray(this.state.orders)) {
            const idx = this.state.orders.findIndex(o => o && String(o.id) === cleanId);
            if (idx !== -1) {
                const ord = this.state.orders[idx];
                ord.status = 'Paid & Confirmed';
                ord.paymentStatus = 'Paid & Confirmed';
                ord.paymentMethod = 'card';
                ord.cardBrand = cardBrand;
                ord.cardLast4 = cardLast4;
                ord.txnReference = txnRef;
                ord.validatedAt = nowStr;
                ord.validationNote = note;
                ord.ownerNote = note;
                matched = true;

                if (ord.boxId && Array.isArray(this.state.boxes)) {
                    const bx = this.state.boxes.find(b => b && String(b.id) === String(ord.boxId));
                    if (bx) bx.status = 'Booked';
                }
            }
        }

        if (Array.isArray(this.state.bookings)) {
            const bIdx = this.state.bookings.findIndex(b => b && String(b.id) === cleanId);
            if (bIdx !== -1) {
                const bk = this.state.bookings[bIdx];
                bk.status = 'Paid & Confirmed';
                bk.paymentStatus = 'Paid & Confirmed';
                bk.paymentMethod = 'card';
                bk.cardBrand = cardBrand;
                bk.cardLast4 = cardLast4;
                bk.txnReference = txnRef;
                bk.validatedAt = nowStr;
                bk.validationNote = note;
                matched = true;

                if (bk.type === 'tour' && bk.tourDate && typeof this._setTourDateLockLocal === 'function') {
                    this._setTourDateLockLocal(bk.tourDate, bk.timeSlot, bk.id, 'Paid & Confirmed', bk.guests || bk.guestCount || 1, bk.experienceType || '', bk.packageName || '');
                }
                if (bk.boxId && Array.isArray(this.state.boxes)) {
                    const bx = this.state.boxes.find(b => b && String(b.id) === String(bk.boxId));
                    if (bx) bx.status = 'Booked';
                }
            }
        }

        if (options.clearCart && typeof this.clearCart === 'function') {
            this.clearCart();
        }
        this.saveRecentOrderId(cleanId);
        this.saveState();
        return matched;
    }

    /**
     * Mark a pending-card order or booking as Declined/Cancelled without clearing the customer's cart
     */
    markOrderDeclinedByCard(orderId, cardResult = {}, options = {}) {
        const cleanId = String(orderId || '').trim();
        if (!cleanId) return false;

        const isCancelled = Boolean(options.cancelled);
        const label = isCancelled ? 'Payment Cancelled' : 'Card Declined';
        const payStatus = isCancelled ? 'cancelled' : 'declined';
        const reason = String((cardResult && (cardResult.responseText || cardResult.error)) || '').trim();
        const code = String((cardResult && cardResult.responseCode) || '').trim();
        const note = `${label}${code ? ` (${code})` : ''}${reason ? `: ${reason}` : ''}`;
        let matched = false;

        const isFinalPaid = (rec) => {
            const st = String((rec && rec.status) || '').toLowerCase();
            const ps = String((rec && rec.paymentStatus) || '').toLowerCase();
            return st === 'paid & confirmed' || st === 'confirmed' || st === 'completed' || ps === 'paid' || ps === 'paid & confirmed';
        };

        if (Array.isArray(this.state.orders)) {
            const idx = this.state.orders.findIndex(o => o && String(o.id) === cleanId);
            if (idx !== -1 && !isFinalPaid(this.state.orders[idx])) {
                this.state.orders[idx].status = label;
                this.state.orders[idx].paymentStatus = payStatus;
                this.state.orders[idx].validationNote = note;
                this.state.orders[idx].ownerNote = note;
                matched = true;
            }
        }

        if (Array.isArray(this.state.bookings)) {
            const bIdx = this.state.bookings.findIndex(b => b && String(b.id) === cleanId);
            if (bIdx !== -1 && !isFinalPaid(this.state.bookings[bIdx])) {
                this.state.bookings[bIdx].status = label;
                this.state.bookings[bIdx].paymentStatus = payStatus;
                this.state.bookings[bIdx].validationNote = note;
                matched = true;
            }
        }

        if (matched) {
            this.saveState();
        }
        return matched;
    }

    // Gallery Management (Add, Delete + Turso Cloud Sync)
    waitForGallerySync() {
        return this._gallerySyncPromise || Promise.resolve({ success: true });
    }

    async syncGallery() {
        if (typeof TeaFactoryAPI === 'undefined' || typeof TeaFactoryAPI.fetchGallery !== 'function') {
            return null;
        }
        const seqAtStart = this._galleryMutationSeq;
        try {
            const galleryData = await TeaFactoryAPI.fetchGallery();
            if (!this._galleryDirty && this._galleryPending === 0 && seqAtStart === this._galleryMutationSeq && Array.isArray(galleryData)) {
                const prevJson = JSON.stringify(this.state.gallery || []);
                const nextJson = JSON.stringify(galleryData);
                this.state.gallery = galleryData;
                this._saveGalleryCacheOnly();
                if (prevJson !== nextJson && typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('tea_gallery_synced', { detail: this.state.gallery }));
                }
                return galleryData;
            }
        } catch (ge) {}
        return null;
    }

    _persistGalleryRemote(remoteOp) {
        this._saveGalleryCacheOnly();
        if (typeof TeaFactoryAPI === 'undefined' || typeof remoteOp !== 'function') {
            return Promise.resolve({ success: true });
        }
        this._galleryMutationSeq += 1;
        const mySeq = this._galleryMutationSeq;
        this._galleryPending += 1;
        this._galleryDirty = true;

        const syncPromise = Promise.resolve()
            .then(remoteOp)
            .then((res) => {
                this._galleryPending = Math.max(0, this._galleryPending - 1);
                this._galleryDirty = this._galleryPending > 0;
                if (res && res.success) {
                    if (Array.isArray(res.data) && mySeq === this._galleryMutationSeq) {
                        this.state.gallery = res.data;
                        this._saveGalleryCacheOnly();
                    }
                    return res;
                }
                return { success: false, error: (res && res.error) || 'Could not save gallery photo to cloud database.' };
            })
            .catch((err) => {
                this._galleryPending = Math.max(0, this._galleryPending - 1);
                this._galleryDirty = this._galleryPending > 0;
                return { success: false, error: err?.message || 'Network error while syncing gallery.' };
            });

        this._gallerySyncPromise = syncPromise;
        return syncPromise;
    }

    addGalleryImage(imageData) {
        if (!this.state.gallery) this.state.gallery = [...DEFAULT_GALLERY_IMAGES];
        const newImg = {
            id: 'g_' + Date.now(),
            src: imageData.src,
            caption: imageData.caption || 'Artisanal Estate Moment',
            tag: imageData.tag || 'Estate & Harvest'
        };
        this.state.gallery.unshift(newImg);
        this._persistGalleryRemote(() => {
            if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.createGalleryImage === 'function') {
                return TeaFactoryAPI.createGalleryImage(newImg);
            }
            return Promise.resolve({ success: true });
        });
        return newImg;
    }

    deleteGalleryImage(imageId) {
        if (!this.state.gallery) return false;
        this.state.gallery = this.state.gallery.filter(g => g.id !== imageId);
        this._persistGalleryRemote(() => {
            if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.deleteGalleryImageRemote === 'function') {
                return TeaFactoryAPI.deleteGalleryImageRemote(imageId);
            }
            return Promise.resolve({ success: true });
        });
        return true;
    }

    // E-Commerce Booking Method
    bookBox(boxId, customerData) {
        const boxIndex = this.state.boxes.findIndex(b => b.id === boxId);
        if (boxIndex === -1) return { success: false, message: "Box not found" };
        
        const box = this.state.boxes[boxIndex];
        if (box.status === "Booked") {
            return { success: false, message: "This exclusive collector chest has already been reserved by an operator." };
        }

        const dateNow = new Date();
        // Calculate Expected Delivery Range (3 to 7 days from now)
        const deliveryStart = new Date();
        deliveryStart.setDate(dateNow.getDate() + 3);
        const deliveryEnd = new Date();
        deliveryEnd.setDate(dateNow.getDate() + 7);

        const options = { year: 'numeric', month: 'long', day: 'numeric' };
        const deliveryRange = `${deliveryStart.toLocaleDateString('en-US', options)} - ${deliveryEnd.toLocaleDateString('en-US', options)}`;

        const bookingId = customerData.id || `ENQ-${String(this.state.currentSeason.seriesNumber).padStart(2, '0')}-${boxId}-${Date.now().toString().slice(-4)}`;
        const isPendingCard = Boolean(customerData.pendingCard);

        const newBooking = {
            id: bookingId,
            boxId: box.id,
            boxName: box.name,
            seasonName: this.state.currentSeason.name,
            seriesNumber: this.state.currentSeason.seriesNumber,
            price: box.price,
            customerName: customerData.name,
            email: customerData.email,
            phone: customerData.phone,
            bookingDate: dateNow.toLocaleDateString('en-US', { ...options, hour: '2-digit', minute: '2-digit' }),
            deliveryRange: deliveryRange,
            preferredDate: customerData.preferredDate || "",
            message: customerData.message || "",
            giftPackaging: !!customerData.giftPackaging,
            giftMessage: customerData.giftMessage || "",
            waxSealColor: customerData.waxSealColor || "Imperial Gold",
            monogramInitials: customerData.monogramInitials || "",
            currency: this.getActiveCurrency(),
            formattedPrice: this.formatCurrency(box.price),
            paymentMethod: customerData.paymentMethod || 'bank',
            paymentStatus: isPendingCard ? 'pending_card' : (customerData.paymentStatus || ''),
            status: isPendingCard ? "Order Created" : "Enquiry Pending",
            socialChannel: customerData.socialChannel || "WhatsApp"
        };

        // Keep chest available while waiting for online Commercial Bank card authorization
        if (!isPendingCard) {
            this.state.boxes[boxIndex].status = "Enquiry Pending";
            this.state.boxes[boxIndex].booking = {
                bookingId: bookingId,
                customerName: customerData.name
            };
        }

        // Add to global bookings list
        this.state.bookings.unshift(newBooking);

        // Generate Automated Email Notification Log
        this.logMockEmail(newBooking);

        this.saveState();
        return { success: true, booking: newBooking };
    }

    // Gift Box Management (Add, Edit, Remove)
    addBox(boxData) {
        if (!this.state.boxes) this.state.boxes = [];
        
        let newId = parseInt(boxData.id);
        if (isNaN(newId) || newId <= 0) {
            const maxId = this.state.boxes.reduce((max, b) => Math.max(max, typeof b.id === 'number' ? b.id : 0), 0);
            newId = maxId + 1;
        }

        const newBox = {
            id: newId,
            name: boxData.name || `Gift Box #${String(newId).padStart(2, '0')}`,
            status: boxData.status || "Available",
            price: parseFloat(boxData.price) || (this.state.currentSeason ? this.state.currentSeason.pricePerBox : 150.00),
            image: boxData.image || "images/Gift Box.jpeg",
            desc: boxData.desc || "Individually numbered, hand-sealed cedar chest containing seasonal micro-batch leaves.",
            booking: null
        };

        const existingIdx = this.state.boxes.findIndex(b => b.id === newId);
        if (existingIdx >= 0) {
            this.state.boxes[existingIdx] = newBox;
        } else {
            this.state.boxes.push(newBox);
            this.state.boxes.sort((a, b) => (typeof a.id === 'number' && typeof b.id === 'number') ? a.id - b.id : 0);
        }

        this.saveState();

        if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.createBox === 'function') {
            TeaFactoryAPI.createBox({
                number: newId,
                name: newBox.name,
                reserve_flush: newBox.desc || 'Highland Single-Estate Flush',
                price_usd: newBox.price,
                status: (newBox.status || 'available').toLowerCase(),
                gold_seal_code: `RW-2026-BOX-${String(newId).padStart(2, '0')}`
            }).catch(e => console.warn('Create box backend sync notice:', e));
        }

        return newBox;
    }

    updateBox(boxId, updatedData) {
        if (!this.state.boxes) return null;
        const boxIndex = this.state.boxes.findIndex(b => b.id === boxId);
        if (boxIndex === -1) return null;

        const currentBox = this.state.boxes[boxIndex];
        this.state.boxes[boxIndex] = {
            ...currentBox,
            name: updatedData.name !== undefined ? updatedData.name : currentBox.name,
            price: updatedData.price !== undefined ? parseFloat(updatedData.price) : currentBox.price,
            status: updatedData.status !== undefined ? updatedData.status : currentBox.status,
            image: updatedData.image !== undefined ? updatedData.image : currentBox.image,
            desc: updatedData.desc !== undefined ? updatedData.desc : currentBox.desc,
            booking: updatedData.status === 'Available' ? null : currentBox.booking
        };

        this.saveState();

        if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.updateBox === 'function') {
            TeaFactoryAPI.updateBox(boxId, {
                status: (updatedData.status || '').toLowerCase() || undefined,
                price_usd: updatedData.price !== undefined ? parseFloat(updatedData.price) : undefined,
                reserve_flush: updatedData.desc || undefined
            }).catch(e => console.warn('Update box backend sync notice:', e));
        }

        return this.state.boxes[boxIndex];
    }

    deleteBox(boxId) {
        if (!this.state.boxes) return false;
        this.state.boxes = this.state.boxes.filter(b => b.id !== boxId);
        this.saveState();

        if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.deleteBox === 'function') {
            TeaFactoryAPI.deleteBox(boxId).catch(e => console.warn('Delete box backend sync notice:', e));
        }

        return true;
    }

    // Admin Passcode Management
    getAdminPasscode() {
        return this.state.adminPasscode || localStorage.getItem('tea_factory_admin_passcode') || 'hasi@123';
    }

    setAdminPasscode(newPasscode) {
        if (!newPasscode || typeof newPasscode !== 'string') return false;
        const clean = newPasscode.trim();
        if (clean.length < 3) return false;
        this.state.adminPasscode = clean;
        localStorage.setItem('tea_factory_admin_passcode', clean);
        this.saveState();
        return true;
    }

    // Reset Season & Series
    resetSeason(newSeasonName, newPrice = 150.00) {
        const nextSeriesNum = this.state.currentSeason.seriesNumber + 1;
        this.state.currentSeason = {
            name: newSeasonName || DEFAULT_SEASONS[nextSeriesNum % DEFAULT_SEASONS.length] || "Royal Crest Series",
            seriesNumber: nextSeriesNum,
            pricePerBox: parseFloat(newPrice) || 150.00
        };

        // Reset Box Grid to Available and apply new prices
        this.state.boxes = Array.from({ length: 10 }, (_, i) => ({
            id: i + 1,
            name: `Gift Box #${String(i + 1).padStart(2, '0')}`,
            status: "Available",
            price: parseFloat(newPrice) || 150.00,
            booking: null
        }));

        this.saveState();
        return { success: true, newSeason: this.state.currentSeason };
    }

    // Factory Tour Bookings
    bookTour(slotId, customerData = {}) {
        // Find slot by loose/string/number ID or timeSlot
        let slotIndex = -1;
        if (this.state.tourSlots && this.state.tourSlots.length > 0) {
            slotIndex = this.state.tourSlots.findIndex(s => 
                String(s.id) === String(slotId) || 
                s.id === slotId || 
                (customerData.timeSlot && s.timeSlot === customerData.timeSlot)
            );
        }

        // If slot not found in state, create/fallback to default slot structure gracefully
        let slot = null;
        if (slotIndex !== -1) {
            slot = this.state.tourSlots[slotIndex];
        } else {
            slot = {
                id: slotId || (this.state.tourSlots ? this.state.tourSlots.length + 1 : 1),
                timeSlot: customerData.timeSlot || "10:15 AM - 11:15 AM",
                status: "Available",
                package: customerData.packageName || "Golden Sommelier Tour"
            };
            if (!this.state.tourSlots) this.state.tourSlots = [];
            this.state.tourSlots.push(slot);
            slotIndex = this.state.tourSlots.length - 1;
        }

        const dateNow = new Date();
        const options = { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' };
        
        const bookingId = `TR-${slot.id}-${Date.now().toString().slice(-4)}`;
        const initialStatus = customerData.paymentMethod === 'card' 
            ? 'Paid & Confirmed' 
            : (customerData.slipImage ? 'Slip Submitted' : 'Pending Verification');

        const tourBooking = {
            id: bookingId,
            type: 'tour',
            slotId: slot.id,
            timeSlot: customerData.timeSlot || slot.timeSlot,
            packageName: customerData.packageName || slot.package || "Golden Sommelier Tour",
            customerName: customerData.name || "Estate Guest",
            email: customerData.email || "",
            phone: customerData.phone || "",
            guests: parseInt(customerData.guests) || 1,
            bookingDate: dateNow.toLocaleDateString('en-US', options),
            depositPaid: parseFloat(customerData.deposit) || 50.00,
            totalPrice: parseFloat(customerData.totalPrice) || (parseFloat(customerData.deposit) || 50.00),
            paymentMethod: customerData.paymentMethod || 'bank',
            slipImage: customerData.slipImage || '',
            status: initialStatus,
            tourDate: customerData.tourDate || "",
            dietaryNotes: customerData.dietaryNotes || "None",
            transportRequired: customerData.transportRequired || "No"
        };

        // Update slot state
        this.state.tourSlots[slotIndex].status = "Booked";
        this.state.tourSlots[slotIndex].booking = {
            bookingId: bookingId,
            customerName: tourBooking.customerName,
            guests: tourBooking.guests,
            package: tourBooking.packageName
        };

        // Add to global bookings for audit
        if (!this.state.bookings) this.state.bookings = [];
        this.state.bookings.unshift(tourBooking);

        // Generate Tour Booking Email Log
        this.logMockTourEmail(tourBooking);

        // Save to device recent orders memory
        this.saveRecentOrderId(bookingId);

        this.saveState();
        return { success: true, booking: tourBooking };
    }

    // Reset Tour slots (aligned to Experience 01 Gongfu 1HR slots & Experience 02 Special Estate slots)
    resetTourSlots() {
        const cat = this.getTourExperienceCatalog();
        const g = cat.gongfu;
        const sp = cat.special;
        const specialLabels = { '9:30 AM': 'Morning Session', '11:30 AM': 'Midday Session', '2:00 PM': 'Afternoon Session' };
        this.state.tourSlots = [
            ...g.timeSlots.map((timeSlot, idx) => ({
                id: `gongfu-${String(idx + 1).padStart(2, '0')}`,
                timeSlot,
                time_slot: timeSlot,
                slotTitle: `Gongfu Hour ${idx + 1} (1HR)`,
                experienceType: 'gongfu',
                category: 'gongfu_experience',
                status: 'Available',
                booking: null,
                booked_seats: 0,
                package: g.packageName,
                name: g.packageName,
                max_capacity: g.maxCapacity,
                price: g.priceUsd,
                price_lkr: g.priceLkr
            })),
            ...sp.timeSlots.map((timeSlot, idx) => ({
                id: `special-${String(idx + 1).padStart(2, '0')}`,
                timeSlot,
                time_slot: timeSlot,
                slotTitle: specialLabels[timeSlot] || 'Special Session',
                experienceType: 'special',
                category: 'special_experience',
                status: 'Available',
                booking: null,
                booked_seats: 0,
                package: sp.packageName,
                name: sp.packageName,
                max_capacity: sp.maxCapacity,
                price: sp.priceUsd,
                price_lkr: sp.priceLkr
            }))
        ];
        this.saveState();
        return this.state.tourSlots;
    }

    forceResetState() {
        this.initializeDefaultState();
        this.saveState();
    }

    // ─── Database Backup & Disaster Recovery (JSON) ───────────────────────────
    exportDatabaseJson() {
        const deepClonedData = JSON.parse(JSON.stringify({
            currentSeason: this.state.currentSeason || { name: "Royal Emerald Reserve", seriesNumber: 1, pricePerBox: 150.00 },
            boxes: this.state.boxes || [],
            products: this.state.products || [],
            bookings: this.state.bookings || [],
            orders: this.state.orders || [],
            tourSlots: this.state.tourSlots || [],
            announcements: this.state.announcements || [],
            gallery: this.state.gallery || [],
            emailLogs: this.state.emailLogs || [],
            reviews: this.state.reviews || [],
            inquiries: this.state.inquiries || [],
            curationTimeline: this.state.curationTimeline || [],
            activeCurrency: this.state.activeCurrency || 'USD'
        }));

        return {
            backupVersion: "1.83.0",
            application: "Rock One Wild Tea Estate Management Portal",
            estate: "Rock One Wild Tea Sanctuary, Ettampitiya, Sri Lanka",
            exportedAt: new Date().toISOString(),
            exportedAtFormatted: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            schemaVersion: 2,
            statsSummary: {
                totalBoxes: (deepClonedData.boxes || []).length,
                totalProducts: (deepClonedData.products || []).length,
                totalBookings: (deepClonedData.bookings || []).length,
                totalOrders: (deepClonedData.orders || []).length,
                totalTourSlots: (deepClonedData.tourSlots || []).length,
                totalAnnouncements: (deepClonedData.announcements || []).length,
                totalGalleryImages: (deepClonedData.gallery || []).length,
                totalReviews: (deepClonedData.reviews || []).length,
                totalInquiries: (deepClonedData.inquiries || []).length
            },
            data: deepClonedData
        };
    }

    restoreDatabaseJson(backupInput) {
        try {
            let backupObj = backupInput;
            if (typeof backupInput === 'string') {
                backupObj = JSON.parse(backupInput);
            }

            if (!backupObj || typeof backupObj !== 'object') {
                return { success: false, message: 'Invalid backup file format: file must contain valid JSON.' };
            }

            // Support both wrapped backup format (with .data) and raw state export
            const rawPayload = backupObj.data || backupObj;

            if (!rawPayload || typeof rawPayload !== 'object') {
                return { success: false, message: 'Invalid backup structure: dataset missing or corrupted.' };
            }

            const payload = JSON.parse(JSON.stringify(rawPayload));

            // Basic sanity validation
            if (payload.boxes && !Array.isArray(payload.boxes)) {
                return { success: false, message: 'Corrupted backup: boxes must be an array.' };
            }
            if (payload.products && !Array.isArray(payload.products)) {
                return { success: false, message: 'Corrupted backup: products must be an array.' };
            }
            if (payload.bookings && !Array.isArray(payload.bookings)) {
                return { success: false, message: 'Corrupted backup: bookings must be an array.' };
            }

            // Restore state with defaults for any missing properties
            this.state = {
                currentSeason: payload.currentSeason || { name: "Royal Emerald Reserve", seriesNumber: 1, pricePerBox: 150.00 },
                boxes: Array.isArray(payload.boxes) && payload.boxes.length > 0 ? payload.boxes : this.state.boxes,
                products: Array.isArray(payload.products) && payload.products.length > 0 ? payload.products : this.state.products,
                bookings: Array.isArray(payload.bookings) ? payload.bookings : [],
                orders: Array.isArray(payload.orders) ? payload.orders : [],
                tourSlots: Array.isArray(payload.tourSlots) && payload.tourSlots.length > 0 ? payload.tourSlots : this.state.tourSlots,
                announcements: Array.isArray(payload.announcements) ? payload.announcements : [],
                gallery: Array.isArray(payload.gallery) ? payload.gallery : (this.state.gallery || []),
                emailLogs: Array.isArray(payload.emailLogs) ? payload.emailLogs : [],
                reviews: Array.isArray(payload.reviews) ? payload.reviews : (this.state.reviews || []),
                inquiries: Array.isArray(payload.inquiries) ? payload.inquiries : (this.state.inquiries || []),
                curationTimeline: Array.isArray(payload.curationTimeline) ? payload.curationTimeline : (this.state.curationTimeline || []),
                activeCurrency: payload.activeCurrency || this.state.activeCurrency || 'USD'
            };

            this.saveState();

            return {
                success: true,
                summary: {
                    boxesCount: this.state.boxes.length,
                    productsCount: this.state.products.length,
                    bookingsCount: this.state.bookings.length,
                    ordersCount: this.state.orders.length,
                    tourSlotsCount: this.state.tourSlots.length,
                    seasonName: this.state.currentSeason.name
                }
            };
        } catch (err) {
            console.error('Failed to restore database from backup JSON:', err);
            return { success: false, message: 'Parse error: ' + (err.message || 'Malformed JSON file.') };
        }
    }

    // Update reservation booking status (Verification and Releasing)
    updateBookingStatus(bookingId, status) {
        const bookingIndex = this.state.bookings.findIndex(b => b.id === bookingId);
        if (bookingIndex === -1) return false;

        const booking = this.state.bookings[bookingIndex];
        booking.status = status;

        if (status === 'Paid & Confirmed') {
            if (booking.boxId) {
                const boxIndex = this.state.boxes.findIndex(b => b.id === booking.boxId);
                if (boxIndex !== -1) {
                    this.state.boxes[boxIndex].status = 'Booked';
                }
            }
        } else if (status === 'Cancelled') {
            if (booking.boxId) {
                const boxIndex = this.state.boxes.findIndex(b => b.id === booking.boxId);
                if (boxIndex !== -1) {
                    this.state.boxes[boxIndex].status = 'Available';
                    this.state.boxes[boxIndex].booking = null;
                }
            } else if (booking.slotId) {
                const slotIndex = this.state.tourSlots.findIndex(s => s.id === booking.slotId);
                if (slotIndex !== -1) {
                    this.state.tourSlots[slotIndex].status = 'Available';
                    this.state.tourSlots[slotIndex].booking = null;
                }
            }
        } else if (status === 'Completed') {
            // Tour / Order marked as fulfilled & finished
            if (booking.slotId) {
                const slotIndex = this.state.tourSlots.findIndex(s => s.id === booking.slotId);
                if (slotIndex !== -1) {
                    // Release the physical slot back to Available so future guests can book this daily hour
                    this.state.tourSlots[slotIndex].status = 'Available';
                    this.state.tourSlots[slotIndex].booking = null;
                }
            }
        }
        this.saveState();
        return true;
    }

    // Tour Slots Management (Add, Edit, Reset, Delete)
    addTourSlot(slotData) {
        if (!this.state.tourSlots) this.state.tourSlots = [];
        const id = slotData.id || ('tour-' + Date.now().toString(36));
        const expType = this.resolveTourExperienceType(slotData.experienceType || slotData.category || slotData.package || slotData.name, slotData.timeSlot || slotData.time_slot);
        const time = this._normalizeTourSlotTime(slotData.timeSlot || slotData.time_slot || (expType === 'special' ? '9:30 AM' : DEFAULT_GONGFU_TOUR_SLOTS[0]), expType);
        const cat = this.getTourExperienceCatalog();
        const defPkg = expType === 'special' ? cat.special.packageName : cat.gongfu.packageName;
        const pkg = String(slotData.package || slotData.name || defPkg).replace(/^\s*0?[12]\.\s*/, '').trim();
        const newSlot = {
            id,
            experienceType: expType,
            category: expType === 'special' ? 'special_experience' : 'gongfu_experience',
            timeSlot: time,
            time_slot: time,
            package: pkg,
            name: pkg,
            status: slotData.status || "Available",
            booking: null,
            booked_seats: 0,
            max_capacity: Number(slotData.max_capacity) || 10,
            price: slotData.price !== undefined ? Number(slotData.price) : 4.75,
            price_lkr: slotData.price_lkr !== undefined ? Number(slotData.price_lkr) : 1450
        };
        this.state.tourSlots.push(newSlot);
        this.saveState();
        try {
            fetch('/api/tours/slots', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...newSlot, price_usd: newSlot.price })
            }).catch(() => {});
        } catch (_) {}
        return newSlot;
    }

    updateTourSlot(slotId, updatedData) {
        if (!this.state.tourSlots) return null;
        const idx = this.state.tourSlots.findIndex(s => String(s.id) === String(slotId));
        if (idx === -1) return null;

        const current = this.state.tourSlots[idx];
        const updatedPkg = String(updatedData.package !== undefined ? updatedData.package : (current.package || current.name || 'Gongfu-Style Black Tea Brewing Experience')).replace(/^\s*0?[12]\.\s*/, '').trim();
        const expType = this.resolveTourExperienceType(updatedData.experienceType || updatedData.category || updatedPkg || current.experienceType || current.category, updatedData.timeSlot || current.timeSlot || current.time_slot);
        const updatedTime = updatedData.timeSlot !== undefined
            ? this._normalizeTourSlotTime(updatedData.timeSlot, expType)
            : this._normalizeTourSlotTime(current.timeSlot || current.time_slot, expType);
        const updatedStatus = updatedData.status !== undefined ? updatedData.status : current.status;
        const updatedCapacity = updatedData.max_capacity !== undefined ? Number(updatedData.max_capacity) : (Number(current.max_capacity) || 10);
        const updatedPrice = updatedData.price !== undefined ? Number(updatedData.price) : (Number(current.price) || 4.75);
        const updatedPriceLkr = updatedData.price_lkr !== undefined ? Number(updatedData.price_lkr) : (Number(current.price_lkr) || 1450);

        this.state.tourSlots[idx] = {
            ...current,
            experienceType: expType,
            category: expType === 'special' ? 'special_experience' : 'gongfu_experience',
            timeSlot: updatedTime,
            time_slot: updatedTime,
            package: updatedPkg,
            name: updatedPkg,
            max_capacity: updatedCapacity,
            price: updatedPrice,
            price_lkr: updatedPriceLkr,
            status: updatedStatus,
            booked_seats: updatedStatus === 'Available' ? 0 : (current.booked_seats || 0),
            booking: updatedStatus === 'Available' ? null : current.booking
        };

        this.saveState();
        try {
            fetch(`/api/tours/slots/${encodeURIComponent(slotId)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...this.state.tourSlots[idx], price_usd: updatedPrice })
            }).catch(() => {});
        } catch (_) {}
        return this.state.tourSlots[idx];
    }

    resetSingleTourSlot(slotId) {
        if (!this.state.tourSlots) return false;
        const idx = this.state.tourSlots.findIndex(s => String(s.id) === String(slotId));
        if (idx === -1) return false;
        this.state.tourSlots[idx].status = 'Available';
        this.state.tourSlots[idx].booking = null;
        this.state.tourSlots[idx].booked_seats = 0;
        this.saveState();
        try {
            fetch(`/api/tours/slots/${encodeURIComponent(slotId)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ booked_seats: 0, status: 'Available' })
            }).catch(() => {});
        } catch (_) {}
        return true;
    }

    deleteTourSlot(slotId) {
        if (!this.state.tourSlots) return false;
        this.state.tourSlots = this.state.tourSlots.filter(s => String(s.id) !== String(slotId));
        this.saveState();
        try {
            fetch(`/api/tours/slots/${encodeURIComponent(slotId)}`, { method: 'DELETE' }).catch(() => {});
        } catch (_) {}
        try {
            fetch(`/api/tours/bookings/${encodeURIComponent(slotId)}`, { method: 'DELETE' }).catch(() => {});
        } catch (e) {}
        return true;
    }

    // ── Product Management Methods ──
    waitForProductsSync() {
        return this._productsSyncPromise || Promise.resolve({ success: true });
    }

    _trackProductWrite(remoteOp) {
        if (typeof remoteOp !== 'function') {
            return Promise.resolve({ success: true });
        }
        this._productsMutationSeq += 1;
        this._productsPending += 1;
        this._productsDirty = true;

        const syncPromise = Promise.resolve()
            .then(remoteOp)
            .then((res) => {
                this._productsPending = Math.max(0, this._productsPending - 1);
                this._productsDirty = this._productsPending > 0;
                if (res && res.success) {
                    return res;
                }
                return { success: false, error: (res && res.error) || 'Could not save product to cloud database.' };
            })
            .catch((err) => {
                this._productsPending = Math.max(0, this._productsPending - 1);
                this._productsDirty = this._productsPending > 0;
                return { success: false, error: err?.message || 'Network error while saving product.' };
            });

        this._productsSyncPromise = syncPromise;
        return syncPromise;
    }

    addProduct(productData) {
        if (!this.state.products) this.state.products = [];
        const id = productData.id || ('prod-' + Date.now().toString(36));
        const priceVal = Number(productData.price || productData.price_usd || 0);
        const rawShipUsd = productData.shippingCharge !== undefined ? productData.shippingCharge : (productData.shippingFee !== undefined ? productData.shippingFee : productData.shipping_fee_usd);
        const shipUsd = (rawShipUsd !== undefined && rawShipUsd !== null && !isNaN(Number(rawShipUsd))) ? Math.max(0, Number(rawShipUsd)) : 0;
        const rawShipLkr = productData.shipping_lkr !== undefined ? productData.shipping_lkr : productData.shippingCharge_lkr;
        const shipLkr = (rawShipLkr !== undefined && rawShipLkr !== null && !isNaN(Number(rawShipLkr))) ? Math.max(0, Math.round(Number(rawShipLkr))) : 500;
        const rawExtraShipLkr = productData.shipping_extra_lkr !== undefined ? productData.shipping_extra_lkr : productData.shippingExtraLkr;
        const extraShipLkr = (rawExtraShipLkr !== undefined && rawExtraShipLkr !== null && !isNaN(Number(rawExtraShipLkr))) ? Math.max(0, Math.round(Number(rawExtraShipLkr))) : 0;
        const rawEmsExtra = productData.ems_extra_usd !== undefined ? productData.ems_extra_usd : productData.emsShippingExtraUsd;
        const emsExtraUsd = (rawEmsExtra !== undefined && rawEmsExtra !== null && !isNaN(Number(rawEmsExtra))) ? Math.max(0, Number(rawEmsExtra)) : 0;
        const rawDhlUsd = productData.dhl_shipping_usd !== undefined ? productData.dhl_shipping_usd : (productData.dhlShippingCharge !== undefined ? productData.dhlShippingCharge : productData.dhlShippingFee);
        const dhlUsd = (rawDhlUsd !== undefined && rawDhlUsd !== null && !isNaN(Number(rawDhlUsd))) ? Math.max(0, Number(rawDhlUsd)) : 45.0;
        const rawDhlExtra = productData.dhl_extra_usd !== undefined ? productData.dhl_extra_usd : productData.dhlShippingExtraUsd;
        const dhlExtraUsd = (rawDhlExtra !== undefined && rawDhlExtra !== null && !isNaN(Number(rawDhlExtra))) ? Math.max(0, Number(rawDhlExtra)) : 0;
        const dhlEnabled = productData.dhl_enabled !== undefined ? Boolean(productData.dhl_enabled) : (productData.dhlEnabled !== undefined ? Boolean(productData.dhlEnabled) : true);
        const sensoryRadar = productData.sensoryRadar || { floral: 80, malty: 75, sweetness: 80, astringency: 40, body: 80, aroma: 90 };
        const tastingNotes = Array.isArray(productData.tastingNotes) ? productData.tastingNotes : (Array.isArray(productData.flavor_notes) ? productData.flavor_notes : ['Single Estate', 'Artisanal Harvest']);
        const flavorProfile = productData.flavorProfile || (tastingNotes.length > 0 ? tastingNotes.join(', ') : 'Single-Estate Reserve');
        const tastingAroma = (productData.tastingAroma || '').trim();
        const tastingStrength = (productData.tastingStrength || '').trim();
        const tastingFinish = (productData.tastingFinish || '').trim();
        const steepSeconds = parseInt(productData.steepSeconds, 10) || 180;
        const elevation = productData.elevation || '1,200m Wellawela Slopes';
        const donationPercent = productData.donationPercent !== undefined && productData.donationPercent !== null
            ? Math.max(0, Math.min(100, Number(productData.donationPercent) || 0))
            : 5;
        const donationCause = (productData.donationCause || '').trim() || 'Cancer Hospital, Sri Lanka';
        const prodImages = Array.isArray(productData.images) && productData.images.length > 0 ? productData.images : [productData.image || 'images/Product.jpeg'];

        const newProduct = {
            id,
            name: productData.name || 'Artisanal Tea Item',
            category: productData.category || 'artisan',
            subcategory: productData.subcategory || productData.sub_category || 'Hot Tea (Gongfu style)',
            type: productData.type || 'Specialty Tea',
            season: productData.season || '2026 Flush',
            grade: productData.leafGrade || productData.grade || 'OP1',
            elevation: elevation,
            harvestSeason: productData.harvestSeason || 'Single-Estate Seasonal',
            price: priceVal,
            price_usd: priceVal,
            price_lkr: productData.price_lkr !== undefined ? Number(productData.price_lkr) : Math.round(priceVal * 305),
            shippingCharge: shipUsd,
            shippingFee: shipUsd,
            shipping_fee_usd: shipUsd,
            ems_extra_usd: emsExtraUsd,
            emsShippingExtraUsd: emsExtraUsd,
            dhl_shipping_usd: dhlUsd,
            dhlShippingCharge: dhlUsd,
            dhlShippingFee: dhlUsd,
            dhl_extra_usd: dhlExtraUsd,
            dhlShippingExtraUsd: dhlExtraUsd,
            dhl_enabled: dhlEnabled,
            dhlEnabled: dhlEnabled,
            shipping_lkr: shipLkr,
            shippingCharge_lkr: shipLkr,
            shipping_extra_lkr: extraShipLkr,
            shippingExtraLkr: extraShipLkr,
            donationPercent: donationPercent,
            donationCause: donationCause,
            weight: productData.weight || '100g Vintage Tin',
            stock: productData.stock !== undefined ? productData.stock : 'In Stock',
            stock_quantity: typeof productData.stock === 'number' ? productData.stock : 10,
            image: productData.image || prodImages[0] || 'images/Product.jpeg',
            images: prodImages,
            gallery: prodImages,
            desc: productData.desc || productData.description || '',
            description: productData.desc || productData.description || '',
            leafGrade: productData.leafGrade || productData.grade || 'Premium Grade',
            symbol: productData.symbol || '',
            steepTemp: productData.steepTemp || '85°C (185°F)',
            steepTime: productData.steepTime || '3-4 Minutes',
            steepSeconds: steepSeconds,
            flavorProfile: flavorProfile,
            tastingNotes: tastingNotes,
            flavor_notes: tastingNotes,
            tastingAroma: tastingAroma,
            tastingStrength: tastingStrength,
            tastingFinish: tastingFinish,
            sensoryRadar: sensoryRadar,
            infusions: productData.infusions || [
                { round: 1, seconds: steepSeconds, label: "1st Infusion (Aroma & Floral)" },
                { round: 2, seconds: steepSeconds + 30, label: "2nd Infusion (Body & Richness)" },
                { round: 3, seconds: steepSeconds + 90, label: "3rd Infusion (Sweet Mineral Finish)" }
            ],
            brewing_guide: {
                ...(typeof productData.brewing_guide === 'object' && productData.brewing_guide !== null ? productData.brewing_guide : {}),
                temp: productData.steepTemp || '85°C',
                time: productData.steepTime || '3-4 mins',
                steepSeconds: steepSeconds,
                sensoryRadar: sensoryRadar,
                flavorProfile: flavorProfile,
                tastingNotes: tastingNotes,
                tastingAroma: tastingAroma,
                tastingStrength: tastingStrength,
                tastingFinish: tastingFinish,
                donationPercent: donationPercent,
                donationCause: donationCause,
                shippingCharge: shipUsd,
                shipping_fee_usd: shipUsd,
                ems_extra_usd: emsExtraUsd,
                dhl_shipping_usd: dhlUsd,
                dhl_extra_usd: dhlExtraUsd,
                dhl_enabled: dhlEnabled,
                shipping_lkr: shipLkr,
                shipping_extra_lkr: extraShipLkr,
                images: prodImages
            },
            headline: productData.headline || 'Smooth & Naturally Sweet • Delicate Floral Notes • Gentle Honey-Like Aroma • Distinctive Citrus Finish.',
            about: productData.about || productData.desc || productData.description || '',
            origin: productData.origin || '',
            caffeine: productData.caffeine || '',
            preparation: productData.preparation || '',
            benefits: productData.benefits || '',
            is_reserve: Boolean(productData.is_reserve)
        };

        this.state.products.unshift(newProduct);
        this.saveDonationConfig(id, donationPercent, donationCause);
        this.saveShippingConfig(id, shipUsd, shipLkr, { emsExtraUsd, dhlUsd, dhlExtraUsd, dhlEnabled, shippingExtraLkr: extraShipLkr });
        this.saveState();

        this._trackProductWrite(() => {
            if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.createProduct === 'function') {
                return TeaFactoryAPI.createProduct(newProduct);
            }
            return Promise.resolve({ success: true });
        });

        return newProduct;
    }

    updateProduct(productId, updatedData) {
        if (!this.state.products) return null;
        const idx = this.state.products.findIndex(p => String(p.id) === String(productId));
        if (idx === -1) return null;

        const current = this.state.products[idx];
        const priceVal = updatedData.price !== undefined ? Number(updatedData.price) : Number(current.price || current.price_usd || 0);
        const rawShipUsd = updatedData.shippingCharge !== undefined ? updatedData.shippingCharge : (updatedData.shippingFee !== undefined ? updatedData.shippingFee : updatedData.shipping_fee_usd);
        const curShipUsd = current.shippingCharge !== undefined ? current.shippingCharge : (current.shippingFee !== undefined ? current.shippingFee : (current.shipping_fee_usd !== undefined ? current.shipping_fee_usd : 19.0));
        const finalShipUsd = (rawShipUsd !== undefined && rawShipUsd !== null && !isNaN(Number(rawShipUsd))) ? Math.max(0, Number(rawShipUsd)) : Number(curShipUsd || 0);
        const rawShipLkr = updatedData.shipping_lkr !== undefined ? updatedData.shipping_lkr : updatedData.shippingCharge_lkr;
        const curShipLkr = current.shipping_lkr !== undefined ? current.shipping_lkr : (current.shippingCharge_lkr !== undefined ? current.shippingCharge_lkr : 500);
        const finalShipLkr = (rawShipLkr !== undefined && rawShipLkr !== null && !isNaN(Number(rawShipLkr))) ? Math.max(0, Math.round(Number(rawShipLkr))) : Number(curShipLkr || 500);
        const rawExtraShipLkr = updatedData.shipping_extra_lkr !== undefined ? updatedData.shipping_extra_lkr : updatedData.shippingExtraLkr;
        const curExtraShipLkr = current.shipping_extra_lkr !== undefined ? current.shipping_extra_lkr : 0;
        const finalExtraShipLkr = (rawExtraShipLkr !== undefined && rawExtraShipLkr !== null && !isNaN(Number(rawExtraShipLkr))) ? Math.max(0, Math.round(Number(rawExtraShipLkr))) : Number(curExtraShipLkr || 0);
        const rawEmsExtra = updatedData.ems_extra_usd !== undefined ? updatedData.ems_extra_usd : updatedData.emsShippingExtraUsd;
        const curEmsExtra = current.ems_extra_usd !== undefined ? current.ems_extra_usd : 0;
        const finalEmsExtra = (rawEmsExtra !== undefined && rawEmsExtra !== null && !isNaN(Number(rawEmsExtra))) ? Math.max(0, Number(rawEmsExtra)) : Number(curEmsExtra || 0);
        const rawDhlUsd = updatedData.dhl_shipping_usd !== undefined ? updatedData.dhl_shipping_usd : (updatedData.dhlShippingCharge !== undefined ? updatedData.dhlShippingCharge : updatedData.dhlShippingFee);
        const curDhlUsd = current.dhl_shipping_usd !== undefined ? current.dhl_shipping_usd : (current.dhlShippingCharge !== undefined ? current.dhlShippingCharge : 45.0);
        const finalDhlUsd = (rawDhlUsd !== undefined && rawDhlUsd !== null && !isNaN(Number(rawDhlUsd))) ? Math.max(0, Number(rawDhlUsd)) : Number(curDhlUsd || 45.0);
        const rawDhlExtra = updatedData.dhl_extra_usd !== undefined ? updatedData.dhl_extra_usd : updatedData.dhlShippingExtraUsd;
        const curDhlExtra = current.dhl_extra_usd !== undefined ? current.dhl_extra_usd : 0;
        const finalDhlExtra = (rawDhlExtra !== undefined && rawDhlExtra !== null && !isNaN(Number(rawDhlExtra))) ? Math.max(0, Number(rawDhlExtra)) : Number(curDhlExtra || 0);
        const finalDhlEnabled = updatedData.dhl_enabled !== undefined ? Boolean(updatedData.dhl_enabled) : (updatedData.dhlEnabled !== undefined ? Boolean(updatedData.dhlEnabled) : (current.dhl_enabled !== undefined ? Boolean(current.dhl_enabled) : true));
        const tastingNotes = updatedData.tastingNotes !== undefined ? updatedData.tastingNotes : (current.tastingNotes || current.flavor_notes || ['Single Estate', 'Artisanal Harvest']);
        const flavorProfile = updatedData.flavorProfile !== undefined ? updatedData.flavorProfile : (current.flavorProfile || (tastingNotes.length > 0 ? tastingNotes.join(', ') : ''));
        const tastingAroma = updatedData.tastingAroma !== undefined ? String(updatedData.tastingAroma || '').trim() : (current.tastingAroma || '');
        const tastingStrength = updatedData.tastingStrength !== undefined ? String(updatedData.tastingStrength || '').trim() : (current.tastingStrength || '');
        const tastingFinish = updatedData.tastingFinish !== undefined ? String(updatedData.tastingFinish || '').trim() : (current.tastingFinish || '');
        const sensoryRadar = updatedData.sensoryRadar !== undefined ? updatedData.sensoryRadar : (current.sensoryRadar || { floral: 80, malty: 75, sweetness: 80, astringency: 40, body: 80, aroma: 90 });
        const steepSeconds = updatedData.steepSeconds !== undefined ? parseInt(updatedData.steepSeconds, 10) : (current.steepSeconds || 180);
        const elevation = updatedData.elevation !== undefined ? updatedData.elevation : (current.elevation || '1,200m Highlands');
        const donationPercent = updatedData.donationPercent !== undefined && updatedData.donationPercent !== null
            ? Math.max(0, Math.min(100, Number(updatedData.donationPercent) || 0))
            : (current.donationPercent !== undefined && current.donationPercent !== null ? Number(current.donationPercent) : 5);
        const donationCause = updatedData.donationCause !== undefined
            ? ((updatedData.donationCause || '').trim() || 'Cancer Hospital, Sri Lanka')
            : (current.donationCause || 'Cancer Hospital, Sri Lanka');

        const rawUpdatedImages = updatedData.images !== undefined ? updatedData.images : (current.images || [current.image || 'images/Product.jpeg']);
        const updatedPrimaryImg = String(updatedData.image !== undefined ? updatedData.image : (rawUpdatedImages[0] || current.image || 'images/Product.jpeg')).trim();
        const cleanedUpdatedImages = Array.isArray(rawUpdatedImages) ? rawUpdatedImages.map(s => String(s || '').trim()).filter(Boolean) : [];
        const updatedImages = updatedPrimaryImg
            ? [updatedPrimaryImg, ...cleanedUpdatedImages.filter(s => s !== updatedPrimaryImg)]
            : cleanedUpdatedImages;
        const updated = {
            ...current,
            ...updatedData,
            image: updatedPrimaryImg,
            images: updatedImages,
            gallery: updatedImages,
            price: priceVal,
            price_usd: priceVal,
            price_lkr: updatedData.price_lkr !== undefined ? Number(updatedData.price_lkr) : Math.round(priceVal * 305),
            shippingCharge: finalShipUsd,
            shippingFee: finalShipUsd,
            shipping_fee_usd: finalShipUsd,
            ems_extra_usd: finalEmsExtra,
            emsShippingExtraUsd: finalEmsExtra,
            dhl_shipping_usd: finalDhlUsd,
            dhlShippingCharge: finalDhlUsd,
            dhlShippingFee: finalDhlUsd,
            dhl_extra_usd: finalDhlExtra,
            dhlShippingExtraUsd: finalDhlExtra,
            dhl_enabled: finalDhlEnabled,
            dhlEnabled: finalDhlEnabled,
            shipping_lkr: finalShipLkr,
            shippingCharge_lkr: finalShipLkr,
            shipping_extra_lkr: finalExtraShipLkr,
            shippingExtraLkr: finalExtraShipLkr,
            donationPercent: donationPercent,
            donationCause: donationCause,
            elevation: elevation,
            headline: updatedData.headline !== undefined ? updatedData.headline : (current.headline || 'Smooth & Naturally Sweet • Delicate Floral Notes • Gentle Honey-Like Aroma • Distinctive Citrus Finish.'),
            about: updatedData.about !== undefined ? updatedData.about : (current.about || current.desc || current.description || ''),
            origin: updatedData.origin !== undefined ? updatedData.origin : (current.origin || ''),
            caffeine: updatedData.caffeine !== undefined ? updatedData.caffeine : (current.caffeine || ''),
            preparation: updatedData.preparation !== undefined ? updatedData.preparation : (current.preparation || ''),
            benefits: updatedData.benefits !== undefined ? updatedData.benefits : (current.benefits || ''),
            description: updatedData.desc !== undefined ? updatedData.desc : (updatedData.description !== undefined ? updatedData.description : current.description),
            flavorProfile: flavorProfile,
            tastingNotes: tastingNotes,
            flavor_notes: tastingNotes,
            tastingAroma: tastingAroma,
            tastingStrength: tastingStrength,
            tastingFinish: tastingFinish,
            sensoryRadar: sensoryRadar,
            steepSeconds: steepSeconds,
            infusions: updatedData.infusions || current.infusions || [
                { round: 1, seconds: steepSeconds, label: "1st Infusion (Aroma & Floral)" },
                { round: 2, seconds: steepSeconds + 30, label: "2nd Infusion (Body & Richness)" },
                { round: 3, seconds: steepSeconds + 90, label: "3rd Infusion (Sweet Mineral Finish)" }
            ],
            brewing_guide: {
                ...(current.brewing_guide || {}),
                temp: updatedData.steepTemp || current.steepTemp || '85°C',
                time: updatedData.steepTime || current.steepTime || '3-4 mins',
                steepSeconds: steepSeconds,
                sensoryRadar: sensoryRadar,
                flavorProfile: flavorProfile,
                tastingNotes: tastingNotes,
                tastingAroma: tastingAroma,
                tastingStrength: tastingStrength,
                tastingFinish: tastingFinish,
                donationPercent: donationPercent,
                donationCause: donationCause,
                shippingCharge: finalShipUsd,
                shipping_fee_usd: finalShipUsd,
                ems_extra_usd: finalEmsExtra,
                dhl_shipping_usd: finalDhlUsd,
                dhl_extra_usd: finalDhlExtra,
                dhl_enabled: finalDhlEnabled,
                shipping_lkr: finalShipLkr,
                shipping_extra_lkr: finalExtraShipLkr,
                images: updatedImages
            }
        };

        this.state.products[idx] = updated;
        this.saveDonationConfig(productId, donationPercent, donationCause);
        this.saveShippingConfig(productId, finalShipUsd, finalShipLkr, { emsExtraUsd: finalEmsExtra, dhlUsd: finalDhlUsd, dhlExtraUsd: finalDhlExtra, dhlEnabled: finalDhlEnabled, shippingExtraLkr: finalExtraShipLkr });
        this.saveState();
        this.getCart();

        this._trackProductWrite(() => {
            if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.updateProduct === 'function') {
                return TeaFactoryAPI.updateProduct(productId, updated);
            }
            return Promise.resolve({ success: true });
        });

        return updated;
    }

    deleteProduct(productId) {
        if (!this.state.products) return false;
        this.state.products = this.state.products.filter(p => String(p.id) !== String(productId));
        this.saveState();

        this._trackProductWrite(() => {
            if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.deleteProduct === 'function') {
                return TeaFactoryAPI.deleteProduct(productId);
            }
            return Promise.resolve({ success: true });
        });

        return true;
    }



    // Add new Announcement & notify all customers/subscribers
    addAnnouncement(announcement) {
        const id = 'ann-' + Date.now().toString(36);
        const newAnn = {
            id,
            title: announcement.title,
            date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
            content: announcement.content,
            tag: announcement.tag || "Update",
            premium: !!announcement.premium,
            image: announcement.image || "images/luxury_tea_announcement.jpg",
            createdAt: Date.now()
        };
        this.state.announcements.unshift(newAnn);
        
        // Notify all registered customers, subscribers, and leads
        const notifiedCount = this.notifyCustomersOfAnnouncement(newAnn);
        this.saveState();

        if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.createAnnouncement === 'function') {
            TeaFactoryAPI.createAnnouncement({
                id,
                tag: newAnn.tag,
                title: newAnn.title,
                heading: newAnn.title,
                content: newAnn.content,
                image: newAnn.image,
                premium: newAnn.premium
            }).catch(e => console.warn('Turso sync notice:', e));
        }

        // Broadcast to local tab and across open browser tabs
        try {
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('tea_new_announcement', { 
                    detail: { announcement: newAnn, notifiedCount } 
                }));
                localStorage.setItem('tea_announcement_broadcast', JSON.stringify({ 
                    announcement: newAnn, 
                    notifiedCount,
                    timestamp: Date.now() 
                }));
                if ('BroadcastChannel' in window) {
                    const bc = new BroadcastChannel('rock_one_tea_events');
                    bc.postMessage({ type: 'NEW_ANNOUNCEMENT', announcement: newAnn, notifiedCount });
                    bc.close();
                }
            }
        } catch (e) {
            console.warn('Announcement broadcast notification warning:', e);
        }

        return { ...newAnn, notifiedCount };
    }

    // Customer Notification System: Broadcast new bulletin to all customer emails
    notifyCustomersOfAnnouncement(ann) {
        if (!this.state.emailLogs) this.state.emailLogs = [];

        // Collect all distinct customer emails and names across orders, bookings, and inquiries
        const recipientMap = new Map();

        // 1. From Bookings
        if (Array.isArray(this.state.bookings)) {
            this.state.bookings.forEach(b => {
                if (b.email && b.email.includes('@')) {
                    const cleanEmail = b.email.trim().toLowerCase();
                    if (!recipientMap.has(cleanEmail)) {
                        recipientMap.set(cleanEmail, b.customerName || b.name || 'Valued Connoisseur');
                    }
                }
            });
        }

        // 2. From Orders
        if (Array.isArray(this.state.orders)) {
            this.state.orders.forEach(o => {
                if (o.email && o.email.includes('@')) {
                    const cleanEmail = o.email.trim().toLowerCase();
                    if (!recipientMap.has(cleanEmail)) {
                        recipientMap.set(cleanEmail, o.customerName || 'Esteemed Patron');
                    }
                }
            });
        }

        // 3. From Inquiries
        if (Array.isArray(this.state.inquiries)) {
            this.state.inquiries.forEach(inq => {
                if (inq.email && inq.email.includes('@')) {
                    const cleanEmail = inq.email.trim().toLowerCase();
                    if (!recipientMap.has(cleanEmail)) {
                        recipientMap.set(cleanEmail, inq.name || 'Estate Guest');
                    }
                }
            });
        }

        // 4. Default VIP Subscribers List
        const defaultSubscribers = [
            { email: 'guest.collector@rockonewildtea.com', name: 'Artisanal Tea Collector' },
            { email: 'connoisseur@ceylontea.org', name: 'Ceylon Tea Connoisseur' },
            { email: 'vip.member@artisantreasures.lk', name: 'Estate Circle Member' }
        ];

        defaultSubscribers.forEach(sub => {
            const cleanEmail = sub.email.toLowerCase();
            if (!recipientMap.has(cleanEmail)) {
                recipientMap.set(cleanEmail, sub.name);
            }
        });

        // Generate and log mock email notification for each recipient
        let count = 0;
        recipientMap.forEach((customerName, email) => {
            this.logMockAnnouncementEmail(ann, email, customerName);
            count++;
        });

        return count;
    }

    // Log announcement broadcast email
    logMockAnnouncementEmail(ann, recipientEmail, customerName = 'Valued Connoisseur') {
        if (!this.state.emailLogs) this.state.emailLogs = [];

        const emailContent = `
To: ${recipientEmail}
Subject: 📢 New Estate Bulletin: ${ann.title} - Rock One Wild Tea (Pvt) Limited

Dear ${customerName},

We are pleased to share an official estate bulletin and harvest update from Rock One Wild Tea (Pvt) Limited:

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📰 [${(ann.tag || 'UPDATE').toUpperCase()}] ${ann.title}
📅 Date: ${ann.date}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${ann.content}

${ann.premium ? '✨ This is an Exclusive Connoisseur Edition bulletin reserved for our estate patrons.\n' : ''}
To explore our complete collection of single-estate handcrafted orthodox teas, reserve bespoke gift boxes, or book an immersive private estate tour, visit our boutique portal:
https://rockonewildtea.com

Hand made with Care, Crafted from Ceylon.

Warm regards,
Rock One Wild Tea (Pvt) Limited
Family Tea Garden & Boutique Factory
Uva Medium Region, Sri Lanka
Direct Hotline: +94 76 789 7817 | WhatsApp: +94 77 320 9950
`.trim();

        this.state.emailLogs.unshift({
            id: `EMAIL-ANN-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`,
            date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
            to: recipientEmail,
            subject: `📢 Bulletin Broadcast: ${ann.title}`,
            body: emailContent,
            type: 'bulletin_broadcast'
        });
    }

    // Get unread announcements count for floating badge
    getUnreadAnnouncementsCount() {
        const announcements = this.getAnnouncements();
        if (!announcements || announcements.length === 0) return 0;

        try {
            if (typeof window === 'undefined' || !window.localStorage) return 0;
            const lastReadTime = parseInt(localStorage.getItem('tea_last_read_announcements_time') || '0', 10);
            const lastReadId = localStorage.getItem('tea_last_read_announcement_id');

            if (!lastReadTime && !lastReadId) {
                // First time user: show 1 or total active bulletins count
                return Math.min(announcements.length, 2);
            }

            if (lastReadId) {
                const readIndex = announcements.findIndex(a => String(a.id) === String(lastReadId));
                if (readIndex > 0) return readIndex; // announcements before the read one are new
                if (readIndex === 0) return 0; // latest announcement has been read
            }

            if (lastReadTime > 0) {
                const unreadCount = announcements.filter(a => {
                    const itemTime = a.createdAt || 0;
                    return itemTime > lastReadTime;
                }).length;
                return unreadCount;
            }
        } catch (e) {
            console.warn('Error computing unread announcements count:', e);
        }

        return 0;
    }

    // Mark all announcements as read
    markAnnouncementsAsRead() {
        try {
            if (typeof window === 'undefined' || !window.localStorage) return;
            const announcements = this.getAnnouncements();
            localStorage.setItem('tea_last_read_announcements_time', Date.now().toString());
            if (announcements.length > 0) {
                localStorage.setItem('tea_last_read_announcement_id', String(announcements[0].id));
            }
            window.dispatchEvent(new CustomEvent('tea_announcements_read'));
        } catch (e) {
            console.warn('Error marking announcements as read:', e);
        }
    }

    // Delete Announcement
    deleteAnnouncement(id) {
        this.state.announcements = this.state.announcements.filter(a => String(a.id) !== String(id));
        this.saveState();

        if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.deleteAnnouncement === 'function') {
            TeaFactoryAPI.deleteAnnouncement(id).catch(e => console.warn('Turso sync notice:', e));
        }
    }

    // Logging simulated emails
    logMockEmail(booking) {
        const emailContent = `
To: ${booking.email}
Subject: Gift Box Enquiry Received - ${booking.boxName} (${booking.seasonName})

Dear ${booking.customerName},

Thank you for your interest in Rock One Wild Tea. We have received your enquiry regarding:
Product: ${booking.boxName} (Series ${booking.seriesNumber} - ${booking.seasonName})
Enquiry Date: ${booking.bookingDate}
Requested Delivery Date: ${booking.preferredDate || "Not Specified"}

Your Message:
"${booking.message || 'No message provided.'}"

Our concierge team will review your request and get in touch with you via your preferred channel (${booking.socialChannel || 'WhatsApp'}) shortly to confirm final details and availability.

Warm regards,
The Concierge Desk
Rock One Wild Tea
        `.trim();

        this.state.emailLogs.unshift({
            id: `EMAIL-${Date.now().toString().slice(-6)}`,
            timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            to: booking.email,
            subject: `Gift Box Enquiry Received - ${booking.boxName}`,
            body: emailContent
        });
    }

    logMockTourEmail(tourBooking) {
        const emailContent = `
To: ${tourBooking.email}
Subject: Factory Tour Reservation Confirmed - Rock One Wild Tea

Dear ${tourBooking.customerName},

Your booking for an exclusive factory tour has been confirmed.

Tour Package: ${tourBooking.packageName}
Time Slot: ${tourBooking.timeSlot}
Total Guests: ${tourBooking.guests}
Deposit Received: $${tourBooking.depositPaid.toFixed(2)} USD (Secured via Gate Pass Deposit)

We recommend arriving 10 minutes prior to your slot at our grand heritage estate welcome lodge. Please present this confirmation email upon arrival.

We look forward to hosting you in our clouds of green.

With warm regards,
Rock One Wild Tea Tour Coordinators
        `.trim();

        this.state.emailLogs.unshift({
            id: `EMAIL-TOUR-${Date.now().toString().slice(-6)}`,
            timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            to: tourBooking.email,
            subject: `Factory Tour Booking Confirmed - ${tourBooking.timeSlot}`,
            body: emailContent
        });
    }

    // Standard Product Booking Method
    bookProduct(productId, customerData) {
        const product = this.state.products.find(p => p.id === productId);
        if (!product) return { success: false, message: "Product not found" };

        const dateNow = new Date();
        const options = { year: 'numeric', month: 'long', day: 'numeric' };
        const qty = Math.max(1, parseInt(customerData.quantity, 10) || 1);
        const shipMethod = String(customerData.shippingMethod || (customerData.paymentMethod === 'cod' ? 'cod' : 'ems_express')).toLowerCase();
        const isDhl = shipMethod === 'dhl_express';
        const dispatchCourier = isDhl ? 'DHL Express Worldwide' : 'SL Post EMS';

        // Calculate Expected Delivery Range
        const deliveryStart = new Date();
        deliveryStart.setDate(dateNow.getDate() + (isDhl ? 2 : 3));
        const deliveryEnd = new Date();
        deliveryEnd.setDate(dateNow.getDate() + (isDhl ? 4 : 7));
        const deliveryRange = `${deliveryStart.toLocaleDateString('en-US', options)} - ${deliveryEnd.toLocaleDateString('en-US', options)}`;

        const unitPrice = Number(product.price) || 0;
        const subtotalUSD = customerData.subtotal !== undefined ? Number(customerData.subtotal) : Number((unitPrice * qty).toFixed(2));
        const discountUSD = customerData.discount !== undefined ? Number(customerData.discount) : 0;
        const country = customerData.country || (typeof window !== 'undefined' ? (window.lastSelectedCheckoutCountry || 'Sri Lanka') : 'Sri Lanka');
        const prodRates = (typeof window !== 'undefined' && window.calculateProductShippingRates)
            ? window.calculateProductShippingRates(product, qty)
            : null;
        const isLK = !country || country === 'Sri Lanka' || country.toLowerCase().includes('sri lanka');
        const computedShipUsd = prodRates
            ? (isLK ? prodRates.localUsd : (isDhl && prodRates.dhlEnabled ? prodRates.dhlUsd : prodRates.emsUsd))
            : 0;
        const shippingUSD = customerData.shippingFee !== undefined ? Number(customerData.shippingFee) : computedShipUsd;
        const totalUSD = customerData.price !== undefined ? Number(customerData.price) : Number(Math.max(0, subtotalUSD - discountUSD + shippingUSD).toFixed(2));

        const bookingId = customerData.id || `PRD-${product.id}-${Date.now().toString().slice(-4)}`;
        const isPendingCard = Boolean(customerData.pendingCard);

        const newBooking = {
            id: bookingId,
            type: 'product',
            productId: product.id,
            productName: product.name,
            weight: product.weight,
            quantity: qty,
            unitPrice: unitPrice,
            subtotal: subtotalUSD,
            discount: discountUSD,
            shippingFee: shippingUSD,
            price: totalUSD,
            shippingMethod: shipMethod,
            dispatchCourier: dispatchCourier,
            country: country,
            address: customerData.address || '',
            city: customerData.city || '',
            customerName: customerData.name,
            email: customerData.email,
            phone: customerData.phone,
            bookingDate: dateNow.toLocaleDateString('en-US', { ...options, hour: '2-digit', minute: '2-digit' }),
            deliveryRange: deliveryRange,
            preferredDate: customerData.preferredDate || "",
            giftPackaging: !!customerData.giftPackaging,
            giftMessage: customerData.giftMessage || "",
            waxSealColor: customerData.waxSealColor || "Imperial Gold",
            monogramInitials: customerData.monogramInitials || "",
            currency: customerData.currency || this.getActiveCurrency(),
            formattedPrice: customerData.formattedPrice || this.formatCurrency(totalUSD),
            formattedShipping: customerData.formattedShipping || (shippingUSD > 0 ? this.formatCurrency(shippingUSD) : 'Complimentary'),
            status: isPendingCard ? "Order Created" : (customerData.slipImage ? "Pending Verification" : (customerData.status || "Awaiting Payment")),
            paymentStatus: isPendingCard ? "pending_card" : (customerData.paymentStatus || ""),
            socialChannel: customerData.socialChannel || "WhatsApp",
            paymentMethod: customerData.paymentMethod || "bank",
            slipImage: customerData.slipImage || "",
            termsVersion: customerData.termsVersion || "2026-12-17",
            termsAcceptedAt: customerData.termsAcceptedAt || dateNow.toISOString()
        };

        // Add to global bookings list
        this.state.bookings.unshift(newBooking);

        // Generate Automated Email Notification Log only when not waiting on card authorization
        if (!isPendingCard) {
            this.logMockProductEmail(newBooking);
        }

        // Save order ID to device memory so it appears in My Orders
        this.saveRecentOrderId(bookingId);

        this.saveState();
        return { success: true, booking: newBooking };
    }

    logMockProductEmail(booking) {
        const emailContent = `
To: ${booking.email}
Subject: Order Confirmed - ${booking.productName} - Rock One Wild Tea

Dear ${booking.customerName},

Thank you for choosing Rock One Wild Tea. We are pleased to confirm your order of:
Product: ${booking.productName} (${booking.weight} Tin)
Unit Value: $${booking.price.toFixed(2)} USD (Direct Invoice Billing)

Expected Handcrafted Delivery Range:
${booking.deliveryRange}

A tea sommelier from our concierge team will reach out to you via ${booking.socialChannel} to coordinate bank transfer proof and shipment processing.

With warm regards,
Rock One Wild Tea Concierge Team
        `.trim();

        this.state.emailLogs.unshift({
            id: `EMAIL-${Date.now().toString().slice(-6)}`,
            timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            to: booking.email,
            subject: `Order Confirmed - ${booking.productName}`,
            body: emailContent
        });
    }

    logMockInquiryEmail(inquiry) {
        const emailContent = `
To: ${inquiry.email}
Cc: rockonewild@gmail.com
Subject: Private Reserve Club Allocation Dossier [${inquiry.id}] - Rock One Wild Tea

Dear ${inquiry.fullName},

Thank you for your distinguished application to the Rock One Wild Tea Private Reserve Club.

Inquiry Reference: ${inquiry.id}
Date Registered: ${inquiry.date}
Organization / Cellar: ${inquiry.organization}
Country & Region: ${inquiry.country}
Phone / WhatsApp: ${inquiry.phone}
Preferred Channel: ${inquiry.contactMethod}

Registered Harvest & Reserve Interests:
${inquiry.interests.map(i => `• ${i}`).join('\n')}

Selected Volume & Allocation Tier:
${inquiry.volumeTier}

Special Request / Bespoke Notes:
"${inquiry.notes || 'None specified'}"

Our Master Tea Sommelier & Private Ledger Registrar will review your request and connect with you via ${inquiry.contactMethod} within 24 hours to finalize your allocation certificate.

With distinguished regards,
Rock One Wild Tea Estate Sanctuary
Gannilawaththa, Wellawela, Ettampitiya 90140, Sri Lanka
Direct Desk: +94 76 789 7817 (Voice) | +94 77 320 9950 (WhatsApp) | rockonewild@gmail.com
        `.trim();

        this.state.emailLogs.unshift({
            id: `EMAIL-INQ-${Date.now().toString().slice(-6)}`,
            timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            to: `${inquiry.email}, rockonewild@gmail.com`,
            subject: `Private Reserve Inquiry Dossier [${inquiry.id}]`,
            body: emailContent
        });
    }

    // ── Cart & Multi-Item Basket Operations ──
    getCart() {
        if (!this.state.cart || !Array.isArray(this.state.cart)) {
            this.state.cart = [];
        }
        const liveProducts = this.getProducts();
        let changed = false;
        this.state.cart.forEach(ci => {
            if (!ci) return;
            if (ci.id === 'prod-rock-one-black-tea' || ci.name === 'ROCK ONE WILD – PREMIUM BLACK TEA') {
                if (ci.name === 'ROCK ONE WILD – PREMIUM BLACK TEA') {
                    ci.name = 'ROCK ONE WILD TEA – PREMIUM BLACK TEA';
                    changed = true;
                }
                if (!ci.image || ci.image === 'images/products/rock_one_black_tea_4.jpg') {
                    ci.image = 'images/products/rock_one_black_tea_7.jpg';
                    changed = true;
                }
            }
            const matched = liveProducts.find(p => p && String(p.id) === String(ci.id));
            if (matched) {
                const liveCoverImg = String(matched.image || matched.image_url || (Array.isArray(matched.images) && matched.images[0]) || '').trim();
                if (liveCoverImg && ci.image !== liveCoverImg) {
                    ci.image = liveCoverImg;
                    changed = true;
                }
                const livePct = Number(matched.donationPercent ?? 5);
                const liveCause = matched.donationCause || 'Cancer Hospital, Sri Lanka';
                if (ci.donationPercent !== livePct) {
                    ci.donationPercent = livePct;
                    changed = true;
                }
                if (ci.donationCause !== liveCause) {
                    ci.donationCause = liveCause;
                    changed = true;
                }
                const livePrice = Number(matched.price ?? ci.price ?? 0);
                if (!isNaN(livePrice) && livePrice > 0 && ci.price !== livePrice) {
                    ci.price = livePrice;
                    changed = true;
                }
                const liveShipUsd = matched.shipping_fee_usd !== undefined ? Number(matched.shipping_fee_usd) : (matched.shippingCharge !== undefined ? Number(matched.shippingCharge) : 19.0);
                const liveShipLkr = matched.shipping_lkr !== undefined ? Number(matched.shipping_lkr) : (matched.shippingCharge_lkr !== undefined ? Number(matched.shippingCharge_lkr) : 500);
                const liveEmsExtra = matched.ems_extra_usd !== undefined ? Number(matched.ems_extra_usd) : 0;
                const liveDhlUsd = matched.dhl_shipping_usd !== undefined ? Number(matched.dhl_shipping_usd) : 45.0;
                const liveDhlExtra = matched.dhl_extra_usd !== undefined ? Number(matched.dhl_extra_usd) : 0;
                const liveDhlEnabled = matched.dhl_enabled !== undefined ? Boolean(matched.dhl_enabled) : true;
                const liveExtraLkr = matched.shipping_extra_lkr !== undefined ? Number(matched.shipping_extra_lkr) : 0;
                if (ci.shippingCharge !== liveShipUsd || ci.shipping_fee_usd !== liveShipUsd) {
                    ci.shippingCharge = liveShipUsd;
                    ci.shippingFee = liveShipUsd;
                    ci.shipping_fee_usd = liveShipUsd;
                    changed = true;
                }
                if (ci.shipping_lkr !== liveShipLkr || ci.shippingCharge_lkr !== liveShipLkr) {
                    ci.shipping_lkr = liveShipLkr;
                    ci.shippingCharge_lkr = liveShipLkr;
                    changed = true;
                }
                if (ci.ems_extra_usd !== liveEmsExtra || ci.dhl_shipping_usd !== liveDhlUsd || ci.dhl_extra_usd !== liveDhlExtra || ci.dhl_enabled !== liveDhlEnabled || ci.shipping_extra_lkr !== liveExtraLkr) {
                    ci.ems_extra_usd = liveEmsExtra;
                    ci.dhl_shipping_usd = liveDhlUsd;
                    ci.dhlShippingCharge = liveDhlUsd;
                    ci.dhl_extra_usd = liveDhlExtra;
                    ci.dhl_enabled = liveDhlEnabled;
                    ci.shipping_extra_lkr = liveExtraLkr;
                    changed = true;
                }
            } else {
                if (ci.donationPercent === undefined || ci.donationPercent === null) {
                    ci.donationPercent = 5;
                    changed = true;
                }
                if (!ci.donationCause) {
                    ci.donationCause = 'Cancer Hospital, Sri Lanka';
                    changed = true;
                }
                if (ci.shipping_lkr === undefined || ci.shipping_lkr === null) {
                    ci.shipping_lkr = 500;
                    ci.shippingCharge_lkr = 500;
                    changed = true;
                }
                if (ci.shippingCharge === undefined || ci.shippingCharge === null) {
                    ci.shippingCharge = 19.0;
                    ci.shippingFee = 19.0;
                    ci.shipping_fee_usd = 19.0;
                    changed = true;
                }
            }
        });
        if (changed) this.saveState();
        return this.state.cart;
    }

    getCartDonationSummary() {
        const cart = this.getCart();
        let totalDonationUSD = 0;
        let primaryCause = 'Cancer Hospital, Sri Lanka';
        const pcts = new Set();

        cart.forEach(item => {
            if (!item) return;
            const pct = Number(item.donationPercent !== undefined && item.donationPercent !== null ? item.donationPercent : 5) || 0;
            const lineUsd = (parseFloat(item.price) || 0) * (item.quantity || 1);
            if (pct > 0 && lineUsd > 0) {
                totalDonationUSD += lineUsd * (pct / 100);
                pcts.add(pct);
                if (item.donationCause) primaryCause = item.donationCause;
            }
        });

        totalDonationUSD = Number(totalDonationUSD.toFixed(2));
        const totalDonationLKR = Math.round(totalDonationUSD * 305);
        const pctArr = Array.from(pcts);
        const percentLabel = pctArr.length === 1 ? `${pctArr[0]}%` : (pctArr.length > 1 ? `${Math.min(...pctArr)}%–${Math.max(...pctArr)}%` : '0%');
        return {
            hasDonation: totalDonationUSD > 0,
            totalDonationUSD,
            totalDonationLKR,
            primaryCause,
            percentLabel
        };
    }

    addToCart(itemData, quantity = 1, giftOptions = null) {
        if (!this.state.cart) this.state.cart = [];
        quantity = Math.max(1, parseInt(quantity) || 1);

        // Check if item has custom gift options (monogram, wax seal, custom message)
        const hasCustomGifting = giftOptions && giftOptions.giftPackaging;
        const customKey = hasCustomGifting 
            ? `${itemData.id}_${giftOptions.waxSealColor || 'Gold'}_${giftOptions.monogramInitials || ''}_${giftOptions.giftMessage || ''}`
            : `${itemData.id}_standard`;

        const existingIdx = this.state.cart.findIndex(ci => ci.cartKey === customKey);
        const itemDonationPct = itemData.donationPercent !== undefined && itemData.donationPercent !== null ? Number(itemData.donationPercent) : 5;
        const itemDonationCause = itemData.donationCause || 'Cancer Hospital, Sri Lanka';
        const rawItemShipUsd = itemData.shipping_fee_usd !== undefined ? itemData.shipping_fee_usd : (itemData.shippingCharge !== undefined ? itemData.shippingCharge : itemData.shippingFee);
        const rawItemShipLkr = itemData.shipping_lkr !== undefined ? itemData.shipping_lkr : itemData.shippingCharge_lkr;
        const itemShipUsd = (rawItemShipUsd !== undefined && rawItemShipUsd !== null && !isNaN(Number(rawItemShipUsd))) ? Math.max(0, Number(rawItemShipUsd)) : 19.0;
        const itemShipLkr = (rawItemShipLkr !== undefined && rawItemShipLkr !== null && !isNaN(Number(rawItemShipLkr))) ? Math.max(0, Math.round(Number(rawItemShipLkr))) : 500;
        const itemEmsExtraUsd = (itemData.ems_extra_usd !== undefined && !isNaN(Number(itemData.ems_extra_usd))) ? Math.max(0, Number(itemData.ems_extra_usd)) : 0;
        const rawItemDhlUsd = itemData.dhl_shipping_usd !== undefined ? itemData.dhl_shipping_usd : itemData.dhlShippingCharge;
        const itemDhlUsd = (rawItemDhlUsd !== undefined && rawItemDhlUsd !== null && !isNaN(Number(rawItemDhlUsd))) ? Math.max(0, Number(rawItemDhlUsd)) : 45.0;
        const itemDhlExtraUsd = (itemData.dhl_extra_usd !== undefined && !isNaN(Number(itemData.dhl_extra_usd))) ? Math.max(0, Number(itemData.dhl_extra_usd)) : 0;
        const itemDhlEnabled = itemData.dhl_enabled !== undefined ? Boolean(itemData.dhl_enabled) : true;
        const itemExtraLkr = (itemData.shipping_extra_lkr !== undefined && !isNaN(Number(itemData.shipping_extra_lkr))) ? Math.max(0, Math.round(Number(itemData.shipping_extra_lkr))) : 0;

        if (existingIdx !== -1) {
            this.state.cart[existingIdx].quantity += quantity;
            if (itemData.name) this.state.cart[existingIdx].name = itemData.name;
            if (itemData.image) this.state.cart[existingIdx].image = itemData.image;
            this.state.cart[existingIdx].donationPercent = isNaN(itemDonationPct) ? 5 : itemDonationPct;
            this.state.cart[existingIdx].donationCause = itemDonationCause;
            this.state.cart[existingIdx].shippingCharge = itemShipUsd;
            this.state.cart[existingIdx].shippingFee = itemShipUsd;
            this.state.cart[existingIdx].shipping_fee_usd = itemShipUsd;
            this.state.cart[existingIdx].shipping_lkr = itemShipLkr;
            this.state.cart[existingIdx].shippingCharge_lkr = itemShipLkr;
            this.state.cart[existingIdx].ems_extra_usd = itemEmsExtraUsd;
            this.state.cart[existingIdx].dhl_shipping_usd = itemDhlUsd;
            this.state.cart[existingIdx].dhlShippingCharge = itemDhlUsd;
            this.state.cart[existingIdx].dhl_extra_usd = itemDhlExtraUsd;
            this.state.cart[existingIdx].dhl_enabled = itemDhlEnabled;
            this.state.cart[existingIdx].shipping_extra_lkr = itemExtraLkr;
        } else {
            const cartItem = {
                cartKey: customKey,
                cartId: 'CART_ITEM_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
                id: itemData.id,
                name: itemData.name,
                category: itemData.category || 'Tea Reserve',
                price: parseFloat(itemData.price) || 0,
                weight: itemData.weight || '100g Tin',
                image: itemData.image || 'images/Product.jpeg',
                type: itemData.type || 'product', // 'product' or 'box'
                leafGrade: itemData.leafGrade || '',
                donationPercent: isNaN(itemDonationPct) ? 5 : itemDonationPct,
                donationCause: itemDonationCause,
                shippingCharge: itemShipUsd,
                shippingFee: itemShipUsd,
                shipping_fee_usd: itemShipUsd,
                shipping_lkr: itemShipLkr,
                shippingCharge_lkr: itemShipLkr,
                ems_extra_usd: itemEmsExtraUsd,
                dhl_shipping_usd: itemDhlUsd,
                dhlShippingCharge: itemDhlUsd,
                dhl_extra_usd: itemDhlExtraUsd,
                dhl_enabled: itemDhlEnabled,
                shipping_extra_lkr: itemExtraLkr,
                quantity: quantity,
                giftOptions: hasCustomGifting ? {
                    giftPackaging: true,
                    waxSealColor: giftOptions.waxSealColor || 'Imperial Gold',
                    monogramInitials: giftOptions.monogramInitials || '',
                    giftMessage: giftOptions.giftMessage || ''
                } : null
            };
            this.state.cart.push(cartItem);
        }

        this.saveState();
        return { success: true, cart: this.state.cart, totalCount: this.getCartTotalCount() };
    }

    updateCartQuantity(cartKeyOrId, quantity) {
        if (!this.state.cart) return { success: false };
        const idx = this.state.cart.findIndex(ci => ci.cartId === cartKeyOrId || ci.cartKey === cartKeyOrId);
        if (idx === -1) return { success: false };

        quantity = parseInt(quantity);
        if (quantity <= 0) {
            this.state.cart.splice(idx, 1);
        } else {
            this.state.cart[idx].quantity = quantity;
        }

        this.saveState();
        return { success: true, cart: this.state.cart, totalCount: this.getCartTotalCount(), subtotal: this.getCartSubtotal() };
    }

    removeFromCart(cartKeyOrId) {
        if (!this.state.cart) return false;
        this.state.cart = this.state.cart.filter(ci => ci.cartId !== cartKeyOrId && ci.cartKey !== cartKeyOrId);
        this.saveState();
        return true;
    }

    clearCart() {
        this.state.cart = [];
        this.saveState();
        return true;
    }

    getCartSubtotal() {
        if (!this.state.cart || !Array.isArray(this.state.cart)) return 0;
        return this.state.cart.reduce((sum, item) => sum + ((parseFloat(item.price) || 0) * (item.quantity || 1)), 0);
    }

    getCartShippingInfo(country = null, shippingMethod = null) {
        if (!this.state.cart || !Array.isArray(this.state.cart) || this.state.cart.length === 0) {
            return { isDomestic: true, method: 'ems_express', courierLabel: 'SL Post EMS', lkr: 0, usd: 0, emsUsd: 0, emsLkr: 0, dhlUsd: 0, dhlLkr: 0, dhlAvailable: false };
        }
        const activeCountry = country || (typeof window !== 'undefined' ? (window.lastSelectedCheckoutCountry || 'Sri Lanka') : 'Sri Lanka');
        const isDomestic = !activeCountry || activeCountry === 'Sri Lanka' || activeCountry.toLowerCase().includes('sri lanka');
        const requestedMethod = String(shippingMethod || (typeof window !== 'undefined' ? window.lastSelectedCartShippingMethod : '') || 'ems_express').toLowerCase();
        const liveProducts = this.getProducts() || [];

        const calcConsolidated = (entries, baseKey, extraKey) => {
            if (!entries || entries.length === 0) return 0;
            const sorted = [...entries].sort((a, b) => (b[baseKey] - a[baseKey]));
            const lead = sorted[0];
            let total = lead[baseKey] + Math.max(0, lead.qty - 1) * (lead[extraKey] || 0);
            for (let i = 1; i < sorted.length; i++) {
                total += sorted[i].qty * (sorted[i][extraKey] || 0);
            }
            return total;
        };

        const enriched = this.state.cart.filter(Boolean).map(item => {
            const matched = liveProducts.find(p => p && String(p.id) === String(item.id));
            const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
            const rates = (typeof window !== 'undefined' && window.calculateProductShippingRates)
                ? window.calculateProductShippingRates(matched || item, qty)
                : {
                    baseLkr: Number(matched?.shipping_lkr ?? item.shipping_lkr ?? 500) || 500,
                    extraLkr: Number(matched?.shipping_extra_lkr ?? item.shipping_extra_lkr ?? 0) || 0,
                    baseEms: Number(matched?.shipping_fee_usd ?? item.shipping_fee_usd ?? item.shippingCharge ?? 19.0) || 0,
                    extraEms: Number(matched?.ems_extra_usd ?? item.ems_extra_usd ?? 0) || 0,
                    baseDhl: Number(matched?.dhl_shipping_usd ?? item.dhl_shipping_usd ?? 45.0) || 45.0,
                    extraDhl: Number(matched?.dhl_extra_usd ?? item.dhl_extra_usd ?? 0) || 0,
                    dhlEnabled: (matched?.dhl_enabled ?? item.dhl_enabled) !== undefined ? Boolean(matched?.dhl_enabled ?? item.dhl_enabled) : true
                };
            return { qty, ...rates };
        });

        if (isDomestic) {
            const finalLkr = Math.round(calcConsolidated(enriched, 'baseLkr', 'extraLkr'));
            const finalUsd = Number((finalLkr / 305).toFixed(4));
            return {
                isDomestic: true,
                method: requestedMethod === 'cod' ? 'cod' : 'ems_express',
                courierLabel: 'SL Post EMS',
                lkr: finalLkr,
                usd: finalUsd,
                emsUsd: finalUsd,
                emsLkr: finalLkr,
                dhlUsd: 0,
                dhlLkr: 0,
                dhlAvailable: false
            };
        }

        const emsUsd = Number(calcConsolidated(enriched, 'baseEms', 'extraEms').toFixed(2));
        const emsLkr = Math.round(emsUsd * 305);
        const dhlAvailable = enriched.length > 0 && enriched.every(e => e.dhlEnabled);
        const dhlUsd = dhlAvailable ? Number(calcConsolidated(enriched, 'baseDhl', 'extraDhl').toFixed(2)) : 0;
        const dhlLkr = Math.round(dhlUsd * 305);

        const activeMethod = (requestedMethod === 'dhl_express' && dhlAvailable) ? 'dhl_express' : 'ems_express';
        const activeUsd = activeMethod === 'dhl_express' ? dhlUsd : emsUsd;
        const activeLkr = activeMethod === 'dhl_express' ? dhlLkr : emsLkr;

        return {
            isDomestic: false,
            method: activeMethod,
            courierLabel: activeMethod === 'dhl_express' ? 'DHL Express Worldwide' : 'SL Post EMS',
            lkr: activeLkr,
            usd: activeUsd,
            emsUsd,
            emsLkr,
            dhlUsd,
            dhlLkr,
            dhlAvailable
        };
    }

    getCartShippingTotal(country = null, shippingMethod = null) {
        return this.getCartShippingInfo(country, shippingMethod).usd;
    }

    getCartGrandTotal(country = null) {
        return this.getCartSubtotal() + this.getCartShippingTotal(country);
    }

    getCartTotalCount() {
        if (!this.state.cart || !Array.isArray(this.state.cart)) return 0;
        return this.state.cart.reduce((count, item) => count + (parseInt(item.quantity) || 1), 0);
    }

    checkoutCart(customerData, paymentMethod = 'bank', slipImage = '', preferredDate = '') {
        const cart = this.getCart();
        if (cart.length === 0) return { success: false, message: "Your reserve cart is empty." };

        const country = customerData.country || (typeof window !== 'undefined' ? (window.lastSelectedCheckoutCountry || 'Sri Lanka') : 'Sri Lanka');
        const isSriLankaDest = !country || country === 'Sri Lanka' || country.toLowerCase().includes('sri lanka');
        const subtotalUSD = this.getCartSubtotal();
        const requestedShipMethod = customerData.shippingMethod || (paymentMethod === 'cod' ? 'cod' : 'ems_express');
        const shipInfo = this.getCartShippingInfo ? this.getCartShippingInfo(country, requestedShipMethod) : { isDomestic: isSriLankaDest, lkr: 0, usd: this.getCartShippingTotal(country, requestedShipMethod) };
        const shippingUSD = shipInfo.usd;
        const totalUSD = subtotalUSD + shippingUSD;
        const dateNow = new Date();
        const options = { year: 'numeric', month: 'long', day: 'numeric' };
        const isDhlDelivery = !isSriLankaDest && shipInfo.method === 'dhl_express';

        const deliveryStart = new Date();
        deliveryStart.setDate(dateNow.getDate() + (isDhlDelivery ? 2 : 3));
        const deliveryEnd = new Date();
        deliveryEnd.setDate(dateNow.getDate() + (isDhlDelivery ? 4 : 7));
        const deliveryRange = `${deliveryStart.toLocaleDateString('en-US', options)} - ${deliveryEnd.toLocaleDateString('en-US', options)}`;

        const orderId = `ORD-CART-${Date.now().toString().slice(-6)}`;
        const activeCurr = customerData.currency || this.getActiveCurrency();
        const currRate = Number(customerData.currencyRate) || 1.0;
        const exactLkrTotal = Math.round(subtotalUSD * 305) + shipInfo.lkr;
        const convertedTotal = customerData.convertedTotal !== undefined
            ? customerData.convertedTotal
            : (isSriLankaDest ? exactLkrTotal : Math.round(totalUSD * currRate * 100) / 100);
        const formattedTotal = isSriLankaDest ? `Rs ${exactLkrTotal.toLocaleString()} LKR` : this.formatCurrency(totalUSD);
        const formattedSubtotal = isSriLankaDest ? `Rs ${Math.round(subtotalUSD * 305).toLocaleString()} LKR` : this.formatCurrency(subtotalUSD);
        const formattedShipping = isSriLankaDest
            ? (shipInfo.lkr > 0 ? `Rs ${shipInfo.lkr.toLocaleString()} LKR` : 'Complimentary')
            : (shippingUSD > 0 ? this.formatCurrency(shippingUSD) : 'Complimentary');

        const itemsBreakdown = cart.map(item => {
            const itemPrice = parseFloat(item.price) || 0;
            const itemShipping = Number(item.shippingCharge !== undefined ? item.shippingCharge : (item.shippingFee || 0)) || 0;
            const itemQty = item.quantity || 1;
            return {
                id: item.id,
                name: item.name,
                price: itemPrice,
                shippingCharge: itemShipping,
                shippingFee: itemShipping,
                formattedPrice: this.formatCurrency(itemPrice),
                formattedShipping: itemShipping > 0 ? this.formatCurrency(itemShipping) : 'Complimentary',
                quantity: itemQty,
                totalPrice: itemPrice * itemQty,
                totalShipping: itemShipping * itemQty,
                formattedTotalPrice: this.formatCurrency(itemPrice * itemQty),
                weight: item.weight,
                image: item.image,
                giftOptions: item.giftOptions
            };
        });

        const isCOD = paymentMethod === 'cod';
        const isPayPal = paymentMethod === 'paypal';
        const isCard = paymentMethod === 'card';

        // 1. Create order record in state.orders
        const newOrder = {
            id: orderId,
            boxName: `Multi-Item Reserve Batch (${cart.length} item${cart.length > 1 ? 's' : ''})`,
            items: itemsBreakdown,
            subtotal: subtotalUSD,
            shippingFee: shippingUSD,
            price: totalUSD,
            currency: activeCurr,
            currencyRate: currRate,
            convertedTotal: convertedTotal,
            formattedPrice: formattedTotal,
            formattedSubtotal: formattedSubtotal,
            formattedShipping: formattedShipping,
            customerName: customerData.name || `${customerData.firstName || ''} ${customerData.lastName || ''}`.trim() || 'Valued Collector',
            firstName: customerData.firstName || '',
            lastName: customerData.lastName || '',
            email: customerData.email,
            phone: customerData.phone || '',
            address: customerData.address || '',
            street: customerData.street || '',
            suite: customerData.suite || '',
            city: customerData.city || '',
            postalCode: customerData.postalCode || '',
            region: customerData.region || '',
            country: country,
            shippingMethod: isCOD ? 'cod' : (shipInfo.method || customerData.shippingMethod || 'ems_express'),
            dispatchCourier: isDhlDelivery ? 'DHL Express Worldwide' : 'SL Post EMS',
            preferredDate: preferredDate || customerData.preferredDate || '',
            createdAt: dateNow.toLocaleDateString('en-US', { ...options, hour: '2-digit', minute: '2-digit' }),
            deliveryRange: deliveryRange,
            paymentMethod: paymentMethod,
            paymentStatus: isCOD ? 'pending_cod' : (isPayPal ? 'Paid & Confirmed' : (isCard ? (customerData.pendingCard ? 'pending_card' : 'Paid & Confirmed') : 'pending_deposit')),
            slipImage: slipImage || customerData.slipImage || '',
            termsVersion: customerData.termsVersion || '2026-12-17',
            termsAcceptedAt: customerData.termsAcceptedAt || dateNow.toISOString(),
            cardBrand: customerData.cardBrand || '',
            cardLast4: customerData.cardLast4 || '',
            bankName: "Bank of Ceylon",
            accountName: "Rock one wild tea",
            accountNo: "94945708",
            branch: "Ettampitiya branch",
            referenceNote: orderId,
            ownerNote: customerData.notes || (isCOD ? "Cash on Delivery via SL Post EMS" : (isCard ? (customerData.pendingCard ? "Awaiting Commercial Bank Card Settlement" : `Direct Card Settlement (${customerData.cardBrand || 'Card'} ending in ${customerData.cardLast4 || '4242'})`) : "Order placed via Multi-Item Connoisseur Reserve Basket.")),
            status: isCOD ? "Order Confirmed (COD)" : (isPayPal ? "Paid & Confirmed" : (isCard ? (customerData.pendingCard ? "Order Created" : "Paid & Confirmed") : "Order Created"))
        };

        if (!this.state.orders) this.state.orders = [];
        this.state.orders.unshift(newOrder);

        // 2. Create linked booking in state.bookings for CRM / Audits
        const newBooking = {
            id: orderId,
            type: 'product',
            productName: `Multi-Item Batch (${cart.reduce((s, c) => s + c.quantity, 0)} items)`,
            items: itemsBreakdown,
            subtotal: subtotalUSD,
            shippingFee: shippingUSD,
            price: totalUSD,
            currency: activeCurr,
            formattedPrice: formattedTotal,
            formattedShipping: formattedShipping,
            customerName: newOrder.customerName,
            email: customerData.email,
            phone: customerData.phone || '',
            bookingDate: dateNow.toLocaleDateString('en-US', { ...options, hour: '2-digit', minute: '2-digit' }),
            deliveryRange: deliveryRange,
            address: customerData.address || '',
            country: country,
            shippingMethod: newOrder.shippingMethod,
            paymentMethod: paymentMethod,
            paymentStatus: newOrder.paymentStatus,
            status: newOrder.status,
            message: customerData.notes || "",
            socialChannel: "Web Basket"
        };

        if (!this.state.bookings) this.state.bookings = [];
        this.state.bookings.unshift(newBooking);

        // 3. Generate mock email notification (defer until card authorization succeeds)
        if (!customerData.pendingCard) {
            this.logMockCartOrderEmail(newOrder);
        }

        // 4. Empty the cart (defer when waiting on Commercial Bank Paycorp card verification)
        if (!customerData.pendingCard) {
            this.clearCart();
        }

        this.saveState();
        return { success: true, order: newOrder, booking: newBooking };
    }

    logMockCartOrderEmail(order) {
        if (!this.state.emailLogs) this.state.emailLogs = [];
        
        const itemsList = (order.items || []).map(it => 
            `  • ${it.quantity}x ${it.name} (${it.weight || 'Tin'}) - ${it.formattedTotalPrice || ('$' + it.totalPrice.toFixed(2))}${it.giftOptions ? ` [Wax Seal: ${it.giftOptions.waxSealColor}, Monogram: ${it.giftOptions.monogramInitials || 'N/A'}]` : ''}`
        ).join('\n');

        const emailContent = `
Dear ${order.customerName},

Thank you for your order with Rock One Wild Tea Estate Sanctuary.
Your multi-item allocation has been reserved with Order ID: ${order.id}.

ORDER SUMMARY:
${itemsList}

Total Amount Due: ${order.formattedPrice || ('$' + order.price.toFixed(2))} USD
Courier Service: ${order.dispatchCourier || (order.shippingMethod === 'dhl_express' ? 'DHL Express Worldwide' : 'SL Post EMS')}
Shipping Destination: ${order.address ? `${order.address}, ${order.country}` : order.country}
Estimated Dispatch Range: ${order.deliveryRange}

Payment Mode: ${order.paymentMethod === 'bank' ? 'Bank Cash Deposit' : 'Online Payment Gateway'}
Reference ID: ${order.id}

Our Master Concierge will review your dispatch instructions. For immediate support, call us at +94 76 789 7817, reach us on WhatsApp at +94 77 320 9950, or reply to this email.

With warm regards,
Rock One Wild Tea Sanctuary Concierge Team
        `.trim();

        this.state.emailLogs.unshift({
            id: `EMAIL-ORD-${Date.now().toString().slice(-6)}`,
            timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            to: `${order.email}, rockonewild@gmail.com`,
            subject: `Order Confirmation [${order.id}] — Rock One Wild Tea`,
            body: emailContent
        });
    }

    _isConfirmedRevenueRecord(rec) {
        if (!rec) return false;
        const payStat = String(rec.paymentStatus || rec.payment_status || '').toLowerCase().trim();
        const ordStat = String(rec.status || rec.fulfillmentStatus || rec.fulfillment_status || '').toLowerCase().trim();
        const method = String(rec.paymentMethod || rec.payment_method || '').toLowerCase().trim();

        const excludedStatuses = [
            'pending_card', 'declined', 'cancelled', 'failed', 'rejected',
            'slip rejected', 'card declined', 'awaiting card payment'
        ];
        if (excludedStatuses.includes(payStat) || excludedStatuses.includes(ordStat)) {
            return false;
        }
        if (method === 'card') {
            return payStat === 'paid' || payStat === 'paid & confirmed' || ordStat === 'paid & confirmed';
        }
        return true;
    }

    _parseRecordTimestamp(rawDate) {
        if (!rawDate) return 0;
        const t = new Date(rawDate).getTime();
        return isNaN(t) ? 0 : t;
    }

    _classifyRevenueSettlement(rec) {
        if (!rec) return 'cancelled';
        const payStat = String(rec.paymentStatus || rec.payment_status || '').toLowerCase().trim();
        const ordStat = String(rec.status || rec.fulfillmentStatus || rec.fulfillment_status || '').toLowerCase().trim();
        const method = String(rec.paymentMethod || rec.payment_method || '').toLowerCase().trim();

        const cancelledSet = ['declined', 'cancelled', 'failed', 'rejected', 'slip rejected', 'card declined', 'voided', 'refunded', 'expired'];
        if (cancelledSet.includes(payStat) || cancelledSet.includes(ordStat)) {
            return 'cancelled';
        }
        if (
            payStat === 'pending_card' || payStat === 'incomplete' || payStat === 'initiated' ||
            payStat === 'unpaid' || payStat === 'abandoned' || payStat === 'pending' ||
            ordStat === 'awaiting card payment' || ordStat === 'incomplete' ||
            ordStat === 'enquiry pending' || ordStat === 'awaiting quotation'
        ) {
            return 'pending';
        }
        if (payStat === 'paid' || payStat === 'paid & confirmed' || ordStat === 'paid & confirmed' || ordStat === 'completed' || ordStat === 'booked' || ordStat === 'confirmed') {
            return 'confirmed';
        }
        if (method === 'card') {
            return 'pending';
        }
        if (payStat === 'pending_deposit' || payStat === 'pending_cod' || payStat === 'slip_submitted' || ordStat === 'slip submitted' || ordStat === 'pending verification' || ordStat === 'order created' || ordStat === 'awaiting payment' || ordStat === 'order confirmed (cod)') {
            return 'pending';
        }
        return 'pending';
    }

    /**
     * Unified, deduplicated Revenue Analytics across Tea Products, Estate Tours, and Collector Gift Boxes.
     * Deduplicates records sharing the same order/booking ID so Cart + Product orders are never double-counted.
     */
    getRevenueAnalytics(options = {}) {
        const period = String(options.period || 'all').toLowerCase();
        const includePending = options.includePending === true;

        const nowMs = Date.now();
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        const startOfMonth = new Date(startOfToday.getFullYear(), startOfToday.getMonth(), 1).getTime();

        const inPeriod = (ts) => {
            if (period === 'all') return true;
            if (!ts) return false;
            if (period === 'today') return ts >= startOfToday.getTime();
            if (period === '7d') return ts >= (nowMs - 7 * 86400000);
            if (period === '30d') return ts >= (nowMs - 30 * 86400000);
            if (period === 'month') return ts >= startOfMonth;
            return true;
        };

        const rawOrders = Array.isArray(this.state.orders) ? this.state.orders : [];
        const rawBookings = Array.isArray(this.state.bookings) ? this.state.bookings : [];

        const seenIds = new Set();
        const ledger = [];

        const pushUniqueRecord = (entry) => {
            const idKey = String(entry.id || '').trim().toUpperCase();
            if (!idKey || seenIds.has(idKey)) return;
            seenIds.add(idKey);
            if (entry.bookingId) {
                seenIds.add(String(entry.bookingId).trim().toUpperCase());
            }
            ledger.push(entry);
        };

        // 1. Primary transactional records from state.orders (Cart Checkout, Card Orders, Bank Orders, Quoted Box Orders)
        rawOrders.forEach(o => {
            const norm = this._normalizeOrderRecord(o);
            const idUpper = String(norm.id || '').toUpperCase();
            const linkedBooking = norm.bookingId ? rawBookings.find(b => String(b.id) === String(norm.bookingId)) : null;

            const isTour = idUpper.startsWith('TB-') || idUpper.startsWith('TR-') || String(norm.type || '').toLowerCase() === 'tour';
            const hasGiftBoxSignals = Boolean(
                norm.boxId ||
                (linkedBooking && (linkedBooking.boxId || linkedBooking.type === 'box')) ||
                /^(ENQ-|BOX-)/i.test(idUpper) ||
                /gift\s*(box|chest)|cedar\s*chest/i.test(`${norm.boxName || ''} ${norm.seasonName || ''}`)
            );
            const stream = isTour ? 'tours' : (hasGiftBoxSignals ? 'giftboxes' : 'products');
            const settlement = this._classifyRevenueSettlement(norm);

            const totalUsd = Number(norm.total_usd ?? norm.price ?? 0) || 0;
            const shippingUsd = Number(norm.shippingFee ?? norm.shipping_usd ?? 0) || 0;
            const discountUsd = Number(norm.discount ?? norm.discount_usd ?? 0) || 0;
            const subtotalUsd = Number(norm.subtotal ?? norm.subtotal_usd ?? 0) || Math.max(0, totalUsd - shippingUsd + discountUsd);

            const items = Array.isArray(norm.items) ? norm.items : [];
            const unitsCount = items.length > 0
                ? items.reduce((s, it) => s + (Number(it.quantity) || 1), 0)
                : (Number(norm.quantity) || 1);

            const rawDate = norm.createdAt || norm.date || '';
            const ts = this._parseRecordTimestamp(rawDate);

            pushUniqueRecord({
                id: norm.id,
                bookingId: norm.bookingId || '',
                stream,
                streamLabel: stream === 'tours' ? 'Estate Tour' : (stream === 'giftboxes' ? 'Gift Box' : 'Tea Product'),
                settlement,
                isConfirmedRevenue: this._isConfirmedRevenueRecord(norm),
                customerName: norm.customerName || 'Estate Patron',
                email: norm.email || '',
                country: norm.country || (norm.currencyCode === 'LKR' ? 'Sri Lanka' : 'International'),
                itemSummary: items.length > 0
                    ? items.map(it => `${it.productName || it.name || 'Tea Reserve'} × ${it.quantity || 1}`).join(', ')
                    : (norm.boxName || 'Artisanal Reserve'),
                items,
                unitsCount,
                subtotalUsd,
                shippingUsd,
                discountUsd,
                totalUsd,
                currencyCode: norm.currencyCode || 'USD',
                totalInCurrency: Number(norm.totalInCurrency || norm.convertedTotal || totalUsd) || totalUsd,
                formattedPrice: norm.formattedPrice || `$${totalUsd.toFixed(2)} USD`,
                paymentMethod: String(norm.paymentMethod || 'bank').toLowerCase(),
                statusLabel: norm.status || 'Order Created',
                dispatchCourier: norm.dispatchCourier || (norm.shippingMethod === 'dhl_express' ? 'DHL Express Worldwide' : 'SL Post EMS'),
                dateDisplay: norm.date || norm.createdAt || 'Recent',
                timestamp: ts
            });
        });

        // 2. Remaining records in state.bookings (Tours, Direct Bookings, Unlinked Gift Box Reservations)
        rawBookings.forEach(b => {
            if (!b || !b.id) return;
            const idUpper = String(b.id).toUpperCase();
            if (seenIds.has(idUpper)) return;

            const isTour = b.type === 'tour' || idUpper.startsWith('TB-') || idUpper.startsWith('TR-');
            const isGiftBox = !isTour && Boolean(b.boxId || b.type === 'box' || idUpper.startsWith('ENQ-') || idUpper.startsWith('BOX-'));
            const stream = isTour ? 'tours' : (isGiftBox ? 'giftboxes' : 'products');
            const settlement = this._classifyRevenueSettlement(b);

            const currCode = String(b.currencyCode || b.currency || 'USD').toUpperCase();
            const rawUsd = Number(isTour
                ? (b.depositPaid ?? b.price ?? b.totalPrice ?? b.total_price ?? 0)
                : (b.price ?? b.totalPrice ?? b.quotedPrice ?? 0)) || 0;
            const totalInCurr = Number(b.totalInCurrency || b.convertedTotal || 0) || 0;
            const totalUsd = rawUsd > 0 ? rawUsd : (currCode === 'LKR' && totalInCurr > 0 ? Number((totalInCurr / 305).toFixed(2)) : 0);
            const shippingUsd = Number(b.shippingFee || 0) || 0;
            const discountUsd = Number(b.discount || 0) || 0;
            const subtotalUsd = Number(b.subtotal || 0) || Math.max(0, totalUsd - shippingUsd + discountUsd);

            const unitsCount = isTour
                ? (Number(b.guests || b.guestCount || 1) || 1)
                : (Array.isArray(b.items) && b.items.length > 0
                    ? b.items.reduce((s, it) => s + (Number(it.quantity) || 1), 0)
                    : (Number(b.quantity || b.qty || 1) || 1));

            const rawDate = b.bookingDate || b.date || b.createdAt || '';
            const ts = this._parseRecordTimestamp(rawDate);

            pushUniqueRecord({
                id: b.id,
                bookingId: b.bookingId || b.id,
                stream,
                streamLabel: stream === 'tours' ? 'Estate Tour' : (stream === 'giftboxes' ? 'Gift Box' : 'Tea Product'),
                settlement,
                isConfirmedRevenue: this._isConfirmedRevenueRecord(b),
                customerName: b.customerName || b.name || 'Estate Patron',
                email: b.email || '',
                country: b.country || (currCode === 'LKR' ? 'Sri Lanka' : 'International'),
                itemSummary: isTour
                    ? `${b.packageName || 'Gongfu Tea Experience'} (${unitsCount} Guest${unitsCount > 1 ? 's' : ''})`
                    : (b.productName || b.boxName || 'Single-Estate Reserve'),
                items: Array.isArray(b.items) ? b.items : [{
                    productId: b.productId || '',
                    productName: b.productName || b.boxName || b.packageName || 'Estate Allocation',
                    quantity: unitsCount,
                    totalPrice: subtotalUsd
                }],
                unitsCount,
                subtotalUsd,
                shippingUsd,
                discountUsd,
                totalUsd,
                currencyCode: currCode,
                totalInCurrency: totalInCurr || (currCode === 'LKR' ? Math.round(totalUsd * 305) : totalUsd),
                formattedPrice: b.formattedPrice || this._formatSyncedOrderAmount(totalUsd, currCode, currCode === 'LKR' ? 305 : 1, totalInCurr),
                paymentMethod: String(b.paymentMethod || (isTour ? 'arrival' : 'bank')).toLowerCase(),
                statusLabel: b.status || 'Pending Verification',
                dispatchCourier: b.dispatchCourier || (b.shippingMethod === 'dhl_express' ? 'DHL Express Worldwide' : (isTour ? 'On-Site Gate Pass' : 'SL Post EMS')),
                dateDisplay: b.date || b.bookingDate || 'Recent',
                timestamp: ts
            });
        });

        const periodRecords = ledger.filter(rec => inPeriod(rec.timestamp));
        const activeRecords = periodRecords.filter(rec => rec.settlement !== 'cancelled');
        const revenueIncluded = (rec) => rec.settlement === 'confirmed' || (includePending && rec.settlement === 'pending');

        const buildStreamBucket = (streamKey) => {
            const allStream = activeRecords.filter(r => r.stream === streamKey);
            const confirmedList = allStream.filter(r => r.settlement === 'confirmed');
            const pendingList = allStream.filter(r => r.settlement === 'pending');
            const countedList = allStream.filter(revenueIncluded);

            const totalUsd = countedList.reduce((s, r) => s + r.totalUsd, 0);
            const confirmedUsd = confirmedList.reduce((s, r) => s + r.totalUsd, 0);
            const pendingUsd = pendingList.reduce((s, r) => s + r.totalUsd, 0);
            const netSalesUsd = countedList.reduce((s, r) => s + r.subtotalUsd, 0);
            const shippingUsd = countedList.reduce((s, r) => s + r.shippingUsd, 0);
            const discountUsd = countedList.reduce((s, r) => s + r.discountUsd, 0);
            const units = countedList.reduce((s, r) => s + r.unitsCount, 0);

            return {
                stream: streamKey,
                totalUsd: Number(totalUsd.toFixed(2)),
                confirmedUsd: Number(confirmedUsd.toFixed(2)),
                pendingUsd: Number(pendingUsd.toFixed(2)),
                netSalesUsd: Number(netSalesUsd.toFixed(2)),
                shippingUsd: Number(shippingUsd.toFixed(2)),
                discountUsd: Number(discountUsd.toFixed(2)),
                totalLkrApprox: Math.round(totalUsd * 305),
                count: countedList.length,
                confirmedCount: confirmedList.length,
                pendingCount: pendingList.length,
                units,
                avgOrderUsd: countedList.length > 0 ? Number((totalUsd / countedList.length).toFixed(2)) : 0
            };
        };

        const productsBucket = buildStreamBucket('products');
        const toursBucket = buildStreamBucket('tours');
        const giftboxesBucket = buildStreamBucket('giftboxes');

        const countedAll = activeRecords.filter(revenueIncluded);
        const totalRevenueUsd = Number((productsBucket.totalUsd + toursBucket.totalUsd + giftboxesBucket.totalUsd).toFixed(2));
        const confirmedTotalUsd = Number((productsBucket.confirmedUsd + toursBucket.confirmedUsd + giftboxesBucket.confirmedUsd).toFixed(2));
        const pendingTotalUsd = Number((productsBucket.pendingUsd + toursBucket.pendingUsd + giftboxesBucket.pendingUsd).toFixed(2));

        // Payment Method Breakdown
        const byMethod = { card: 0, bank: 0, slip: 0, cod: 0, paypal: 0, arrival: 0, other: 0 };
        const countByMethod = { card: 0, bank: 0, slip: 0, cod: 0, paypal: 0, arrival: 0, other: 0 };
        countedAll.forEach(r => {
            const m = r.paymentMethod;
            const key = (m === 'card' || m === 'paycorp') ? 'card'
                : (m === 'bank' ? 'bank'
                : (m === 'slip' ? 'slip'
                : (m === 'cod' ? 'cod'
                : (m === 'paypal' ? 'paypal'
                : (m === 'arrival' ? 'arrival' : 'other')))));
            byMethod[key] += r.totalUsd;
            countByMethod[key] += 1;
        });

        // SKU / Item Breakdown
        const skuMap = new Map();
        countedAll.forEach(r => {
            if (Array.isArray(r.items) && r.items.length > 0) {
                r.items.forEach(it => {
                    const label = it.productName || it.name || r.itemSummary || 'Estate Item';
                    const key = `${r.stream}::${label}`;
                    const prev = skuMap.get(key) || { name: label, stream: r.stream, units: 0, orders: 0, revenueUsd: 0 };
                    const qty = Number(it.quantity) || 1;
                    const lineRev = Number(it.totalPrice ?? ((Number(it.unitPrice || it.price || 0)) * qty)) || (r.items.length === 1 ? r.subtotalUsd : 0);
                    prev.units += qty;
                    prev.orders += 1;
                    prev.revenueUsd += lineRev;
                    skuMap.set(key, prev);
                });
            } else {
                const label = r.itemSummary || 'Estate Item';
                const key = `${r.stream}::${label}`;
                const prev = skuMap.get(key) || { name: label, stream: r.stream, units: 0, orders: 0, revenueUsd: 0 };
                prev.units += r.unitsCount;
                prev.orders += 1;
                prev.revenueUsd += r.subtotalUsd;
                skuMap.set(key, prev);
            }
        });
        const skuBreakdown = Array.from(skuMap.values()).sort((a, b) => b.revenueUsd - a.revenueUsd);

        // Sort ledger newest first
        periodRecords.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

        return {
            period,
            includePending,
            totalRevenueUsd,
            totalRevenueLkrApprox: Math.round(totalRevenueUsd * 305),
            confirmedTotalUsd,
            pendingTotalUsd,
            totalCount: countedAll.length,
            cancelledCount: periodRecords.length - activeRecords.length,
            streams: {
                products: productsBucket,
                tours: toursBucket,
                giftboxes: giftboxesBucket
            },
            byMethod,
            countByMethod,
            skuBreakdown,
            ledger: periodRecords
        };
    }

    async deleteRevenueTransaction(txId, streamHint = '') {
        const cleanId = String(txId || '').trim();
        if (!cleanId) return { success: false, error: 'Missing transaction ID.' };

        const upperId = cleanId.toUpperCase();
        const isTour = String(streamHint || '').toLowerCase() === 'tours' || upperId.startsWith('TB-') || upperId.startsWith('TR-');

        if (Array.isArray(this.state.orders)) {
            this.state.orders = this.state.orders.filter(o => o && String(o.id) !== cleanId && String(o.bookingId || '') !== cleanId);
        }
        if (Array.isArray(this.state.bookings)) {
            this.state.bookings = this.state.bookings.filter(b => b && String(b.id) !== cleanId && String(b.bookingId || '') !== cleanId);
        }
        this.saveState();

        if (typeof TeaFactoryAPI !== 'undefined') {
            try {
                if (isTour && typeof TeaFactoryAPI.deleteTourBooking === 'function') {
                    return await TeaFactoryAPI.deleteTourBooking(cleanId);
                }
                if (typeof TeaFactoryAPI.deleteOrder === 'function') {
                    const res = await TeaFactoryAPI.deleteOrder(cleanId);
                    if (upperId.startsWith('TB-') && typeof TeaFactoryAPI.deleteTourBooking === 'function') {
                        await TeaFactoryAPI.deleteTourBooking(cleanId).catch(() => {});
                    }
                    return res;
                }
            } catch (err) {
                return { success: false, error: err.message };
            }
        }
        return { success: true, id: cleanId };
    }

    // Summary statistics for Admin (defaults strictly to Confirmed Paid revenue)
    getStats() {
        const analytics = this.getRevenueAnalytics({ period: 'all', includePending: false });
        const boxBookings = (this.state.bookings || []).filter(b => b.boxId && !b.type && this._isConfirmedRevenueRecord(b));

        return {
            totalBookingsCount: analytics.totalCount,
            boxBookingsCount: Math.max(boxBookings.length, analytics.streams.giftboxes.count),
            totalBoxesCount: this.state.boxes ? this.state.boxes.length : 10,
            productBookingsCount: analytics.streams.products.count,
            tourBookingsCount: analytics.streams.tours.count,
            inquiriesCount: (this.state.inquiries || []).length,
            availableBoxesCount: (this.state.boxes || []).filter(b => b.status === "Available").length,
            revenue: Number(((analytics.streams.products.confirmedUsd || 0) + (analytics.streams.giftboxes.confirmedUsd || 0)).toFixed(2)),
            tourRevenue: Number((analytics.streams.tours.confirmedUsd || 0).toFixed(2)),
            productRevenue: analytics.streams.products.confirmedUsd,
            giftboxRevenue: analytics.streams.giftboxes.confirmedUsd,
            confirmedTotalRevenue: analytics.confirmedTotalUsd,
            pendingTotalRevenue: analytics.pendingTotalUsd,
            pendingCount: (analytics.streams.products.pendingCount || 0) + (analytics.streams.tours.pendingCount || 0) + (analytics.streams.giftboxes.pendingCount || 0)
        };
    }

    getDefaultTastingProfile() {
        return {
            tastingAroma: 'Wintergreen opening into mint, oak and cedar, edged with honey.',
            tastingStrength: 'Balanced, with modest astringency and a light, snappy character.',
            tastingFinish: 'Elegant and rewarding, tapering swiftly on the palate.'
        };
    }

    // ── Dynamic Product Traceability & QR Batch Methods ──
    getTraceabilityDefaults() {
        const tp = this.getDefaultTastingProfile();
        return {
            estate_name: 'Rock One Wild Tea Estate',
            region: 'Uva Medium, Sri Lanka (1,240m)',
            gps_coordinates: '6.931839, 80.958369',
            garden_images: [
                'images/1 (1).jpeg',
                'images/1 (5).jpeg',
                'images/1 (14).jpeg',
                'images/1 (9).jpeg'
            ],
            forest_connection_story: 'Born from our two-acre, family-owned wild forest tea garden nestled at 1,240 metres in Gannilawaththa, Wellawela, Ettampitiya. Bordered by natural montane woodland and rocky slopes, misty mornings and cool seasonal Uva winds nurture every bush naturally without synthetic interference.',
            cultivation_area: 'Two-Acre Forest-Edge Tea Sanctuary • Gannilawaththa, Wellawela, Ettampitiya',
            tea_variety: 'TRI 2025 (Sri Lanka Tea Research Institute Cultivar)',
            cultivation_method: 'Small-batch, shade-sheltered forest-edge cultivation grown in mineral-rich highland soil alongside native canopy flora.',
            eco_friendly_practices: 'Zero chemical pesticides, zero synthetic herbicides, natural forest-edge mulching, rainwater watershed conservation, and hand-weeded beds.',
            cultivation_image: 'images/1 (1).jpeg',
            plucking_method: 'Hand-plucked tender two leaves and an unopened bud',
            harvested_quantity: '45 kg fresh green leaf',
            plucking_image: 'images/1 (20).jpeg',
            harvest_temperature: '21°C – 24°C (Cool Highland Morning)',
            harvest_humidity: '78% – 85% Relative Humidity',
            harvest_rainfall: 'Light Overnight Dew • Clear Dry Morning',
            harvest_environmental_observations: 'Soft highland mist clearing over our two-acre forest-edge tea garden at sunrise, fresh mountain breeze drifting from the surrounding woodland canopy, rich natural soil moisture, and wild birdlife active around the terraces.',
            harvest_env_image: 'images/1 (7).jpeg',
            manufacturing_process_overview: 'Crafted entirely in small family batches at our Ettampitiya home factory, following calm, unhurried orthodox Ceylon tea artistry to preserve honeyed floral aromatics.',
            withering_details: 'Slow, natural trough withering for 14–16 hours on breathable racks under cool mountain breezes until leaves reach supple pliability.',
            hand_rolling_details: 'Gentle small-batch artisanal rolling that twists whole leaves without shredding, releasing delicate essential oils and golden sap.',
            fermentation_details: 'Monitored ambient oxidation for 2.5–3 hours in cool stone-walled rooms until the leaves shift to a warm russet copper tone and sweet floral aroma.',
            drying_details: 'Controlled low-temperature gentle firing to lock in natural sweetness, warm honey-citrus notes, and optimal keeping crispness.',
            manufacturing_image: 'images/Tour/web/IMG_3816.HEIC.jpg',
            net_weight: '50g',
            product_info_image: 'images/products/rock_one_black_tea_7.jpg',
            tasting_aroma: tp.tastingAroma,
            tasting_strength: tp.tastingStrength,
            tasting_finish: tp.tastingFinish,
            producer_story: 'Every leaf in this batch was personally tended, hand-plucked at dawn, rolled in our small family workshop, and sealed with care. When you brew this cup, you taste the calm mountain mist of our home in Ettampitiya.',
            family_photo_url: 'images/hero_slide_1.jpg',
            estate_family_story: 'Rock One Wild Tea (Pvt) Limited is operated personally by our husband-and-wife family team in the Uva Medium highlands. Alongside crafting single-estate artisanal tea, a dedicated portion of every pack directly supports cancer care at Maharagama Apeksha Cancer Hospital in Sri Lanka.'
        };
    }

    getTraceabilityBatches() {
        return Array.isArray(this.state.traceabilityBatches) ? this.state.traceabilityBatches : [];
    }

    getActiveTraceabilityBatch(productId) {
        const list = this.getTraceabilityBatches();
        if (!productId) {
            return list.find(b => b && b.is_active_on_shop) || null;
        }
        return list.find(b => b && String(b.product_id) === String(productId) && Boolean(b.is_active_on_shop)) || null;
    }

    getSuggestedNextBatchNumber() {
        const year = new Date().getFullYear();
        const list = this.getTraceabilityBatches();
        let maxSeq = 0;
        list.forEach(b => {
            const m = String(b?.batch_number || '').toUpperCase().match(/^ROW-(\d{4})-(\d+)$/);
            if (m && Number(m[1]) === year) {
                const n = parseInt(m[2], 10);
                if (!isNaN(n) && n > maxSeq) maxSeq = n;
            }
        });
        return `ROW-${year}-${String(maxSeq + 1).padStart(3, '0')}`;
    }

    async refreshTraceabilityBatches() {
        if (typeof TeaFactoryAPI === 'undefined' || typeof TeaFactoryAPI.fetchTraceabilityBatches !== 'function') {
            return this.getTraceabilityBatches();
        }
        const rows = await TeaFactoryAPI.fetchTraceabilityBatches();
        if (Array.isArray(rows)) {
            this.state.traceabilityBatches = rows;
            this.saveState();
        }
        return this.getTraceabilityBatches();
    }

    async saveTraceabilityBatch(payload, existingId = null) {
        const cleanSlug = String(payload.batch_number || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '-').replace(/-{2,}/g, '-').replace(/^-+|-+$/g, '');
        if (!cleanSlug || !payload.product_id) {
            return { success: false, error: 'Batch Number and Linked Product are required.' };
        }
        const body = { ...payload, batch_number: cleanSlug };

        if (typeof TeaFactoryAPI !== 'undefined') {
            const res = existingId
                ? await TeaFactoryAPI.updateTraceabilityBatch(existingId, body)
                : await TeaFactoryAPI.createTraceabilityBatch(body);
            if (!res || !res.success) {
                return res || { success: false, error: 'Unable to save traceability batch.' };
            }
            await this.refreshTraceabilityBatches();
            return res;
        }
        return { success: false, error: 'API client unavailable.' };
    }

    async setTraceabilityBatchActive(id, makeActive = true) {
        if (typeof TeaFactoryAPI === 'undefined' || typeof TeaFactoryAPI.activateTraceabilityBatch !== 'function') {
            return { success: false, error: 'API client unavailable.' };
        }
        const res = await TeaFactoryAPI.activateTraceabilityBatch(id, makeActive);
        if (res && res.success) {
            await this.refreshTraceabilityBatches();
        }
        return res;
    }

    async deleteTraceabilityBatch(id) {
        if (typeof TeaFactoryAPI !== 'undefined' && typeof TeaFactoryAPI.deleteTraceabilityBatch === 'function') {
            const res = await TeaFactoryAPI.deleteTraceabilityBatch(id);
            if (res && res.success) {
                this.state.traceabilityBatches = this.getTraceabilityBatches().filter(b => String(b.id) !== String(id));
                this.saveState();
            }
            return res;
        }
        return { success: false, error: 'API client unavailable.' };
    }

    _applyServerProducts(rawServerProducts, emitEvent = true) {
        if (!Array.isArray(rawServerProducts) || this._productsDirty || this._productsPending !== 0) {
            return false;
        }
        const sampleProductIds = ['prod-01', 'prod-02', 'prod-03', 'prod-04'];
        const validProds = rawServerProducts.filter(p => p && !sampleProductIds.includes(p.id));
        const mappedProducts = validProds.map(p => {
            const priceNum = Number(p.price !== undefined ? p.price : (p.price_usd !== undefined ? p.price_usd : 0)) || (p.id === 'prod-rock-one-black-tea' ? 23.0 : 0);
            const bg = typeof p.brewing_guide === 'string' ? (() => { try { return JSON.parse(p.brewing_guide); } catch(e) { return {}; } })() : (p.brewing_guide || {});
            const fNotes = Array.isArray(p.tastingNotes) ? p.tastingNotes : (Array.isArray(p.flavor_notes) ? p.flavor_notes : (typeof p.flavor_notes === 'string' ? (() => { try { return JSON.parse(p.flavor_notes); } catch(e) { return []; } })() : (bg.tastingNotes || [])));
            const fProfile = p.flavorProfile || bg.flavorProfile || (fNotes.length > 0 ? fNotes.join(', ') : 'Single-Estate Reserve');
            const radar = p.sensoryRadar || bg.sensoryRadar || { floral: 80, malty: 75, sweetness: 80, astringency: 40, body: 80, aroma: 90 };
            const steepSec = p.steepSeconds || bg.steepSeconds || (parseInt(p.steepTime, 10) ? parseInt(p.steepTime, 10) * 60 : 180);

            const rawShippingNum = (p.shipping_fee_usd !== undefined && p.shipping_fee_usd !== null) ? p.shipping_fee_usd : ((p.shippingCharge !== undefined && p.shippingCharge !== null) ? p.shippingCharge : (p.shippingFee !== undefined ? p.shippingFee : bg.shipping_fee_usd));
            const parsedShippingNum = Number(rawShippingNum);
            const shippingNum = (rawShippingNum !== undefined && rawShippingNum !== null && rawShippingNum !== '' && !isNaN(parsedShippingNum))
                ? Math.max(0, parsedShippingNum)
                : (p.id === 'prod-rock-one-black-tea' ? 37.0 : 0);

            const rawShippingLkr = (p.shipping_lkr !== undefined && p.shipping_lkr !== null) ? p.shipping_lkr : ((p.shippingCharge_lkr !== undefined && p.shippingCharge_lkr !== null) ? p.shippingCharge_lkr : (bg.shipping_lkr !== undefined ? bg.shipping_lkr : bg.shippingCharge_lkr));
            const parsedShippingLkr = Number(rawShippingLkr);
            const shippingLkrNum = (rawShippingLkr !== undefined && rawShippingLkr !== null && rawShippingLkr !== '' && !isNaN(parsedShippingLkr))
                ? Math.max(0, Math.round(parsedShippingLkr))
                : 500;
            const rawExtraShipLkr = p.shipping_extra_lkr !== undefined ? p.shipping_extra_lkr : (p.shippingExtraLkr !== undefined ? p.shippingExtraLkr : bg.shipping_extra_lkr);
            const extraShipLkrNum = (rawExtraShipLkr !== undefined && rawExtraShipLkr !== null && rawExtraShipLkr !== '' && !isNaN(Number(rawExtraShipLkr))) ? Math.max(0, Math.round(Number(rawExtraShipLkr))) : 0;
            const rawEmsExtraUsd = p.ems_extra_usd !== undefined ? p.ems_extra_usd : (p.emsShippingExtraUsd !== undefined ? p.emsShippingExtraUsd : bg.ems_extra_usd);
            const emsExtraUsdNum = (rawEmsExtraUsd !== undefined && rawEmsExtraUsd !== null && rawEmsExtraUsd !== '' && !isNaN(Number(rawEmsExtraUsd))) ? Math.max(0, Number(rawEmsExtraUsd)) : 0;
            const rawDhlUsd = p.dhl_shipping_usd !== undefined ? p.dhl_shipping_usd : (p.dhlShippingCharge !== undefined ? p.dhlShippingCharge : (p.dhlShippingFee !== undefined ? p.dhlShippingFee : bg.dhl_shipping_usd));
            const dhlUsdNum = (rawDhlUsd !== undefined && rawDhlUsd !== null && rawDhlUsd !== '' && !isNaN(Number(rawDhlUsd))) ? Math.max(0, Number(rawDhlUsd)) : 45.0;
            const rawDhlExtraUsd = p.dhl_extra_usd !== undefined ? p.dhl_extra_usd : (p.dhlShippingExtraUsd !== undefined ? p.dhlShippingExtraUsd : bg.dhl_extra_usd);
            const dhlExtraUsdNum = (rawDhlExtraUsd !== undefined && rawDhlExtraUsd !== null && rawDhlExtraUsd !== '' && !isNaN(Number(rawDhlExtraUsd))) ? Math.max(0, Number(rawDhlExtraUsd)) : 0;
            const rawDhlEn = p.dhl_enabled !== undefined ? p.dhl_enabled : (p.dhlEnabled !== undefined ? p.dhlEnabled : bg.dhl_enabled);
            const dhlEnabledBool = rawDhlEn !== undefined && rawDhlEn !== null ? (rawDhlEn === true || rawDhlEn === 'true' || rawDhlEn === 1 || rawDhlEn === '1') : true;

            const rawDonPct = (p.donationPercent !== undefined && p.donationPercent !== null)
                ? Number(p.donationPercent)
                : (bg.donationPercent !== undefined && bg.donationPercent !== null ? Number(bg.donationPercent) : 5);
            const donationPctNum = isNaN(rawDonPct) ? 5 : Math.max(0, Math.min(100, rawDonPct));
            const donationCauseStr = (p.donationCause || bg.donationCause || 'Cancer Hospital, Sri Lanka').trim();

            // Refresh local config caches to match authoritative DB so old local overrides never replay
            this.saveShippingConfig(p.id, shippingNum, shippingLkrNum, {
                emsExtraUsd: emsExtraUsdNum,
                dhlUsd: dhlUsdNum,
                dhlExtraUsd: dhlExtraUsdNum,
                dhlEnabled: dhlEnabledBool,
                shippingExtraLkr: extraShipLkrNum
            });
            this.saveDonationConfig(p.id, donationPctNum, donationCauseStr);

            const rawImgs = Array.isArray(p.images) && p.images.length > 0
                ? p.images
                : (Array.isArray(bg.images) && bg.images.length > 0 ? bg.images : [p.image || p.image_url || 'images/Product.jpeg']);

            return {
                id: p.id,
                name: p.name || 'Single-Estate Ceylon Tea',
                category: p.category || 'Imperial Reserve',
                type: p.type || p.category || 'Black Tea',
                price: priceNum,
                price_usd: priceNum,
                shipping_fee_usd: shippingNum,
                shippingCharge: shippingNum,
                shippingFee: shippingNum,
                ems_extra_usd: emsExtraUsdNum,
                emsShippingExtraUsd: emsExtraUsdNum,
                dhl_shipping_usd: dhlUsdNum,
                dhlShippingCharge: dhlUsdNum,
                dhlShippingFee: dhlUsdNum,
                dhl_extra_usd: dhlExtraUsdNum,
                dhlShippingExtraUsd: dhlExtraUsdNum,
                dhl_enabled: dhlEnabledBool,
                dhlEnabled: dhlEnabledBool,
                shipping_lkr: shippingLkrNum,
                shippingCharge_lkr: shippingLkrNum,
                shipping_extra_lkr: extraShipLkrNum,
                shippingExtraLkr: extraShipLkrNum,
                weight: p.weight || bg.weight || '50g Pack',
                stock: p.stock || (p.stock_quantity > 0 ? 'In Stock' : 'In Stock'),
                stock_quantity: p.stock_quantity !== undefined ? p.stock_quantity : 50,
                image: p.image || p.image_url || 'images/Product.jpeg',
                images: rawImgs,
                gallery: rawImgs,
                desc: p.desc || p.description || '',
                description: p.desc || p.description || '',
                leafGrade: p.leafGrade || p.leaf_grade || p.grade || 'Finest Broken Orange Pekoe',
                elevation: p.elevation || '1,200m Highlands',
                harvestSeason: p.harvestSeason || p.harvest_season || p.season || 'Single-Estate Seasonal',
                steepTemp: p.steepTemp || p.steep_temp || bg.temp || '95°C',
                steepTime: p.steepTime || p.steep_time || bg.time || '3-4 mins',
                steepSeconds: steepSec,
                flavorProfile: fProfile,
                tastingNotes: fNotes.length > 0 ? fNotes : ['Single Estate', 'Artisanal Harvest'],
                flavor_notes: fNotes.length > 0 ? fNotes : ['Single Estate', 'Artisanal Harvest'],
                tastingAroma: p.tastingAroma || bg.tastingAroma || '',
                tastingStrength: p.tastingStrength || bg.tastingStrength || '',
                tastingFinish: p.tastingFinish || bg.tastingFinish || '',
                sensoryRadar: radar,
                infusions: p.infusions || bg.infusions || [
                    { round: 1, seconds: steepSec, label: "1st Infusion (Aroma & Floral)" },
                    { round: 2, seconds: steepSec + 30, label: "2nd Infusion (Body & Richness)" },
                    { round: 3, seconds: steepSec + 90, label: "3rd Infusion (Sweet Mineral Finish)" }
                ],
                brewing_guide: bg,
                about: bg.about || p.about || '',
                philosophy: bg.philosophy || p.philosophy || '',
                origin: bg.origin || p.origin || '',
                cultivar: bg.cultivar || p.cultivar || '',
                caffeine: bg.caffeine || p.caffeine || '',
                serving: bg.serving || p.serving || '',
                production: bg.production || p.production || '',
                teaGarden: bg.teaGarden || p.teaGarden || '',
                processing: bg.processing || p.processing || '',
                variants: Array.isArray(p.variants) ? p.variants : (bg.variants || undefined),
                rating: Number(p.rating !== undefined ? p.rating : (bg.rating || 0)) || 0,
                reviewsCount: Number(p.reviewsCount !== undefined ? p.reviewsCount : (p.reviews_count || bg.reviewsCount || 0)) || 0,
                donationPercent: donationPctNum,
                donationCause: donationCauseStr,
                symbol: p.symbol || ''
            };
        });

        const prevLocalProds = Array.isArray(this.state.products) ? this.state.products : [];
        const backendIds = new Set(mappedProducts.map(mp => String(mp.id)));
        const localOnlyProds = prevLocalProds.filter(lp => lp && !backendIds.has(String(lp.id)) && !sampleProductIds.includes(lp.id));
        const mergedProducts = [...mappedProducts, ...localOnlyProds];

        this.state.products = mergedProducts.length > 0 ? mergedProducts : this.getDefaultProducts();
        this.state.products.sort((a, b) => {
            if (a.id === 'prod-rock-one-black-tea') return -1;
            if (b.id === 'prod-rock-one-black-tea') return 1;
            return 0;
        });

        // Reconcile existing Cart item prices/shipping/covers immediately with live products
        this.getCart();
        this.saveState();

        if (emitEvent && typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('tea_store_synced', { detail: this.state }));
        }
        return true;
    }

    getRevenueSyncStatus() {
        return this._revenueSyncMeta || { ordersSource: 'pending', toursSource: 'pending', lastSyncedAt: null };
    }

    // Immediate non-blocking fetch for authoritative live products & prices (no waiting on health/orders/users)
    async syncProductsFast() {
        if (typeof TeaFactoryAPI === 'undefined' || typeof TeaFactoryAPI.fetchProducts !== 'function') return false;
        if (this._productsFastPromise) return this._productsFastPromise;
        const prodSeqAtStart = this._productsMutationSeq;
        this._productsFastPromise = (async () => {
            try {
                const liveProds = await TeaFactoryAPI.fetchProducts();
                if (Array.isArray(liveProds) && prodSeqAtStart === this._productsMutationSeq) {
                    return this._applyServerProducts(liveProds, true);
                }
                return false;
            } catch (e) {
                return false;
            } finally {
                this._productsFastPromise = null;
            }
        })();
        return this._productsFastPromise;
    }

    _needsOperationalSync() {
        try {
            if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('tea_factory_admin_auth') === 'true') {
                return true;
            }
        } catch (_) {}
        if (this.isCustomerLoggedIn && this.isCustomerLoggedIn()) {
            return true;
        }
        if (typeof window !== 'undefined') {
            const routeMeta = `${window.location.hash || ''} ${window.location.search || ''}`;
            if (/[#&?](admin|order|reserve|gifts|pay=|orderId=|tx=|clientRef=)/i.test(routeMeta)) {
                return true;
            }
        }
        return false;
    }

    _applyOperationalResponses({ boxRes, inqRes, ordRes, bookRes, userRes }) {
        // Collector Boxes
        if (boxRes && boxRes.status === 'fulfilled' && Array.isArray(boxRes.value)) {
            this.state.boxes = boxRes.value.map(b => ({
                id: b.number,
                number: b.number,
                name: b.name,
                status: (b.status || 'Available').charAt(0).toUpperCase() + (b.status || 'Available').slice(1),
                price: b.price_usd,
                allocated_to: b.allocated_to,
                gold_seal_code: b.gold_seal_code,
                reserve_flush: b.reserve_flush
            }));
        }

        // Inquiries
        if (inqRes && inqRes.status === 'fulfilled' && Array.isArray(inqRes.value)) {
            this.state.inquiries = inqRes.value.map(inq => ({
                id: inq.id,
                fullName: inq.full_name || inq.fullName || inq.name || 'Anonymous Patron',
                email: inq.email || '',
                phone: inq.phone || '',
                country: inq.country || (inq.budget_range ? inq.budget_range : 'Global Connoisseur'),
                organization: inq.organization || inq.service_interested || 'Private Reserve Member',
                service_interested: inq.service_interested || '',
                budget_range: inq.budget_range || '',
                volumeTier: inq.volumeTier || inq.service_interested || inq.budget_range || 'VIP Reserve Tier',
                interests: Array.isArray(inq.interests) ? inq.interests : (inq.service_interested ? [inq.service_interested] : ['VIP Allocation']),
                contactMethod: inq.contactMethod || (inq.phone ? 'WhatsApp Priority Desk' : 'Email Concierge'),
                notes: inq.notes || inq.message || '',
                message: inq.message || inq.notes || '',
                date: inq.created_at ? new Date(inq.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : (inq.date || 'Recent'),
                status: inq.status || 'Pending Concierge Review',
                created_at: inq.created_at || new Date().toISOString()
            }));
        }

        // Orders
        if (ordRes && ordRes.status === 'fulfilled' && Array.isArray(ordRes.value)) {
            this.state.orders = ordRes.value.map(o => {
                const fStat = String(o.fulfillment_status || 'processing');
                const pStat = String(o.payment_status || (fStat.toLowerCase() === 'completed' ? 'paid' : 'pending_deposit')).toLowerCase().trim();
                let derivedStatus = fStat;
                if (pStat === 'declined' || pStat === 'failed') {
                    derivedStatus = 'Card Declined';
                } else if (pStat === 'pending_card') {
                    derivedStatus = 'Awaiting Card Payment';
                } else if (pStat === 'paid') {
                    derivedStatus = 'Paid & Confirmed';
                } else if (pStat === 'pending_cod') {
                    derivedStatus = 'Order Confirmed (COD)';
                } else if (pStat === 'slip_submitted' || (pStat === 'pending_deposit' && o.slip_image)) {
                    derivedStatus = 'Slip Submitted';
                } else if (pStat === 'pending_deposit') {
                    derivedStatus = 'Order Created';
                }

                const currCode = String(o.currency_code || 'USD').toUpperCase();
                const currRate = Number(o.currency_rate || (currCode === 'LKR' ? 305 : 1.0)) || 1.0;
                const totalInCurr = Number(o.total_in_currency || o.total_usd || 0) || 0;
                const rawUsd = Number(o.total_usd || 0) || 0;
                const totalUsd = rawUsd > 0 ? rawUsd : (totalInCurr > 0 && currRate > 0 ? totalInCurr / currRate : 0);

                const mappedItems = Array.isArray(o.order_items) ? o.order_items.map(it => {
                    const qty = Number(it.quantity) || 1;
                    const unitUsd = Number(it.unit_price_usd) || 0;
                    const lineUsd = Number(it.total_price_usd) || (unitUsd * qty);
                    const prodName = it.product_name || it.name || 'Artisanal Tea Item';
                    return {
                        id: it.id,
                        productId: it.product_id,
                        productName: prodName,
                        name: prodName,
                        quantity: qty,
                        unitPrice: unitUsd,
                        price: unitUsd,
                        totalPrice: lineUsd,
                        formattedTotalPrice: this._formatSyncedOrderAmount(lineUsd, currCode, currRate, currCode === 'USD' ? lineUsd : lineUsd * currRate),
                        giftOptions: it.gift_options || {}
                    };
                }) : [];

                return this._normalizeOrderRecord({
                    id: o.id,
                    orderId: o.id,
                    customerName: o.customer_name || 'Estate Patron',
                    email: o.customer_email || '',
                    phone: o.customer_phone || '',
                    address: o.shipping_address || '',
                    subtotal: Number(o.subtotal_usd || 0),
                    shippingFee: Number(o.shipping_usd || 0),
                    discount: Number(o.discount_usd || 0),
                    total: totalUsd,
                    total_usd: totalUsd,
                    price: totalUsd,
                    currency: currCode,
                    currencyCode: currCode,
                    currencyRate: currRate,
                    convertedTotal: totalInCurr,
                    totalInCurrency: totalInCurr,
                    paymentMethod: o.payment_method || 'bank',
                    paymentStatus: pStat,
                    status: derivedStatus,
                    fulfillmentStatus: fStat,
                    dispatchCourier: o.dispatch_courier || '',
                    trackingNumber: o.tracking_number || '',
                    dispatchedAt: o.dispatched_at || '',
                    deliveredAt: o.delivered_at || '',
                    dispatchNote: o.dispatch_note || '',
                    packedBy: o.packed_by || '',
                    validationNote: o.validation_note || '',
                    validatedAt: o.validated_at || '',
                    bespokeNotes: o.bespoke_notes || '',
                    ownerNote: o.validation_note || o.bespoke_notes || '',
                    slipImage: o.slip_image || '',
                    termsVersion: o.terms_version || '',
                    termsAcceptedAt: o.terms_accepted_at || '',
                    termsAcceptedIp: o.terms_accepted_ip || '',
                    date: o.created_at ? new Date(o.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Recent',
                    createdAt: o.created_at,
                    items: mappedItems
                });
            });
        }

        // Tour Bookings
        if (bookRes && bookRes.status === 'fulfilled' && Array.isArray(bookRes.value)) {
            const tourList = bookRes.value.map(b => {
                const rawSt = String(b.status || '').toLowerCase();
                const expType = this.resolveTourExperienceType(b.experience_type || b.package_name, b.time_slot);
                const pkgDefault = expType === 'special' ? DEFAULT_TOUR_SETTINGS.specialPackageName : DEFAULT_TOUR_SETTINGS.gongfuPackageName;
                const mappedStatus = rawSt === 'confirmed'
                    ? 'Paid & Confirmed'
                    : (rawSt === 'cancelled' || rawSt === 'canceled'
                        ? 'Cancelled'
                        : (rawSt === 'pending_card'
                            ? 'Awaiting Card Payment'
                            : ((rawSt === 'declined' || rawSt === 'card declined')
                                ? 'Card Declined'
                                : (rawSt === 'deposit_pending' ? 'Pending Verification' : (b.status || 'Pending')))));
                return {
                    id: b.id,
                    bookingId: b.id,
                    tourSlotId: b.tour_slot_id,
                    experienceType: expType,
                    tourDate: b.tour_date,
                    timeSlot: this._normalizeTourSlotTime(b.time_slot, expType),
                    customerName: b.guest_name,
                    email: b.guest_email,
                    phone: b.guest_phone || '',
                    guestCount: b.guest_count || 1,
                    guests: b.guest_count || 1,
                    packageName: String(b.package_name || pkgDefault).replace(/^\s*0?[12]\.\s*/, ''),
                    totalPrice: Number(b.total_price) || 0,
                    price: Number(b.total_price) || 0,
                    currencyCode: b.currency_code || 'USD',
                    totalInCurrency: Number(b.total_in_currency) || 0,
                    paymentMethod: b.payment_method || 'bank',
                    status: mappedStatus,
                    notes: b.notes || '',
                    slipImage: b.slip_image || '',
                    type: 'tour',
                    date: b.created_at ? new Date(b.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Recent',
                    bookingDate: b.created_at
                };
            });
            const cleanNonTourBookings = (this.state.bookings || []).filter(b => {
                if (!b || b.type === 'tour') return false;
                const bId = String(b.id || '').toUpperCase();
                if (ordRes && ordRes.status === 'fulfilled') {
                    return bId.startsWith('ENQ-') || String(b.status || '').toLowerCase() === 'enquiry pending';
                }
                return true;
            });
            this.state.bookings = [...tourList, ...cleanNonTourBookings];
        }

        // Users
        if (userRes && userRes.status === 'fulfilled' && Array.isArray(userRes.value)) {
            this.state.users = userRes.value;
        }

        const ordersOk = Boolean(ordRes && ordRes.status === 'fulfilled' && Array.isArray(ordRes.value));
        const toursOk = Boolean(bookRes && bookRes.status === 'fulfilled' && Array.isArray(bookRes.value));
        if (ordersOk || toursOk) {
            this._operationalSynced = true;
            this._revenueSyncMeta = {
                ordersSource: ordersOk ? (TeaFactoryAPI._lastOrdersSource || 'turso') : 'offline',
                toursSource: toursOk ? (TeaFactoryAPI._lastToursSource || 'turso') : 'offline',
                lastSyncedAt: new Date().toISOString()
            };
        }
        return { ordersOk, toursOk };
    }

    async syncOperationalData(force = false) {
        if (typeof TeaFactoryAPI === 'undefined') return false;
        if (this._operationalSynced && !force) return true;
        if (this._operationalSyncPromise) return this._operationalSyncPromise;
        this._operationalSyncPromise = (async () => {
            try {
                const [boxRes, inqRes, ordRes, bookRes, userRes] = await Promise.allSettled([
                    TeaFactoryAPI.fetchBoxes(),
                    TeaFactoryAPI.fetchInquiries(),
                    TeaFactoryAPI.fetchOrders(),
                    TeaFactoryAPI.fetchTourBookings(),
                    TeaFactoryAPI.fetchUsers()
                ]);
                const res = this._applyOperationalResponses({ boxRes, inqRes, ordRes, bookRes, userRes });
                this.saveState();
                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('tea_store_synced', { detail: this.state }));
                }
                return res.ordersOk || res.toursOk;
            } catch (e) {
                console.warn('🌿 [Store] Operational sync notice:', e.message);
                return false;
            } finally {
                this._operationalSyncPromise = null;
            }
        })();
        return this._operationalSyncPromise;
    }

    // Synchronize Store state with the Backend SQLite/Turso Database in a Single Parallel Wave
    async syncWithBackend() {
        if (typeof TeaFactoryAPI === 'undefined') return;
        if (this._activeSyncPromise) return this._activeSyncPromise;
        this._activeSyncPromise = (async () => {
        try {
            const prodSeqAtStart = this._productsMutationSeq;
            const themeSeqAtStart = this._themeMutationSeq || 0;
            const includeOps = Boolean(this._operationalSynced || this._needsOperationalSync());
            const tourSettingsPromise = (TeaFactoryAPI && typeof TeaFactoryAPI._fetchPublicJson === 'function')
                ? TeaFactoryAPI._fetchPublicJson('/tours/settings').catch(() => null)
                : fetch('/api/tours/settings').then(r => r.json()).catch(() => null);
            const [
                prodRes, boxRes, tourRes, revRes, googRevRes,
                annRes, inqRes, ordRes, bookRes, userRes,
                tourCfgRes, couponRes, traceRes, availRes, themeRes
            ] = await Promise.allSettled([
                (this._productsFastPromise ? this._productsFastPromise.then(() => null) : TeaFactoryAPI.fetchProducts()),
                includeOps ? TeaFactoryAPI.fetchBoxes() : Promise.resolve(null),
                TeaFactoryAPI.fetchTourSlots(),
                TeaFactoryAPI.fetchReviews(),
                TeaFactoryAPI.fetchGoogleReviews(),
                TeaFactoryAPI.fetchAnnouncements(),
                includeOps ? TeaFactoryAPI.fetchInquiries() : Promise.resolve(null),
                includeOps ? TeaFactoryAPI.fetchOrders() : Promise.resolve(null),
                includeOps ? TeaFactoryAPI.fetchTourBookings() : Promise.resolve(null),
                includeOps ? TeaFactoryAPI.fetchUsers() : Promise.resolve(null),
                tourSettingsPromise,
                TeaFactoryAPI.fetchCoupons ? TeaFactoryAPI.fetchCoupons() : Promise.resolve(null),
                TeaFactoryAPI.fetchTraceabilityBatches ? TeaFactoryAPI.fetchTraceabilityBatches() : Promise.resolve(null),
                TeaFactoryAPI.fetchTourAvailability ? TeaFactoryAPI.fetchTourAvailability() : Promise.resolve(null),
                (this._themeFastPromise ? this._themeFastPromise.then(() => null) : (TeaFactoryAPI.fetchThemeConfig ? TeaFactoryAPI.fetchThemeConfig() : Promise.resolve(null)))
            ]);

            if (themeRes && themeRes.status === 'fulfilled' && themeRes.value && themeRes.value.configured && themeSeqAtStart === (this._themeMutationSeq || 0)) {
                this._applyServerThemeConfig(themeRes.value);
            }

            // 1. Sync Products (only apply if no local product write happened mid-flight)
            if (prodRes.status === 'fulfilled' && Array.isArray(prodRes.value) && prodSeqAtStart === this._productsMutationSeq) {
                this._applyServerProducts(prodRes.value, false);
            }

            // 2. Sync Operational Tables (Orders, Tour Bookings, Users, Inquiries, Collector Boxes) when authorized or needed
            if (includeOps) {
                this._applyOperationalResponses({ boxRes, inqRes, ordRes, bookRes, userRes });
            } else if (!this._revenueSyncMeta) {
                this._revenueSyncMeta = {
                    ordersSource: 'deferred',
                    toursSource: 'deferred',
                    lastSyncedAt: null
                };
            }

            // 3. Sync Tour Slots across both Tour Experiences
            if (tourRes.status === 'fulfilled' && Array.isArray(tourRes.value)) {
                const rawSlots = tourRes.value;
                if (this._isLegacyTourSlotSet(rawSlots)) {
                    this.resetTourSlots();
                } else {
                    const cat = this.getTourExperienceCatalog();
                    this.state.tourSlots = rawSlots.map(s => {
                        const exp = this.resolveTourExperienceType(s.experience_type || s.category || s.name || s.package, s.time_slot || s.timeSlot || s.time);
                        const meta = exp === 'special' ? cat.special : cat.gongfu;
                        const rawCap = Number(s.max_capacity);
                        const maxCap = (rawCap === 8 || rawCap === 12 || !rawCap) ? meta.maxCapacity : rawCap;
                        const time = this._normalizeTourSlotTime(s.time_slot || s.timeSlot || s.time || (exp === 'special' ? '9:30 AM' : DEFAULT_GONGFU_TOUR_SLOTS[0]), exp);
                        const pkg = String(s.name || s.package || meta.packageName).replace(/^\s*0?[12]\.\s*/, '').trim();
                        const priceUsd = Number(s.price_usd || s.price || meta.priceUsd);
                        return {
                            id: s.id,
                            experienceType: exp,
                            category: s.category || (exp === 'special' ? 'special_experience' : 'gongfu_experience'),
                            timeSlot: time,
                            time_slot: time,
                            package: pkg,
                            name: pkg,
                            status: s.status === 'Booked' ? 'Booked' : 'Available',
                            booking: s.booking || null,
                            tour_date: s.tour_date || 'Daily',
                            price: priceUsd,
                            price_lkr: Number(s.price_lkr) || Math.round(priceUsd * 305),
                            max_capacity: maxCap,
                            booked_seats: 0
                        };
                    });
                }
            }

            // 4. Sync Reviews
            if (revRes.status === 'fulfilled' && revRes.value && Array.isArray(revRes.value.data)) {
                this.state.reviews = revRes.value.data.map(r => ({
                    id: r.id,
                    name: r.author,
                    author: r.author,
                    role: r.role,
                    location: r.location,
                    rating: Number(r.rating) || 5,
                    title: r.title,
                    comment: r.content,
                    content: r.content,
                    experienceType: r.role || 'Single-Estate Experience',
                    date: r.date_str
                }));
            }

            // 4b. Sync Google Business Profile Reviews
            if (googRevRes.status === 'fulfilled' && googRevRes.value && googRevRes.value.success) {
                const gr = googRevRes.value;
                this.state.googleReviewsData = {
                    configured: Boolean(gr.configured),
                    placeId: gr.placeId || 'ChIJu8y8EwBj5DoRv6N-RywIPUU',
                    placeName: gr.placeName || 'Rock One Wild Tea (Pvt) Ltd',
                    formattedAddress: gr.formattedAddress || 'Wellawela, Gannilawaththa, Ettampitiya, Sri Lanka',
                    rating: Number(gr.rating || 0),
                    userRatingCount: Number(gr.userRatingCount || 0),
                    googleMapsUri: gr.googleMapsUri || 'https://maps.google.com/?cid=4989152948467442623',
                    writeReviewUri: gr.writeReviewUri || 'https://search.google.com/local/writereview?placeid=ChIJu8y8EwBj5DoRv6N-RywIPUU',
                    reviewsUri: gr.reviewsUri || gr.googleMapsUri || 'https://maps.google.com/?cid=4989152948467442623',
                    lastSyncedAt: gr.lastSyncedAt || null,
                    source: gr.source || 'google-places-v1',
                    warning: gr.warning || '',
                    distribution: gr.distribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
                    reviews: Array.isArray(gr.reviews) ? gr.reviews : []
                };
            }

            // 5. Sync Announcements
            if (annRes.status === 'fulfilled' && Array.isArray(annRes.value)) {
                this.state.announcements = annRes.value.map(a => ({
                    id: a.id,
                    tag: a.tag,
                    date: a.date_str,
                    title: a.heading,
                    content: a.content,
                    image: a.image,
                    link: a.link
                }));
            }

            // 6–9. Operational Tables (Inquiries, Orders, Tour Bookings, Users) are handled by _applyOperationalResponses above

            // 8a. Sync Tour Availability (cross-experience + 1 Group/Day locks)
            if (availRes && availRes.status === 'fulfilled' && availRes.value) {
                if (availRes.value.reservedDates) {
                    this.state.tourReservedDates = availRes.value.reservedDates;
                }
                if (availRes.value.dateSummaries) {
                    this.state.tourDateSummaries = availRes.value.dateSummaries;
                }
            }

            // 8b. Sync Tour Operations Configuration (preserving newer local Admin fields)
            try {
                const tourCfgJson = tourCfgRes && tourCfgRes.status === 'fulfilled' ? tourCfgRes.value : null;
                if (tourCfgJson && tourCfgJson.success && tourCfgJson.data) {
                    let localSaved = {};
                    try {
                        const rawLocal = localStorage.getItem('tea_factory_tour_settings');
                        if (rawLocal) localSaved = JSON.parse(rawLocal) || {};
                    } catch (e) {}
                    this.state.tourSettings = this._normalizeTourSettings({
                        ...localSaved,
                        ...tourCfgJson.data
                    });
                    localStorage.setItem('tea_factory_tour_settings', JSON.stringify(this.state.tourSettings));
                }
            } catch (tce) {}

            // 10. Sync Promotional Coupons & Vouchers
            if (couponRes && couponRes.status === 'fulfilled' && Array.isArray(couponRes.value) && couponRes.value.length > 0) {
                this.state.coupons = couponRes.value;
            }

            // 11. Sync Product Traceability Batches
            if (traceRes && traceRes.status === 'fulfilled' && Array.isArray(traceRes.value)) {
                this.state.traceabilityBatches = traceRes.value;
            }

            this.saveState();
            const syncMeta = this._revenueSyncMeta || { ordersSource: 'deferred', toursSource: 'deferred' };
            console.log(`🌿 [Store] Storefront sync complete (orders: ${syncMeta.ordersSource}, tours: ${syncMeta.toursSource}).`);

            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('tea_store_synced', { detail: this.state }));
            }
        } catch (e) {
            console.warn('🌿 [Store] Sync notice:', e.message);
        } finally {
            this._activeSyncPromise = null;
        }
        })();
        return this._activeSyncPromise;
    }

    // ── Patron / Customer User Session Management ──
    getCurrentUser() {
        try {
            if (typeof localStorage === 'undefined') return null;
            const raw = localStorage.getItem('tea_factory_patron_user');
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    setCurrentUser(userObj) {
        try {
            if (typeof localStorage !== 'undefined') {
                if (userObj) {
                    localStorage.setItem('tea_factory_patron_user', JSON.stringify(userObj));
                } else {
                    localStorage.removeItem('tea_factory_patron_user');
                }
            }
        } catch (e) {}
        return userObj;
    }

    clearCurrentUser() {
        try {
            if (typeof localStorage !== 'undefined') {
                localStorage.removeItem('tea_factory_patron_user');
            }
            if (typeof sessionStorage !== 'undefined') {
                sessionStorage.removeItem('tea_factory_patron_user');
            }
        } catch (e) {}
    }

    logoutCustomer() {
        this.clearCurrentUser();
        try {
            if (typeof window !== 'undefined') {
                if (window.google && window.google.accounts && window.google.accounts.id) {
                    if (typeof window.google.accounts.id.disableAutoSelect === 'function') {
                        window.google.accounts.id.disableAutoSelect();
                    }
                    if (typeof window.google.accounts.id.cancel === 'function') {
                        window.google.accounts.id.cancel();
                    }
                }
                window.dispatchEvent(new CustomEvent('rockone:authchange'));
            }
        } catch (e) {}
    }

    isCustomerLoggedIn() {
        const user = this.getCurrentUser();
        return !!(user && user.email);
    }
}

/**
 * REST API Client for Rock One Wild Tea Estate
 * Automatically syncs with backend database at /api/*
 */
const TeaFactoryAPI = {
    baseUrl: (typeof window !== 'undefined' && window.location && window.location.origin) 
        ? (window.location.origin.includes(':3000') || window.location.origin.includes(':5000') || window.location.origin.includes('localhost') 
            ? window.location.origin + '/api' 
            : '/api')
        : '/api',

    markPublicCacheMutated() {
        try {
            if (typeof sessionStorage !== 'undefined') {
                sessionStorage.setItem('tea_factory_public_fresh_until', String(Date.now() + 45000));
            }
        } catch (_) {}
    },

    _shouldBypassPublicEdgeCache() {
        try {
            if (typeof sessionStorage !== 'undefined') {
                if (sessionStorage.getItem('tea_factory_admin_auth') === 'true') return true;
                const until = Number(sessionStorage.getItem('tea_factory_public_fresh_until') || 0);
                if (until > Date.now()) return true;
            }
        } catch (_) {}
        return false;
    },

    async _fetchJsonNoCache(path) {
        const sep = path.includes('?') ? '&' : '?';
        const res = await fetch(`${this.baseUrl}${path}${sep}_t=${Date.now()}`, {
            cache: 'no-store'
        });
        return await res.json();
    },

    async _fetchPublicJson(path) {
        if (this._shouldBypassPublicEdgeCache()) {
            const sep = path.includes('?') ? '&' : '?';
            const res = await fetch(`${this.baseUrl}${path}${sep}fresh=1&_t=${Date.now()}`, {
                cache: 'no-store'
            });
            return await res.json();
        }
        const res = await fetch(`${this.baseUrl}${path}`, {
            cache: 'default'
        });
        return await res.json();
    },

    async isOnline() {
        try {
            const res = await fetch(`${this.baseUrl}/health?_t=${Date.now()}`, {
                method: 'GET',
                cache: 'no-store',
                signal: AbortSignal.timeout(6000)
            });
            const data = await res.json();
            return data && data.status === 'online';
        } catch (e) {
            return false;
        }
    },

    async fetchProducts() {
        try {
            const json = await this._fetchPublicJson('/products');
            return json && json.success ? json.data : null;
        } catch (e) {
            return null;
        }
    },

    async fetchGallery() {
        try {
            const json = await this._fetchPublicJson('/gallery');
            return json && json.success ? json.data : null;
        } catch (e) {
            return null;
        }
    },

    async createGalleryImage(imageObj) {
        try {
            this.markPublicCacheMutated();
            const res = await fetch(`${this.baseUrl}/gallery`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                cache: 'no-store',
                body: JSON.stringify({ image: imageObj })
            });
            const text = await res.text();
            try {
                const json = JSON.parse(text);
                if (!res.ok && json.success === undefined) {
                    return { success: false, error: json.error || `Server error (${res.status})` };
                }
                return json;
            } catch (_) {
                return { success: false, error: `Server returned HTTP ${res.status}` };
            }
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async deleteGalleryImageRemote(id) {
        try {
            this.markPublicCacheMutated();
            const res = await fetch(`${this.baseUrl}/gallery/${encodeURIComponent(id)}`, {
                method: 'DELETE',
                cache: 'no-store'
            });
            const text = await res.text();
            try {
                const json = JSON.parse(text);
                if (!res.ok && json.success === undefined) {
                    return { success: false, error: json.error || `Server error (${res.status})` };
                }
                return json;
            } catch (_) {
                return { success: false, error: `Server returned HTTP ${res.status}` };
            }
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async fetchBoxes() {
        try {
            const json = await this._fetchJsonNoCache('/boxes');
            return json.success ? json.data : null;
        } catch (e) {
            return null;
        }
    },

    async fetchTourSlots() {
        try {
            const json = await this._fetchJsonNoCache('/tours/slots');
            return json.success ? json.data : null;
        } catch (e) {
            return null;
        }
    },

    async fetchReviews() {
        try {
            const json = await this._fetchPublicJson('/reviews');
            return json && json.success ? json : null;
        } catch (e) {
            return null;
        }
    },

    async fetchGoogleReviews(forceRefresh = false) {
        try {
            const json = forceRefresh
                ? await this._fetchJsonNoCache('/reviews/google?refresh=1')
                : await this._fetchPublicJson('/reviews/google');
            return json && json.success ? json : null;
        } catch (e) {
            return null;
        }
    },

    async syncGoogleReviews() {
        try {
            const res = await fetch(`${this.baseUrl}/reviews/google/sync`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                cache: 'no-store'
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async createReview(payload) {
        try {
            const res = await fetch(`${this.baseUrl}/reviews`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async deleteReview(id) {
        try {
            const res = await fetch(`${this.baseUrl}/reviews/${encodeURIComponent(id)}`, {
                method: 'DELETE'
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async fetchOrders() {
        try {
            const json = await this._fetchJsonNoCache('/orders');
            if (json && json.success && Array.isArray(json.data)) {
                this._lastOrdersSource = json.source || 'turso';
                return json.data;
            }
            this._lastOrdersSource = 'error';
            return null;
        } catch (e) {
            this._lastOrdersSource = 'offline';
            return null;
        }
    },

    async fetchTourBookings() {
        try {
            const json = await this._fetchJsonNoCache('/tours/bookings');
            if (json && json.success && Array.isArray(json.data)) {
                this._lastToursSource = json.source || 'turso';
                return json.data;
            }
            this._lastToursSource = 'error';
            return null;
        } catch (e) {
            this._lastToursSource = 'offline';
            return null;
        }
    },

    async fetchUsers() {
        try {
            const json = await this._fetchJsonNoCache('/users');
            return json.success && Array.isArray(json.data) ? json.data : [];
        } catch (e) {
            return [];
        }
    },

    async fetchAnnouncements() {
        try {
            const json = await this._fetchPublicJson('/announcements');
            return json && json.success ? json.data : null;
        } catch (e) {
            return null;
        }
    },

    async createOrder(orderPayload) {
        try {
            const res = await fetch(`${this.baseUrl}/orders`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(orderPayload)
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async submitOrderSlip(orderId, slipImage) {
        try {
            const res = await fetch(`${this.baseUrl}/orders/${encodeURIComponent(orderId)}/slip`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ slip_image: slipImage })
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async dispatchOrder(orderId, dispatchPayload) {
        try {
            const res = await fetch(`${this.baseUrl}/orders/${encodeURIComponent(orderId)}/dispatch`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dispatchPayload)
            });
            const text = await res.text();
            let parsed = null;
            try { parsed = text ? JSON.parse(text) : {}; } catch (_) {}
            if (!res.ok) {
                return {
                    success: false,
                    status: res.status,
                    error: (parsed && parsed.error) || `HTTP ${res.status}: ${res.statusText || 'Dispatch API error'}`
                };
            }
            return parsed || { success: true };
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async deleteOrder(orderId) {
        try {
            const res = await fetch(`${this.baseUrl}/orders/${encodeURIComponent(orderId)}`, {
                method: 'DELETE',
                cache: 'no-store'
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async deleteTourBooking(bookingId) {
        try {
            const res = await fetch(`${this.baseUrl}/tours/bookings/${encodeURIComponent(bookingId)}`, {
                method: 'DELETE',
                cache: 'no-store'
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async bookTour(bookingPayload) {
        try {
            const res = await fetch(`${this.baseUrl}/tours/book`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(bookingPayload)
            });
            const json = await res.json();
            return { ...json, status: res.status };
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async fetchTourAvailability(date = '') {
        try {
            const q = date ? `/tours/availability?date=${encodeURIComponent(date)}` : '/tours/availability';
            const json = await this._fetchJsonNoCache(q);
            return json && json.success ? json : null;
        } catch (e) {
            return null;
        }
    },

    async cancelTourBookingRemote(bookingId, reason = 'Cancelled by Admin') {
        try {
            const res = await fetch(`${this.baseUrl}/tours/bookings/${encodeURIComponent(bookingId)}/cancel`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reason })
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async fetchInquiries() {
        try {
            const res = await fetch(`${this.baseUrl}/inquiries`);
            const json = await res.json();
            return json.success ? json.data : null;
        } catch (e) {
            return null;
        }
    },

    async submitInquiry(inquiryPayload) {
        try {
            const res = await fetch(`${this.baseUrl}/inquiries`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(inquiryPayload)
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async updateInquiryStatus(id, status) {
        try {
            const res = await fetch(`${this.baseUrl}/inquiries/${encodeURIComponent(id)}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status })
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async deleteInquiry(id) {
        try {
            const res = await fetch(`${this.baseUrl}/inquiries/${encodeURIComponent(id)}`, {
                method: 'DELETE'
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async submitReview(reviewPayload) {
        try {
            const res = await fetch(`${this.baseUrl}/reviews`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(reviewPayload)
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async createAnnouncement(announcement) {
        try {
            const res = await fetch(`${this.baseUrl}/announcements`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(announcement)
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async deleteAnnouncement(id) {
        try {
            const res = await fetch(`${this.baseUrl}/announcements/${encodeURIComponent(id)}`, {
                method: 'DELETE'
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async _prepareProductPayload(product) {
        const wire = { ...(product || {}) };
        // Remove duplicate image arrays from wire body (server restores gallery & brewing_guide.images from images)
        delete wire.gallery;
        if (wire.brewing_guide && typeof wire.brewing_guide === 'object') {
            const bgCopy = { ...wire.brewing_guide };
            delete bgCopy.images;
            wire.brewing_guide = bgCopy;
        }

        const imgs = Array.isArray(wire.images) ? [...wire.images] : (wire.image ? [wire.image] : []);
        const VERCEL_SAFE_BYTES = 3.0 * 1024 * 1024;
        let payloadStr = JSON.stringify(wire);

        if (payloadStr.length > VERCEL_SAFE_BYTES && typeof window !== 'undefined' && typeof window.optimizeDataUrlImage === 'function') {
            const dataIndices = imgs.map((s, idx) => (typeof s === 'string' && s.startsWith('data:image/')) ? idx : -1).filter(i => i >= 0);
            if (dataIndices.length > 0) {
                const perImgTarget = Math.max(45 * 1024, Math.floor((2.5 * 1024 * 1024) / (dataIndices.length + 1)));
                const oldCover = wire.image;
                let coverMapped = false;
                for (const idx of dataIndices) {
                    try {
                        const shrunk = await window.optimizeDataUrlImage(imgs[idx], {
                            maxW: 840,
                            maxH: 840,
                            targetBytes: perImgTarget,
                            hardMaxBytes: Math.max(perImgTarget * 2, 180 * 1024)
                        });
                        if (!coverMapped && imgs[idx] === oldCover) {
                            wire.image = shrunk;
                            coverMapped = true;
                        }
                        imgs[idx] = shrunk;
                    } catch (_) {}
                }
                if (!coverMapped && typeof wire.image === 'string' && wire.image.startsWith('data:image/')) {
                    try {
                        wire.image = await window.optimizeDataUrlImage(wire.image, {
                            maxW: 840,
                            maxH: 840,
                            targetBytes: perImgTarget,
                            hardMaxBytes: Math.max(perImgTarget * 2, 180 * 1024)
                        });
                    } catch (_) {}
                }
                wire.images = imgs;
                payloadStr = JSON.stringify(wire);
            }
        }
        return payloadStr;
    },

    async _sendProductRequest(method, path, product) {
        try {
            this.markPublicCacheMutated();
            const bodyStr = await this._prepareProductPayload(product);
            const res = await fetch(`${this.baseUrl}${path}`, {
                method,
                headers: { 'Content-Type': 'application/json' },
                cache: 'no-store',
                body: bodyStr
            });
            const text = await res.text();
            try {
                const json = JSON.parse(text);
                if (!res.ok && json.success === undefined) {
                    return { success: false, error: json.error || `Server error (${res.status})` };
                }
                return json;
            } catch (_) {
                if (res.status === 413) {
                    return {
                        success: false,
                        error: 'Product photos total size exceeds the 4.5MB Vercel upload limit. Please remove a few extra photos or upload smaller images.'
                    };
                }
                return { success: false, error: `Server returned HTTP ${res.status}` };
            }
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async createProduct(product) {
        return this._sendProductRequest('POST', '/products', product);
    },

    async updateProduct(id, product) {
        return this._sendProductRequest('PUT', `/products/${encodeURIComponent(id)}`, product);
    },

    async deleteProduct(id) {
        try {
            const res = await fetch(`${this.baseUrl}/products/${encodeURIComponent(id)}`, {
                method: 'DELETE',
                cache: 'no-store'
            });
            const text = await res.text();
            try {
                const json = JSON.parse(text);
                if (!res.ok && json.success === undefined) {
                    return { success: false, error: json.error || `Server error (${res.status})` };
                }
                return json;
            } catch (_) {
                return { success: false, error: `Server returned HTTP ${res.status}` };
            }
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async createBox(payload) {
        try {
            const res = await fetch(`${this.baseUrl}/boxes`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async updateBox(number, payload) {
        try {
            const res = await fetch(`${this.baseUrl}/boxes/${encodeURIComponent(number)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async deleteBox(number) {
        try {
            const res = await fetch(`${this.baseUrl}/boxes/${encodeURIComponent(number)}`, {
                method: 'DELETE'
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async getGoogleConfig() {
        try {
            const res = await fetch(`${this.baseUrl}/auth/google/config`);
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async getGoogleAuthUrl(originOverride) {
        try {
            const origin = originOverride || (typeof window !== 'undefined' && window.location && window.location.origin 
                ? window.location.origin 
                : 'https://www.rockonewild.com');
            const res = await fetch(`${this.baseUrl}/auth/google/url?origin=${encodeURIComponent(origin)}`);
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async verifyAuthToken(tokenOrPayload) {
        try {
            const payload = (tokenOrPayload && typeof tokenOrPayload === 'object')
                ? tokenOrPayload
                : { token: tokenOrPayload };
            const res = await fetch(`${this.baseUrl}/auth/verify-token`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async verifyGoogleCredential(credential) {
        try {
            const res = await fetch(`${this.baseUrl}/auth/google/verify-credential`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ credential })
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async loginCustomer(credentials) {
        try {
            const res = await fetch(`${this.baseUrl}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(credentials)
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async registerCustomer(userData) {
        try {
            const res = await fetch(`${this.baseUrl}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async logoutCustomer() {
        try {
            const res = await fetch(`${this.baseUrl}/auth/logout`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async createUser(userData) {
        try {
            const res = await fetch(`${this.baseUrl}/users`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async updateUser(id, updates) {
        try {
            const res = await fetch(`${this.baseUrl}/users/${encodeURIComponent(id)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updates)
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async deleteUser(id) {
        try {
            const res = await fetch(`${this.baseUrl}/users/${encodeURIComponent(id)}`, {
                method: 'DELETE'
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async resetUserPassword(id, newPassword, sendEmail = true) {
        try {
            const res = await fetch(`${this.baseUrl}/users/${encodeURIComponent(id)}/reset-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ newPassword, sendEmail })
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async subscribeNewsletter(email) {
        try {
            const res = await fetch(`${this.baseUrl}/newsletter/subscribe`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    // Coupons CRUD
    async fetchCoupons() {
        try {
            const json = await this._fetchPublicJson('/coupons');
            return json && json.success ? json.data : null;
        } catch (e) {
            return null;
        }
    },

    async createCoupon(data) {
        try {
            const res = await fetch(`${this.baseUrl}/coupons`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async updateCoupon(id, updates) {
        try {
            const res = await fetch(`${this.baseUrl}/coupons/${encodeURIComponent(id)}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updates)
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async deleteCoupon(id) {
        try {
            const res = await fetch(`${this.baseUrl}/coupons/${encodeURIComponent(id)}`, {
                method: 'DELETE'
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    // Product Traceability Batches CRUD & QR Helpers
    async fetchTraceabilityBatches() {
        try {
            const json = await this._fetchPublicJson('/traceability');
            return json && json.success ? json.data : null;
        } catch (e) {
            return null;
        }
    },

    async fetchNextBatchNumber() {
        try {
            const json = await this._fetchJsonNoCache('/traceability/next-batch-number');
            return json.success ? json.batch_number : null;
        } catch (e) {
            return null;
        }
    },

    async createTraceabilityBatch(payload) {
        try {
            const res = await fetch(`${this.baseUrl}/traceability`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async updateTraceabilityBatch(id, payload) {
        try {
            const res = await fetch(`${this.baseUrl}/traceability/${encodeURIComponent(id)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async activateTraceabilityBatch(id, makeActive = true) {
        try {
            const res = await fetch(`${this.baseUrl}/traceability/${encodeURIComponent(id)}/activate`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ is_active_on_shop: Boolean(makeActive) })
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async deleteTraceabilityBatch(id) {
        try {
            const res = await fetch(`${this.baseUrl}/traceability/${encodeURIComponent(id)}`, {
                method: 'DELETE'
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async fetchBatchQrPreview(batchSlug, baseUrl = '') {
        try {
            const params = new URLSearchParams({ format: 'dataurl', batch: batchSlug });
            if (baseUrl) params.set('baseUrl', baseUrl);
            const res = await fetch(`${this.baseUrl}/traceability/qr?${params.toString()}`);
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    // Hero Slides Persistence
    async fetchHeroSlides() {
        try {
            const json = await this._fetchPublicJson('/hero-slides');
            return json && json.success ? json.data : null;
        } catch (e) {
            return null;
        }
    },

    async createHeroSlide(slide) {
        try {
            this.markPublicCacheMutated();
            const res = await fetch(`${this.baseUrl}/hero-slides`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                cache: 'no-store',
                body: JSON.stringify({ slide })
            });
            const text = await res.text();
            try {
                const json = JSON.parse(text);
                if (!res.ok && json.success === undefined) {
                    return { success: false, error: json.error || `Server error (${res.status})` };
                }
                return json;
            } catch (_) {
                return { success: false, error: `Server returned HTTP ${res.status}` };
            }
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async updateHeroSlideRemote(id, slide) {
        try {
            this.markPublicCacheMutated();
            const res = await fetch(`${this.baseUrl}/hero-slides/${encodeURIComponent(id)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                cache: 'no-store',
                body: JSON.stringify({ slide })
            });
            const text = await res.text();
            try {
                const json = JSON.parse(text);
                if (!res.ok && json.success === undefined) {
                    return { success: false, error: json.error || `Server error (${res.status})` };
                }
                return json;
            } catch (_) {
                return { success: false, error: `Server returned HTTP ${res.status}` };
            }
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async deleteHeroSlideRemote(id) {
        try {
            this.markPublicCacheMutated();
            const res = await fetch(`${this.baseUrl}/hero-slides/${encodeURIComponent(id)}`, {
                method: 'DELETE',
                cache: 'no-store'
            });
            const text = await res.text();
            try {
                const json = JSON.parse(text);
                if (!res.ok && json.success === undefined) {
                    return { success: false, error: json.error || `Server error (${res.status})` };
                }
                return json;
            } catch (_) {
                return { success: false, error: `Server returned HTTP ${res.status}` };
            }
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async saveHeroSlides(slides) {
        try {
            this.markPublicCacheMutated();
            const res = await fetch(`${this.baseUrl}/hero-slides/sync`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                cache: 'no-store',
                body: JSON.stringify({ slides })
            });
            const text = await res.text();
            try {
                const json = JSON.parse(text);
                if (!res.ok && json.success === undefined) {
                    return { success: false, error: json.error || `Server error (${res.status})` };
                }
                return json;
            } catch (_) {
                return { success: false, error: `Server returned HTTP ${res.status}` };
            }
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    // Tea Experience Photography Persistence
    _parseTourGalleryHttpResponse(res, text) {
        if (res.status === 404) {
            return {
                success: false,
                error: 'Server restart required: route /api/tours/gallery returned 404. Stop (Ctrl+C) and restart "node server/server.js" locally (or redeploy Vercel), then try again.'
            };
        }
        try {
            const json = JSON.parse(text);
            if (!res.ok && json.success === undefined) {
                return { success: false, error: json.error || `Server error (${res.status})` };
            }
            return json;
        } catch (_) {
            return { success: false, error: `Server returned HTTP ${res.status}` };
        }
    },

    async fetchTourGallery() {
        try {
            const json = await this._fetchPublicJson('/tours/gallery');
            return json && json.success ? json.data : null;
        } catch (e) {
            return null;
        }
    },

    async createTourPhoto(photo) {
        try {
            this.markPublicCacheMutated();
            const res = await fetch(`${this.baseUrl}/tours/gallery`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                cache: 'no-store',
                body: JSON.stringify({ photo })
            });
            const text = await res.text();
            return this._parseTourGalleryHttpResponse(res, text);
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async updateTourPhotoRemote(id, photo) {
        try {
            this.markPublicCacheMutated();
            const res = await fetch(`${this.baseUrl}/tours/gallery/${encodeURIComponent(id)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                cache: 'no-store',
                body: JSON.stringify({ photo })
            });
            const text = await res.text();
            return this._parseTourGalleryHttpResponse(res, text);
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async deleteTourPhotoRemote(id) {
        try {
            this.markPublicCacheMutated();
            const res = await fetch(`${this.baseUrl}/tours/gallery/${encodeURIComponent(id)}`, {
                method: 'DELETE',
                cache: 'no-store'
            });
            const text = await res.text();
            return this._parseTourGalleryHttpResponse(res, text);
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async fetchThemeConfig() {
        try {
            return await this._fetchPublicJson('/themes');
        } catch (e) {
            return null;
        }
    },

    async saveThemeConfig(themePayload) {
        try {
            this.markPublicCacheMutated();
            const res = await fetch(`${this.baseUrl}/themes`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                cache: 'no-store',
                body: JSON.stringify(themePayload)
            });
            return await res.json();
        } catch (e) {
            return { success: false, error: e.message };
        }
    },

    async saveTourGallery(items) {
        try {
            this.markPublicCacheMutated();
            const res = await fetch(`${this.baseUrl}/tours/gallery/sync`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                cache: 'no-store',
                body: JSON.stringify({ items })
            });
            const text = await res.text();
            return this._parseTourGalleryHttpResponse(res, text);
        } catch (e) {
            return { success: false, error: e.message };
        }
    }
};

// Export as global so we can access it across modules
if (typeof window !== 'undefined') {
    window.TeaFactoryAPI = TeaFactoryAPI;
    window.TeaFactoryStore = new TeaFactoryStore();
} else if (typeof module !== 'undefined' && module.exports) {
    module.exports = { TeaFactoryStore, TeaFactoryAPI };
}

