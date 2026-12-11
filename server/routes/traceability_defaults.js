/**
 * Shared Estate Traceability Defaults & Seed Record
 */

function getEstateTraceabilityDefaults() {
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
        tasting_aroma: 'Wintergreen opening into mint, oak and cedar, edged with honey.',
        tasting_strength: 'Balanced, with modest astringency and a light, snappy character.',
        tasting_finish: 'Elegant and rewarding, tapering swiftly on the palate.',
        producer_story: 'Every leaf in this batch was personally tended, hand-plucked at dawn, rolled in our small family workshop, and sealed with care. When you brew this cup, you taste the calm mountain mist of our home in Ettampitiya.',
        family_photo_url: 'images/hero_slide_1.jpg',
        estate_family_story: 'Rock One Wild Tea (Pvt) Limited is operated personally by our husband-and-wife family team in the Uva Medium highlands. Alongside crafting single-estate artisanal tea, a dedicated portion of every pack directly supports cancer care at Maharagama Apeksha Cancer Hospital in Sri Lanka.'
    };
}

function getDefaultTraceabilitySeed() {
    const defaults = getEstateTraceabilityDefaults();
    const now = new Date().toISOString();
    return {
        id: 'batch-row-2026-001',
        batch_number: 'ROW-2026-001',
        product_id: 'prod-rock-one-black-tea',
        is_active_on_shop: true,
        ...defaults,
        plucking_date: '2026-08-12',
        manufacturing_date: '2026-08-13',
        packing_date: '2026-08-16',
        best_before_date: '2028-08-16',
        created_at: now,
        updated_at: now
    };
}

module.exports = {
    getEstateTraceabilityDefaults,
    getDefaultTraceabilitySeed
};
