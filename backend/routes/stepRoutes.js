// ================================================
// STEP ROUTES
// ================================================
const express = require('express');
const workflowController = require('../controllers/workflowController');

const router = express.Router();

// ── Steps ──────────────────────────────────────
router.put('/:id', workflowController.updateStep);
router.delete('/:id', workflowController.deleteStep);

// ── Rules (Nested under Steps) ─────────────────
router.post('/:id/rules', workflowController.createRule);
router.get('/:id/rules', workflowController.getRules);

module.exports = router;
