const express = require('express');
const analyticsController = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/public', analyticsController.getPublicStats);
router.get('/dashboard', protect, analyticsController.getDashboard);
router.get('/sites', protect, analyticsController.getSites);

module.exports = router;
