const mongoose = require('mongoose');

const projectSiteSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, trim: true },
    companyName: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    managerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['active', 'completed'], default: 'active' },
    targetRecoveryRate: { type: Number, default: 75 },
    totalWasteIdentifiedTons: { type: Number, default: 0 },
    totalRecoveredTons: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ProjectSite', projectSiteSchema);
