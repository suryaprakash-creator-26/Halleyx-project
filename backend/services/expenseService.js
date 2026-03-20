// ================================================
// EXPENSE SERVICE — business logic for expenses
// ================================================
const prisma = require('../models');

const expenseService = {
  /**
   * Get all expenses with optional filters
   */
  async getAllExpenses(filters = {}) {
    const where = {};

    if (filters.status) where.status = filters.status;
    if (filters.userId) where.userId = parseInt(filters.userId);
    if (filters.category) where.category = filters.category;

    return prisma.expense.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        approvals: {
          include: {
            approver: { select: { id: true, name: true, role: true } },
          },
        },
      },
      orderBy: { submittedAt: 'desc' },
    });
  },

  /**
   * Get a single expense by ID
   */
  async getExpenseById(id) {
    return prisma.expense.findUnique({
      where: { id: parseInt(id) },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        approvals: {
          include: {
            approver: { select: { id: true, name: true, role: true } },
          },
        },
      },
    });
  },

  /**
   * Submit a new expense
   */
  async createExpense(data) {
    return prisma.expense.create({
      data,
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });
  },

  /**
   * Update expense status
   */
  async updateExpenseStatus(id, status) {
    return prisma.expense.update({
      where: { id: parseInt(id) },
      data: { status },
    });
  },
};

module.exports = expenseService;
