const path = require('path');
const fs = require('fs');
const MaterialCategory = require('../models/MaterialCategory');
const AssessmentLog = require('../models/AssessmentLog');
const { assessMaterial, getModelMetrics, retrainModel } = require('../services/aiBridge');
const { SAMPLES_DIR, ANNOTATED_DIR } = require('../middleware/upload');
const { SAMPLE_CATALOG } = require('../config/catalog');

exports.getSamples = async (_req, res) => {
  const available = SAMPLE_CATALOG.map((item) => ({
    ...item,
    imageUrl: `/uploads/samples/${item.filename}`,
    exists: fs.existsSync(path.join(SAMPLES_DIR, item.filename)),
  }));
  return res.json({ samples: available });
};

exports.assess = async (req, res, next) => {
  try {
    const {
      category,
      quantity = 10,
      virginUnitPrice,
      ageYears = 1.5,
      exposureLevel = 'outdoor_tarped',
      regionalDemandIndex = 1.04,
      sampleKey,
    } = req.body;

    let imagePath = null;
    let originalImageUrl = null;

    if (req.file) {
      imagePath = req.file.path;
      originalImageUrl = `/uploads/${req.file.filename}`;
    } else if (sampleKey) {
      const sample = SAMPLE_CATALOG.find((s) => s.key === sampleKey);
      if (sample) {
        const candidate = path.join(SAMPLES_DIR, sample.filename);
        if (fs.existsSync(candidate)) {
          imagePath = candidate;
          originalImageUrl = `/uploads/samples/${sample.filename}`;
        }
      }
    }

    if (!imagePath) {
      return res.status(400).json({
        error: 'Please upload a material photo or select a sample construction site image.',
      });
    }

    let baseUnitPrice = virginUnitPrice ? Number(virginUnitPrice) : null;
    if (!baseUnitPrice && category) {
      const catDoc = await MaterialCategory.findOne({ slug: category });
      if (catDoc) baseUnitPrice = catDoc.virginUnitPrice;
    }

    const annotatedFilename = `annotated-${Date.now()}-${Math.round(Math.random() * 1e5)}.jpg`;
    const annotatedPath = path.join(ANNOTATED_DIR, annotatedFilename);
    const annotatedImageUrl = `/uploads/annotated/${annotatedFilename}`;

    const aiResponse = await assessMaterial({
      image_path: imagePath,
      annotated_path: annotatedPath,
      category: category || null,
      quantity: Number(quantity) || 10,
      virgin_unit_price: baseUnitPrice,
      age_years: Number(ageYears) || 1.5,
      exposure_level: exposureLevel,
      regional_demand_index: Number(regionalDemandIndex) || 1.04,
    });

    if (!aiResponse.ok) {
      return res.status(500).json({ error: aiResponse.error || 'AI assessment failed' });
    }

    await AssessmentLog.create({
      userId: req.user?._id,
      category: category || aiResponse.vision.detected_category,
      detectedCategory: aiResponse.vision.detected_category,
      engineMode: aiResponse.vision.engine_mode,
      reusabilityScore: aiResponse.valuation.reusability_score,
      grade: aiResponse.valuation.grade,
      predictedTotalValue: aiResponse.valuation.predicted_total_value,
      co2SavedKg: aiResponse.valuation.co2_saved_kg,
      surfaceMetrics: aiResponse.vision.surface_metrics,
      originalImageUrl,
      annotatedImageUrl,
    });

    return res.json({
      vision: aiResponse.vision,
      valuation: aiResponse.valuation,
      originalImageUrl,
      annotatedImageUrl,
    });
  } catch (err) {
    next(err);
  }
};

exports.getMetrics = async (_req, res, next) => {
  try {
    const result = await getModelMetrics();
    const totalAssessments = await AssessmentLog.countDocuments();
    return res.json({
      ...result,
      totalAssessmentsRun: totalAssessments,
    });
  } catch (err) {
    next(err);
  }
};

exports.retrain = async (_req, res, next) => {
  try {
    const result = await retrainModel();
    return res.json(result);
  } catch (err) {
    next(err);
  }
};
