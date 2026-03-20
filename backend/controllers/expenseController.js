// ================================================
// EXPENSE CONTROLLER — HTTP handlers for expense routes
// ================================================
const expenseService = require('../services/expenseService');
const { successResponse, errorResponse } = require('../utils/response');
const logger = require('../utils/logger');

const expenseController = {
  /**
   * GET /api/expenses
   * Supports query params: ?status=PENDING&userId=1&category=Travel
   */
  async getAll(req, res) {
    try {
      const { status, userId, category } = req.query;
      const expenses = await expenseService.getAllExpenses({ status, userId, category });
      return successResponse(res, expenses, 'Expenses fetched successfully');
    } catch (error) {
      logger.error('Failed to fetch expenses:', error.message);
      return errorResponse(res, 'Failed to fetch expenses');
    }
  },

  /**
   * GET /api/expenses/:id
   */
  async getById(req, res) {
    try {
      const expense = await expenseService.getExpenseById(req.params.id);

      if (!expense) {
        return errorResponse(res, 'Expense not found', 404);
      }

      return successResponse(res, expense, 'Expense fetched successfully');
    } catch (error) {
      logger.error('Failed to fetch expense:', error.message);
      return errorResponse(res, 'Failed to fetch expense');
    }
  },

  /**
   * POST /api/expenses
   */
  async create(req, res) {
    try {
      const { title, description, amount, category, userId, receiptUrl } = req.body;

      const expense = await expenseService.createExpense({
        title,
        description,
        amount: parseFloat(amount),
        category,
        userId: parseInt(userId),
        receiptUrl,
      });

      logger.success(`New expense submitted: "${title}" — $${amount}`);
      return successResponse(res, expense, 'Expense submitted successfully', 201);
    } catch (error) {
      logger.error('Failed to create expense:', error.message);

      if (error.code === 'P2003') {
        return errorResponse(res, 'Invalid user ID. User does not exist.', 400);
      }

      return errorResponse(res, 'Failed to create expense');
    }
  },

  /**
   * PATCH /api/expenses/:id/status
   */
  async updateStatus(req, res) {
    try {
      const { status } = req.body;
      const validStatuses = ['PENDING', 'APPROVED', 'REJECTED', 'UNDER_REVIEW'];

      if (!validStatuses.includes(status)) {
        return errorResponse(res, `Invalid status. Must be one of: ${validStatuses.join(', ')}`, 400);
      }

      const expense = await expenseService.updateExpenseStatus(req.params.id, status);
      logger.info(`Expense #${req.params.id} status updated to ${status}`);
      return successResponse(res, expense, `Expense status updated to ${status}`);
    } catch (error) {
      logger.error('Failed to update expense status:', error.message);

      if (error.code === 'P2025') {
        return errorResponse(res, 'Expense not found', 404);
      }

      return errorResponse(res, 'Failed to update expense status');
    }
  },
};

module.exports = expenseController;
