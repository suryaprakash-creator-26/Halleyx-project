// ================================================
// WORKFLOW ROUTES
// ================================================
const express = require('express');
const workflowController = require('../controllers/workflowController');
const executionController = require('../controllers/executionController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// ── Workflows ──────────────────────────────────
router.post('/', authenticate, workflowController.createWorkflow);
router.get('/', authenticate, workflowController.getWorkflows);
router.get('/:id', authenticate, workflowController.getWorkflowById);
router.put('/:id', authenticate, workflowController.updateWorkflow);
router.delete('/:id', authenticate, workflowController.deleteWorkflow);

// ── Steps (Nested) ─────────────────────────────
router.post('/:id/steps', authenticate, workflowController.createStep);
router.get('/:id/steps', authenticate, workflowController.getSteps);

// ── Executions (Nested) ────────────────────────
router.post('/:id/execute', authenticate, executionController.start);

module.exports = router;
