const User = require('../models/User');
const MaterialCategory = require('../models/MaterialCategory');
const MaterialListing = require('../models/MaterialListing');
const ExchangeRequest = require('../models/ExchangeRequest');
const AssessmentLog = require('../models/AssessmentLog');
const { getDbStatus } = require('../config/db');
const { getModelMetrics } = require('../services/aiBridge');

exports.listUsers = async (_req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    return res.json({ users: users.map((u) => u.toSafeJSON()) });
  } catch (err) {
    next(err);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const { active, verified, role } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (typeof active === 'boolean') user.active = active;
    if (typeof verified === 'boolean') user.verified = verified;
    if (role && ['supplier', 'buyer', 'manager', 'admin'].includes(role)) user.role = role;
    await user.save();
    return res.json({ user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
};

exports.upsertCategory = async (req, res, next) => {
  try {
    const { slug, name, defaultUnit, virginUnitPrice, co2KgPerUnit, description } = req.body;
    if (!slug || !name || !virginUnitPrice || !co2KgPerUnit) {
      return res.status(400).json({ error: 'Slug, name, virgin unit price, and CO2 factor are required' });
    }
    const category = await MaterialCategory.findOneAndUpdate(
      { slug },
      { name, defaultUnit: defaultUnit || 'units', virginUnitPrice: Number(virginUnitPrice), co2KgPerUnit: Number(co2KgPerUnit), description },
      { upsert: true, new: true }
    );
    return res.json({ category });
  } catch (err) {
    next(err);
  }
};

exports.getSystemHealth = async (_req, res, next) => {
  try {
    const [users, listings, exchanges, assessments, aiMetrics] = await Promise.all([
      User.countDocuments(),
      MaterialListing.countDocuments(),
      ExchangeRequest.countDocuments(),
      AssessmentLog.countDocuments(),
      getModelMetrics().catch(() => null),
    ]);

    return res.json({
      database: getDbStatus(),
      counts: { users, listings, exchanges, assessments },
      aiEngine: aiMetrics || { ok: false },
    });
  } catch (err) {
    next(err);
  }
};
