// ================================================
// EXPENSE ROUTES
// ================================================
const express = require('express');
const expenseController = require('../controllers/expenseController');

const router = express.Router();

router.get('/', expenseController.getAll);
router.get('/:id', expenseController.getById);
router.post('/', expenseController.create);
router.patch('/:id/status', expenseController.updateStatus);

module.exports = router;
