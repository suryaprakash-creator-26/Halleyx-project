// ================================================
// APP.JS — Express Application Entry Point
// ================================================
// Expense Approval Workflow Automation
// ================================================

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const logger = require('./utils/logger');
const prisma = require('./models');

// ── Import Routes ────────────────────────────────
const testRoutes = require('./routes/testRoutes');
const userRoutes = require('./routes/userRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const workflowRoutes = require('./routes/workflowRoutes');
const stepRoutes = require('./routes/stepRoutes');
const ruleRoutes = require('./routes/ruleRoutes');
const executionRoutes = require('./routes/executionRoutes');
const authRoutes = require('./routes/authRoutes');

// ── Initialize Express App ──────────────────────
const app = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ───────────────────────────────────
app.use(helmet());                              // Security headers
app.use(cors());                                // Enable CORS
app.use(express.json());                        // Parse JSON bodies
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies
app.use(morgan('dev'));                          // HTTP request logging

// ── API Routes ──────────────────────────────────
app.use('/test', testRoutes);
app.use('/api/users', userRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/workflows', workflowRoutes);
app.use('/api/steps', stepRoutes);
app.use('/api/rules', ruleRoutes);
app.use('/api/executions', executionRoutes);
app.use('/api/auth', authRoutes);

// ── Root Route ──────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '💼 Expense Approval Workflow API',
    version: '1.0.0',
    endpoints: {
      test: 'GET /test',
      testDb: 'GET /test/db',
      users: 'GET /api/users',
      expenses: 'GET /api/expenses',
      workflows: 'GET /api/workflows',
      steps: 'GET /api/steps',
      executions: 'POST /api/executions/start',
      auth: 'POST /api/auth/login'
    },
    timestamp: new Date().toISOString(),
  });
});

// ── 404 Handler ─────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

// ── Global Error Handler ────────────────────────
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err.message);
  res.status(500).json({
    success: false,
    message: 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { error: err.message }),
  });
});

// ── Start Server ────────────────────────────────
const startServer = async () => {
  try {
    // Verify database connection
    await prisma.$connect();
    logger.success('📦 Database connected successfully');

    app.listen(PORT, () => {
      logger.success(`🚀 Server running on http://localhost:${PORT}`);
      logger.info(`📋 Environment: ${process.env.NODE_ENV || 'development'}`);
      logger.info('────────────────────────────────────────');
      logger.info('Available endpoints:');
      logger.info('  GET  /           → API info');
      logger.info('  GET  /test       → Server health check');
      logger.info('  GET  /test/db    → Database health check');
      logger.info('  GET  /api/users  → List users');
      logger.info('  POST /api/users  → Create user');
      logger.info('  GET  /api/expenses       → List expenses');
      logger.info('  POST /api/expenses       → Submit expense');
      logger.info('  PATCH /api/expenses/:id/status → Update status');
      logger.info('  GET  /api/workflows      → List generic workflows');
      logger.info('  POST /api/workflows      → Create workflow');
      logger.info('  POST /api/workflows/:id/steps → Create step for workflow');
      logger.info('  POST /api/steps/:id/rules     → Create rule for step');
      logger.info('  POST /api/executions/start    → Spawn an execution engine instance');
      logger.info('────────────────────────────────────────');
    });
  } catch (error) {
    logger.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();

// ── Graceful Shutdown ───────────────────────────
process.on('SIGINT', async () => {
  logger.warn('Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.warn('Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});
