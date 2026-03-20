// ================================================
// RULE ROUTES
// ================================================
const express = require('express');
const workflowController = require('../controllers/workflowController');

const router = express.Router();

router.delete('/:id', workflowController.deleteRule);

module.exports = router;
