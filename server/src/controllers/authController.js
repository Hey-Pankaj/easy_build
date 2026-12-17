const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { signToken } = require('../middleware/auth');

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role, companyName, location, licenseNumber, phone } = req.body;
    if (!name || !email || !password || !companyName) {
      return res.status(400).json({ error: 'Name, email, password, and company name are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const allowedPublicRoles = ['supplier', 'buyer', 'manager'];
    const assignedRole = allowedPublicRoles.includes(role) ? role : 'supplier';

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role: assignedRole,
      companyName: companyName.trim(),
      location: location?.trim() || 'Metro Industrial Corridor',
      licenseNumber: licenseNumber?.trim() || '',
      phone: phone?.trim() || '',
      verified: true,
      active: true,
    });

    const token = signToken(user);
    return res.status(201).json({ token, user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    if (!user.active) {
      return res.status(403).json({ error: 'This account has been suspended by an administrator' });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = signToken(user);
    return res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
};

exports.me = async (req, res) => {
  return res.json({ user: req.user.toSafeJSON() });
};

exports.demoAccounts = async (_req, res, next) => {
  try {
    const demoEmails = [
      'supplier@apexbuild.com',
      'buyer@metroconstruct.com',
      'manager@greenstruct.com',
      'admin@reclaimbuild.io',
    ];
    const users = await User.find({ email: { $in: demoEmails } }).select(
      'name email role companyName location'
    );
    return res.json({ accounts: users });
  } catch (err) {
    next(err);
  }
};
