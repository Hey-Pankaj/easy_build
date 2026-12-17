const mongoose = require('mongoose');

const detectionSchema = new mongoose.Schema(
  {
    class_id: String,
    label: String,
    confidence: Number,
    bbox: [Number],
    source: String,
  },
  { _id: false }
);

const materialListingSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, unique: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, index: true },
    categoryLabel: { type: String, required: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    companyName: { type: String, required: true },
    siteId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProjectSite' },
    siteName: { type: String, default: 'Primary Project Depot' },
    city: { type: String, required: true, index: true },
    quantity: { type: Number, required: true, min: 1 },
    availableQuantity: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true },
    ageYears: { type: Number, default: 1.5 },
    exposureLevel: {
      type: String,
      enum: ['indoor_covered', 'outdoor_tarped', 'outdoor_exposed'],
      default: 'outdoor_tarped',
    },
    conditionNotes: { type: String, default: '' },
    originalImageUrl: { type: String, required: true },
    annotatedImageUrl: { type: String, required: true },
    askingUnitPrice: { type: Number, required: true },
    aiAssessment: {
      reusabilityScore: { type: Number, required: true },
      grade: { type: String, required: true },
      gradeLabel: { type: String, required: true },
      recommendation: { type: String, default: '' },
      engineMode: { type: String, default: 'opencv_roi_pipeline' },
      predictedRecoveryRatio: { type: Number, default: 0.65 },
      predictedUnitPrice: { type: Number, required: true },
      predictedTotalValue: { type: Number, required: true },
      virginUnitPrice: { type: Number, required: true },
      virginTotalValue: { type: Number, required: true },
      buyerSavingsPct: { type: Number, required: true },
      co2SavedKg: { type: Number, required: true },
      confidenceRangeTotal: {
        low: Number,
        high: Number,
      },
      surfaceMetrics: {
        surface_wear_pct: Number,
        rust_or_damage_pct: Number,
        edge_density_pct: Number,
        structural_integrity_score: Number,
        sharpness_score: Number,
        color_uniformity_score: Number,
      },
      detections: [detectionSchema],
    },
    status: {
      type: String,
      enum: ['pending_review', 'available', 'reserved', 'exchanged', 'rejected'],
      default: 'pending_review',
      index: true,
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MaterialListing', materialListingSchema);
