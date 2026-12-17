require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const MaterialCategory = require('../models/MaterialCategory');
const ProjectSite = require('../models/ProjectSite');
const MaterialListing = require('../models/MaterialListing');
const ExchangeRequest = require('../models/ExchangeRequest');
const AssessmentLog = require('../models/AssessmentLog');
const { seedIfEmpty } = require('./seedData');

(async () => {
  await connectDB();
  await Promise.all([
    User.deleteMany({}),
    MaterialCategory.deleteMany({}),
    ProjectSite.deleteMany({}),
    MaterialListing.deleteMany({}),
    ExchangeRequest.deleteMany({}),
    AssessmentLog.deleteMany({}),
  ]);
  await seedIfEmpty();
  await disconnectDB();
  process.exit(0);
})();
