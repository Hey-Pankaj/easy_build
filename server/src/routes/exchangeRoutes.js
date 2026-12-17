const express = require('express');
const exchangeController = require('../controllers/exchangeController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, exchangeController.listExchanges);
router.post('/', protect, exchangeController.createExchange);
router.patch('/:id/status', protect, exchangeController.updateExchangeStatus);

module.exports = router;
