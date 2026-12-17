const KEY_PAIRS = [
  ['reusabilityScore', 'reusability_score'],
  ['grade', 'grade'],
  ['gradeLabel', 'grade_label'],
  ['recommendation', 'recommendation'],
  ['engineMode', 'engine_mode', 'opencv_roi_pipeline'],
  ['predictedRecoveryRatio', 'predicted_recovery_ratio', 0.65],
  ['predictedUnitPrice', 'predicted_unit_price'],
  ['predictedTotalValue', 'predicted_total_value'],
  ['virginUnitPrice', 'virgin_unit_price'],
  ['virginTotalValue', 'virgin_total_value'],
  ['buyerSavingsPct', 'buyer_savings_pct'],
  ['co2SavedKg', 'co2_saved_kg'],
  ['confidenceRangeTotal', 'confidence_range_total'],
  ['surfaceMetrics', 'surface_metrics'],
];

function normalizeAiAssessment(raw = {}, extra = {}) {
  const source = { ...raw, ...extra };
  const normalized = { detections: source.detections || [] };
  for (const [camel, snake, fallback] of KEY_PAIRS) {
    normalized[camel] = source[camel] ?? source[snake] ?? fallback;
  }
  return normalized;
}

module.exports = { normalizeAiAssessment };
