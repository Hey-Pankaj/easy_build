const mongoose = require('mongoose');

const assessmentLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    category: { type: String, required: true },
    detectedCategory: { type: String, required: true },
    engineMode: { type: String, required: true },
    reusabilityScore: { type: Number, required: true },
    grade: { type: String, required: true },
    predictedTotalValue: { type: Number, required: true },
    co2SavedKg: { type: Number, required: true },
    surfaceMetrics: { type: Object, default: {} },
    originalImageUrl: { type: String },
    annotatedImageUrl: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AssessmentLog', assessmentLogSchema);
