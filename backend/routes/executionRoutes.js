// ================================================
// EXECUTION ROUTES — Phase 4 API endpoints
// ================================================
const express = require('express');
const executionController = require('../controllers/executionController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, executionController.getAll);
router.get('/:id', authenticate, executionController.getExecution);
router.post('/:id/cancel', authenticate, executionController.cancel);
router.post('/:id/retry', authenticate, executionController.retry);
router.post('/:id/submit-action', authenticate, executionController.submitAction);
router.post('/:id/approve', authenticate, executionController.approve);
router.post('/:id/reject', authenticate, executionController.reject);
router.get('/:id/logs', authenticate, executionController.getLogs);

module.exports = router;
