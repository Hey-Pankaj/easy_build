const MaterialCategory = require('../models/MaterialCategory');
const MaterialListing = require('../models/MaterialListing');
const ProjectSite = require('../models/ProjectSite');
const { normalizeAiAssessment } = require('../utils/assessmentMapper');

async function findAuthorizedListing(id, user, allowedRoles) {
  const material = await MaterialListing.findById(id);
  if (!material) return { error: { status: 404, message: 'Material listing not found' } };
  const isOwner = material.supplierId.toString() === user._id.toString();
  if (!isOwner && !allowedRoles.includes(user.role)) {
    return { error: { status: 403, message: 'Not authorized to modify this listing' } };
  }
  return { material };
}

exports.listCategories = async (_req, res, next) => {
  try {
    const categories = await MaterialCategory.find().sort({ name: 1 });
    return res.json({ categories });
  } catch (err) {
    next(err);
  }
};

exports.listMaterials = async (req, res, next) => {
  try {
    const {
      search,
      category,
      grade,
      minScore,
      maxPrice,
      city,
      status,
      mine,
      sort = 'newest',
    } = req.query;

    const filter = {};

    if (mine === 'true' && req.user) {
      filter.supplierId = req.user._id;
    } else if (status && status !== 'all') {
      filter.status = status;
    } else if (!['manager', 'admin'].includes(req.user?.role)) {
      filter.status = { $in: ['available', 'reserved'] };
    }

    if (category && category !== 'all') filter.category = category;
    if (grade && grade !== 'all') filter['aiAssessment.grade'] = grade;
    if (city && city !== 'all') filter.city = new RegExp(city, 'i');
    if (minScore) filter['aiAssessment.reusabilityScore'] = { $gte: Number(minScore) };
    if (maxPrice) filter.askingUnitPrice = { $lte: Number(maxPrice) };
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { title: regex },
        { sku: regex },
        { companyName: regex },
        { city: regex },
        { categoryLabel: regex },
      ];
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'score_desc') sortObj = { 'aiAssessment.reusabilityScore': -1 };
    if (sort === 'price_asc') sortObj = { askingUnitPrice: 1 };
    if (sort === 'co2_desc') sortObj = { 'aiAssessment.co2SavedKg': -1 };

    const materials = await MaterialListing.find(filter)
      .populate('supplierId', 'name companyName email location verified')
      .sort(sortObj);

    return res.json({ materials });
  } catch (err) {
    next(err);
  }
};

exports.getMaterialById = async (req, res, next) => {
  try {
    const material = await MaterialListing.findById(req.params.id)
      .populate('supplierId', 'name companyName email location phone verified')
      .populate('reviewedBy', 'name role');

    if (!material) {
      return res.status(404).json({ error: 'Material listing not found' });
    }
    return res.json({ material });
  } catch (err) {
    next(err);
  }
};

exports.createMaterial = async (req, res, next) => {
  try {
    const {
      title,
      category,
      categoryLabel,
      siteName,
      city,
      quantity,
      unit,
      ageYears,
      exposureLevel,
      conditionNotes,
      originalImageUrl,
      annotatedImageUrl,
      askingUnitPrice,
      aiAssessment,
      publishImmediately,
    } = req.body;

    if (!title || !category || !quantity || !originalImageUrl || !aiAssessment) {
      return res.status(400).json({ error: 'Missing required material listing or AI assessment fields' });
    }

    const catDoc = await MaterialCategory.findOne({ slug: category });
    const sku = `RB-${category.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-5)}`;
    const qty = Number(quantity);

    const status =
      ['manager', 'admin'].includes(req.user.role) && publishImmediately !== false
        ? 'available'
        : 'pending_review';

    const site = await ProjectSite.findOne({ city: new RegExp(city || req.user.location, 'i') });

    const listing = await MaterialListing.create({
      sku,
      title: title.trim(),
      category,
      categoryLabel: categoryLabel || catDoc?.name || category,
      supplierId: req.user._id,
      companyName: req.user.companyName,
      siteId: site?._id,
      siteName: siteName?.trim() || site?.name || `${req.user.companyName} Depot`,
      city: city?.trim() || req.user.location || 'Metro Corridor',
      quantity: qty,
      availableQuantity: qty,
      unit: unit || catDoc?.defaultUnit || 'units',
      ageYears: Number(ageYears) || 1.5,
      exposureLevel: exposureLevel || 'outdoor_tarped',
      conditionNotes: conditionNotes?.trim() || '',
      originalImageUrl,
      annotatedImageUrl: annotatedImageUrl || originalImageUrl,
      askingUnitPrice: Number(askingUnitPrice) || aiAssessment.predicted_unit_price || aiAssessment.predictedUnitPrice,
      aiAssessment: normalizeAiAssessment(aiAssessment),
      status,
      reviewedBy: status === 'available' ? req.user._id : undefined,
    });

    return res.status(201).json({ material: listing });
  } catch (err) {
    next(err);
  }
};

exports.reviewMaterial = async (req, res, next) => {
  try {
    const { decision, reviewNotes, overrideGrade } = req.body;
    const material = await MaterialListing.findById(req.params.id);
    if (!material) {
      return res.status(404).json({ error: 'Material listing not found' });
    }

    if (!['approve', 'reject'].includes(decision)) {
      return res.status(400).json({ error: 'Decision must be approve or reject' });
    }

    material.status = decision === 'approve' ? 'available' : 'rejected';
    material.reviewedBy = req.user._id;
    material.reviewNotes = reviewNotes || (decision === 'approve' ? 'Verified by Project Manager' : 'Did not pass inspection');

    if (overrideGrade) {
      material.aiAssessment.grade = overrideGrade;
    }

    await material.save();
    return res.json({ material });
  } catch (err) {
    next(err);
  }
};

exports.updateMaterial = async (req, res, next) => {
  try {
    const { material, error } = await findAuthorizedListing(req.params.id, req.user, ['manager', 'admin']);
    if (error) return res.status(error.status).json({ error: error.message });

    const allowedFields = ['title', 'askingUnitPrice', 'availableQuantity', 'conditionNotes', 'city', 'siteName'];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) material[field] = req.body[field];
    });

    await material.save();
    return res.json({ material });
  } catch (err) {
    next(err);
  }
};

exports.deleteMaterial = async (req, res, next) => {
  try {
    const { material, error } = await findAuthorizedListing(req.params.id, req.user, ['admin']);
    if (error) return res.status(error.status).json({ error: error.message });

    await material.deleteOne();
    return res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
};
