const fs = require('fs');
const path = require('path');

const CATALOG_PATH = path.resolve(__dirname, '../../../ai-engine/material_catalog.json');
const RAW_CATALOG = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf-8'));

const CATEGORIES = Object.entries(RAW_CATALOG).map(([slug, spec]) => ({
  slug,
  name: spec.label,
  defaultUnit: spec.default_unit,
  virginUnitPrice: spec.virgin_unit_price,
  co2KgPerUnit: spec.co2_kg_per_unit,
  description: spec.description || '',
}));

const SAMPLE_CATALOG = Object.entries(RAW_CATALOG)
  .filter(([, spec]) => Boolean(spec.sample))
  .map(([slug, spec]) => ({
    key: spec.sample.key,
    filename: spec.sample.filename,
    label: spec.label,
    category: slug,
    quantity: spec.sample.quantity,
    unit: spec.default_unit,
    ageYears: spec.sample.ageYears,
    exposureLevel: spec.sample.exposureLevel,
    description: spec.sample.description,
  }));

module.exports = { RAW_CATALOG, CATEGORIES, SAMPLE_CATALOG };
