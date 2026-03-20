// ================================================
// TEST ROUTES — health check & connectivity
// ================================================
const express = require('express');
const prisma = require('../models');
const { successResponse, errorResponse } = require('../utils/response');

const router = express.Router();

/**
 * GET /test — basic server check
 */
router.get('/', (req, res) => {
  return successResponse(res, {
    server: 'running',
    uptime: `${Math.floor(process.uptime())}s`,
    environment: process.env.NODE_ENV || 'development',
  }, '🚀 Expense Approval Workflow API is running!');
});

/**
 * GET /test/db — database connectivity check
 */
router.get('/db', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return successResponse(res, { database: 'connected' }, '✅ Database connection successful');
  } catch (error) {
    return errorResponse(res, '❌ Database connection failed', 503, { detail: error.message });
  }
});

module.exports = router;
