const express = require('express');
const materialController = require('../controllers/materialController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/categories', materialController.listCategories);
router.get('/', protect, materialController.listMaterials);
router.get('/:id', protect, materialController.getMaterialById);
router.post('/', protect, materialController.createMaterial);
router.patch('/:id', protect, materialController.updateMaterial);
router.patch('/:id/review', protect, authorize('manager', 'admin'), materialController.reviewMaterial);
router.delete('/:id', protect, materialController.deleteMaterial);

module.exports = router;
