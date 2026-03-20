// ================================================
// USER SERVICE — business logic for users
// ================================================
const prisma = require('../models');

const userService = {
  /**
   * Get all users
   */
  async getAllUsers() {
    return prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });
  },

  /**
   * Get a single user by ID
   */
  async getUserById(id) {
    return prisma.user.findUnique({
      where: { id: parseInt(id) },
      include: {
        expenses: true,
        approvals: true,
      },
    });
  },

  /**
   * Create a new user
   */
  async createUser(data) {
    return prisma.user.create({ data });
  },
};

module.exports = userService;
