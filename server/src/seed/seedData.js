const path = require('path');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const MaterialCategory = require('../models/MaterialCategory');
const ProjectSite = require('../models/ProjectSite');
const MaterialListing = require('../models/MaterialListing');
const ExchangeRequest = require('../models/ExchangeRequest');
const AssessmentLog = require('../models/AssessmentLog');
const { assessBatch } = require('../services/aiBridge');
const { SAMPLES_DIR, ANNOTATED_DIR } = require('../middleware/upload');
const { CATEGORIES } = require('../config/catalog');
const { normalizeAiAssessment } = require('../utils/assessmentMapper');

function buildStaticFallbackAssessment(sampleFilename, category, quantity) {
  const cat = CATEGORIES.find((c) => c.slug === category) || CATEGORIES[0];
  const virginTotal = Math.round(cat.virginUnitPrice * quantity * 100) / 100;
  const predUnit = Math.round(cat.virginUnitPrice * 0.64 * 100) / 100;
  return {
    originalImageUrl: `/uploads/samples/${sampleFilename}`,
    annotatedImageUrl: `/uploads/samples/${sampleFilename}`,
    vision: {
      engine_mode: 'opencv_roi_pipeline',
      detected_category: category,
      detections: [],
      surface_metrics: {
        surface_wear_pct: 12.5,
        rust_or_damage_pct: 6.4,
        edge_density_pct: 6.1,
        structural_integrity_score: 86.2,
        sharpness_score: 82.0,
        color_uniformity_score: 84.0,
      },
    },
    valuation: {
      reusability_score: 83.4,
      grade: 'Grade A',
      grade_label: 'Direct Structural Reuse',
      recommendation: 'Verified surplus suitable for immediate structural deployment.',
      predicted_recovery_ratio: 0.64,
      predicted_unit_price: predUnit,
      predicted_total_value: Math.round(predUnit * quantity * 100) / 100,
      virgin_unit_price: cat.virginUnitPrice,
      virgin_total_value: virginTotal,
      buyer_savings_pct: 36,
      co2_saved_kg: Math.round(quantity * cat.co2KgPerUnit * 0.9),
      confidence_range_total: {
        low: Math.round(predUnit * quantity * 0.9),
        high: Math.round(predUnit * quantity * 1.1),
      },
    },
  };
}

async function seedIfEmpty() {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    return;
  }

  console.log('[Seed] Initializing ReclaimBuild demo dataset...');
  await MaterialCategory.insertMany(CATEGORIES);

  const demoPasswordHash = await bcrypt.hash('Demo@123', 10);

  const [supplier1, supplier2, buyer1, manager1, admin1] = await User.insertMany([
    {
      name: 'Arjun Mehta',
      email: 'supplier@apexbuild.com',
      passwordHash: demoPasswordHash,
      role: 'supplier',
      companyName: 'Apex Structural Builders',
      location: 'Austin Tech Corridor',
      licenseNumber: 'GC-TX-88421',
      phone: '+1 (512) 555-0148',
      verified: true,
    },
    {
      name: 'Elena Vance',
      email: 'elena@harborinfra.com',
      passwordHash: demoPasswordHash,
      role: 'supplier',
      companyName: 'Harbor Civil Infrastructure',
      location: 'Dallas North Hub',
      licenseNumber: 'GC-TX-77109',
      phone: '+1 (214) 555-0192',
      verified: true,
    },
    {
      name: 'Marcus Chen',
      email: 'buyer@metroconstruct.com',
      passwordHash: demoPasswordHash,
      role: 'buyer',
      companyName: 'MetroLine Constructors',
      location: 'Austin Downtown',
      licenseNumber: 'BLD-TX-49102',
      phone: '+1 (512) 555-0174',
      verified: true,
    },
    {
      name: 'Priya Nair',
      email: 'manager@greenstruct.com',
      passwordHash: demoPasswordHash,
      role: 'manager',
      companyName: 'GreenStruct Audit Partners',
      location: 'Central Regional Hub',
      licenseNumber: 'LEED-AP-3319',
      phone: '+1 (512) 555-0115',
      verified: true,
    },
    {
      name: 'System Administrator',
      email: 'admin@reclaimbuild.io',
      passwordHash: demoPasswordHash,
      role: 'admin',
      companyName: 'ReclaimBuild Platform Ops',
      location: 'Cloud HQ',
      licenseNumber: 'ADM-0001',
      phone: '+1 (800) 555-0100',
      verified: true,
    },
  ]);

  const [site1, site2, site3] = await ProjectSite.insertMany([
    {
      name: 'Riverfront Commercial Tower Phase II',
      code: 'SITE-AUS-01',
      companyName: 'Apex Structural Builders',
      city: 'Austin',
      managerId: manager1._id,
      status: 'active',
      targetRecoveryRate: 80,
      totalWasteIdentifiedTons: 148,
      totalRecoveredTons: 116,
    },
    {
      name: 'Northgate Transit Logistics Park',
      code: 'SITE-DAL-04',
      companyName: 'Harbor Civil Infrastructure',
      city: 'Dallas',
      managerId: manager1._id,
      status: 'active',
      targetRecoveryRate: 75,
      totalWasteIdentifiedTons: 112,
      totalRecoveredTons: 81,
    },
    {
      name: 'Eastside Mixed-Use Residential Block',
      code: 'SITE-HOU-02',
      companyName: 'Apex Structural Builders',
      city: 'Houston',
      managerId: manager1._id,
      status: 'active',
      targetRecoveryRate: 78,
      totalWasteIdentifiedTons: 94,
      totalRecoveredTons: 68,
    },
  ]);

  const seedSpecs = [
    {
      sku: 'RB-STR-10421',
      title: 'W12x40 Structural Steel I-Beams (Surplus Podium Lot)',
      category: 'structural_steel',
      categoryLabel: 'Structural Steel Beams',
      supplier: supplier1,
      site: site1,
      city: 'Austin',
      quantity: 14,
      availableQuantity: 14,
      unit: 'tons',
      ageYears: 1.1,
      exposureLevel: 'outdoor_tarped',
      sampleFile: 'sample-steel-beams.jpg',
      status: 'available',
      conditionNotes: 'Mill test certificates available. Minimal surface oxidation near ends.',
    },
    {
      sku: 'RB-BRK-10422',
      title: 'Kiln-Fired Red Clay Facing Bricks (Shrink-Wrapped Pallets)',
      category: 'bricks_masonry',
      categoryLabel: 'Clay Bricks & Masonry',
      supplier: supplier1,
      site: site1,
      city: 'Austin',
      quantity: 4500,
      availableQuantity: 4500,
      unit: 'units',
      ageYears: 0.6,
      exposureLevel: 'indoor_covered',
      sampleFile: 'sample-clay-bricks.jpg',
      status: 'available',
      conditionNotes: 'Unused facade over-order kept on original wooden pallets.',
    },
    {
      sku: 'RB-TIM-10423',
      title: 'Phenolic-Faced Timber Formwork & Shuttering Planks',
      category: 'timber_formwork',
      categoryLabel: 'Timber & Formwork Planks',
      supplier: supplier2,
      site: site2,
      city: 'Dallas',
      quantity: 180,
      availableQuantity: 180,
      unit: 'sq.m',
      ageYears: 2.0,
      exposureLevel: 'outdoor_tarped',
      sampleFile: 'sample-timber-planks.jpg',
      status: 'available',
      conditionNotes: 'Used across 2 slab cycles, edges sealed and stack-dried.',
    },
    {
      sku: 'RB-REB-10424',
      title: 'Fe500D TMT Reinforcement Rebar Bundles (16mm / 20mm)',
      category: 'rebar',
      categoryLabel: 'Reinforcement Rebar',
      supplier: supplier2,
      site: site2,
      city: 'Dallas',
      quantity: 9.5,
      availableQuantity: 9.5,
      unit: 'tons',
      ageYears: 2.8,
      exposureLevel: 'outdoor_exposed',
      sampleFile: 'sample-rebar-bundle.jpg',
      status: 'pending_review',
      conditionNotes: 'Light surface rust from monsoon yard storage; awaiting PM bend check.',
    },
    {
      sku: 'RB-CON-10425',
      title: 'Lightweight Autoclaved Aerated Concrete (AAC) Blocks',
      category: 'concrete_blocks',
      categoryLabel: 'Precast & AAC Blocks',
      supplier: supplier1,
      site: site3,
      city: 'Houston',
      quantity: 1200,
      availableQuantity: 1200,
      unit: 'units',
      ageYears: 0.9,
      exposureLevel: 'indoor_covered',
      sampleFile: 'sample-concrete-blocks.jpg',
      status: 'available',
      conditionNotes: 'Dry covered storage; zero chipped corners.',
    },
    {
      sku: 'RB-PIP-10426',
      title: 'Schedule-80 PVC Pressure Conduits & Drainage Pipes (110mm)',
      category: 'piping_mep',
      categoryLabel: 'PVC & Copper MEP Piping',
      supplier: supplier2,
      site: site2,
      city: 'Dallas',
      quantity: 320,
      availableQuantity: 320,
      unit: 'meters',
      ageYears: 0.5,
      exposureLevel: 'indoor_covered',
      sampleFile: 'sample-pvc-pipes.jpg',
      status: 'available',
      conditionNotes: 'Unused MEP riser surplus in 6m factory lengths.',
    },
    {
      sku: 'RB-GLS-10427',
      title: 'Double-Glazed Low-E Tempered Curtain Wall Panels',
      category: 'glass_facade',
      categoryLabel: 'Tempered Glass & Frames',
      supplier: supplier1,
      site: site1,
      city: 'Austin',
      quantity: 85,
      availableQuantity: 85,
      unit: 'sq.m',
      ageYears: 0.7,
      exposureLevel: 'indoor_covered',
      sampleFile: 'sample-glass-panels.jpg',
      status: 'pending_review',
      conditionNotes: 'Spec revision leftover stored on steel A-frame racks.',
    },
  ];

  const batchPayloads = seedSpecs.map((item) => ({
    image_path: path.join(SAMPLES_DIR, item.sampleFile),
    annotated_path: path.join(ANNOTATED_DIR, `seed-annotated-${item.sampleFile}`),
    category: item.category,
    quantity: item.quantity,
    age_years: item.ageYears,
    exposure_level: item.exposureLevel,
  }));

  let batchResults = null;
  try {
    const batchRes = await assessBatch(batchPayloads);
    if (batchRes?.ok && Array.isArray(batchRes.results)) {
      batchResults = batchRes.results;
    }
  } catch (err) {
    console.warn(`[Seed] Batch AI assessment fallback: ${err.message}`);
  }

  const createdListings = [];
  for (let i = 0; i < seedSpecs.length; i += 1) {
    const item = seedSpecs[i];
    const aiOut = batchResults?.[i]
      ? {
          originalImageUrl: `/uploads/samples/${item.sampleFile}`,
          annotatedImageUrl: `/uploads/annotated/seed-annotated-${item.sampleFile}`,
          vision: batchResults[i].vision,
          valuation: batchResults[i].valuation,
        }
      : buildStaticFallbackAssessment(item.sampleFile, item.category, item.quantity);

    const listing = await MaterialListing.create({
      sku: item.sku,
      title: item.title,
      category: item.category,
      categoryLabel: item.categoryLabel,
      supplierId: item.supplier._id,
      companyName: item.supplier.companyName,
      siteId: item.site._id,
      siteName: item.site.name,
      city: item.city,
      quantity: item.quantity,
      availableQuantity: item.availableQuantity,
      unit: item.unit,
      ageYears: item.ageYears,
      exposureLevel: item.exposureLevel,
      conditionNotes: item.conditionNotes,
      originalImageUrl: aiOut.originalImageUrl,
      annotatedImageUrl: aiOut.annotatedImageUrl,
      askingUnitPrice: aiOut.valuation.predicted_unit_price,
      aiAssessment: normalizeAiAssessment(aiOut.valuation, {
        engine_mode: aiOut.vision.engine_mode,
        surface_metrics: aiOut.vision.surface_metrics,
        detections: aiOut.vision.detections,
      }),
      status: item.status,
      reviewedBy: item.status === 'available' ? manager1._id : undefined,
      reviewNotes: item.status === 'available' ? 'Verified against site structural log' : '',
    });

    await AssessmentLog.create({
      userId: item.supplier._id,
      category: item.category,
      detectedCategory: aiOut.vision.detected_category,
      engineMode: aiOut.vision.engine_mode,
      reusabilityScore: aiOut.valuation.reusability_score,
      grade: aiOut.valuation.grade,
      predictedTotalValue: aiOut.valuation.predicted_total_value,
      co2SavedKg: aiOut.valuation.co2_saved_kg,
      surfaceMetrics: aiOut.vision.surface_metrics,
      originalImageUrl: aiOut.originalImageUrl,
      annotatedImageUrl: aiOut.annotatedImageUrl,
    });

    createdListings.push(listing);
  }

  // Create realistic exchange requests across lifecycle stages
  const steel = createdListings[0];
  const bricks = createdListings[1];
  const timber = createdListings[2];

  await ExchangeRequest.insertMany([
    {
      referenceCode: 'EXC-904112',
      listingId: steel._id,
      listingTitle: steel.title,
      category: steel.category,
      buyerId: buyer1._id,
      buyerCompany: buyer1.companyName,
      supplierId: supplier1._id,
      supplierCompany: supplier1.companyName,
      destinationProject: 'Central Civic Annex Expansion',
      destinationCity: 'Austin',
      requestedQuantity: 6,
      unit: 'tons',
      agreedUnitPrice: steel.askingUnitPrice,
      totalAmount: Math.round(6 * steel.askingUnitPrice * 100) / 100,
      estimatedCo2SavedKg: Math.round((steel.aiAssessment.co2SavedKg * 6) / 14),
      pickupDate: new Date(Date.now() + 3 * 86400000),
      notes: 'Flatbed crane pickup scheduled for 08:00 AM.',
      status: 'pending_supplier',
      timeline: [
        {
          status: 'pending_supplier',
          actorName: buyer1.name,
          actorRole: 'buyer',
          note: 'Submitted claim for 6 tons of W12x40 beams.',
        },
      ],
    },
    {
      referenceCode: 'EXC-904088',
      listingId: bricks._id,
      listingTitle: bricks.title,
      category: bricks.category,
      buyerId: buyer1._id,
      buyerCompany: buyer1.companyName,
      supplierId: supplier1._id,
      supplierCompany: supplier1.companyName,
      destinationProject: 'South Congress Infill Housing',
      destinationCity: 'Austin',
      requestedQuantity: 2000,
      unit: 'units',
      agreedUnitPrice: bricks.askingUnitPrice,
      totalAmount: Math.round(2000 * bricks.askingUnitPrice * 100) / 100,
      estimatedCo2SavedKg: Math.round((bricks.aiAssessment.co2SavedKg * 2000) / 4500),
      pickupDate: new Date(Date.now() + 1 * 86400000),
      notes: 'Supplier approved; awaiting Project Manager gate pass.',
      status: 'pending_manager',
      timeline: [
        {
          status: 'pending_supplier',
          actorName: buyer1.name,
          actorRole: 'buyer',
          note: 'Requested 2,000 palletized facing bricks.',
        },
        {
          status: 'pending_manager',
          actorName: supplier1.name,
          actorRole: 'supplier',
          note: 'Pallets staged at Gate B; forwarded for PM release.',
        },
      ],
    },
    {
      referenceCode: 'EXC-903974',
      listingId: timber._id,
      listingTitle: timber.title,
      category: timber.category,
      buyerId: buyer1._id,
      buyerCompany: buyer1.companyName,
      supplierId: supplier2._id,
      supplierCompany: supplier2.companyName,
      destinationProject: 'Metro Station Canopy Pour',
      destinationCity: 'Austin',
      requestedQuantity: 80,
      unit: 'sq.m',
      agreedUnitPrice: timber.askingUnitPrice,
      totalAmount: Math.round(80 * timber.askingUnitPrice * 100) / 100,
      estimatedCo2SavedKg: Math.round((timber.aiAssessment.co2SavedKg * 80) / 180),
      pickupDate: new Date(Date.now() - 4 * 86400000),
      notes: 'Delivered and signed off on site.',
      status: 'completed',
      timeline: [
        {
          status: 'pending_supplier',
          actorName: buyer1.name,
          actorRole: 'buyer',
          note: 'Claimed 80 sq.m shuttering planks.',
          timestamp: new Date(Date.now() - 7 * 86400000),
        },
        {
          status: 'approved',
          actorName: manager1.name,
          actorRole: 'manager',
          note: 'Verified timber moisture & structural integrity.',
          timestamp: new Date(Date.now() - 6 * 86400000),
        },
        {
          status: 'in_transit',
          actorName: supplier2.name,
          actorRole: 'supplier',
          note: 'Dispatched via Partner Freight #44.',
          timestamp: new Date(Date.now() - 5 * 86400000),
        },
        {
          status: 'completed',
          actorName: buyer1.name,
          actorRole: 'buyer',
          note: 'Received in full; recovery certificate issued.',
          timestamp: new Date(Date.now() - 4 * 86400000),
        },
      ],
    },
  ]);

  console.log('[Seed] Seeded users, sites, AI-inspected listings, and exchange workflows.');
}

module.exports = { seedIfEmpty };
