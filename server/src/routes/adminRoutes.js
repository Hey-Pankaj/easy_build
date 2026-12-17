const express = require('express');
const adminController = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin'));
router.get('/users', adminController.listUsers);
router.patch('/users/:id', adminController.updateUser);
router.post('/categories', adminController.upsertCategory);
router.get('/health', adminController.getSystemHealth);

module.exports = router;
