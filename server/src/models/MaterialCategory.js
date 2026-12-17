const mongoose = require('mongoose');

const materialCategorySchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    defaultUnit: { type: String, required: true, default: 'units' },
    virginUnitPrice: { type: Number, required: true },
    co2KgPerUnit: { type: Number, required: true },
    description: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MaterialCategory', materialCategorySchema);
