const express = require('express');
const aiController = require('../controllers/aiController');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.get('/samples', protect, aiController.getSamples);
router.get('/metrics', protect, aiController.getMetrics);
router.post('/assess', protect, upload.single('image'), aiController.assess);
router.post('/retrain', protect, authorize('admin'), aiController.retrain);

module.exports = router;
