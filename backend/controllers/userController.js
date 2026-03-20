// ================================================
// USER CONTROLLER — HTTP handlers for user routes
// ================================================
const userService = require('../services/userService');
const { successResponse, errorResponse } = require('../utils/response');
const logger = require('../utils/logger');

const userController = {
  /**
   * GET /api/users
   */
  async getAll(req, res) {
    try {
      const users = await userService.getAllUsers();
      return successResponse(res, users, 'Users fetched successfully');
    } catch (error) {
      logger.error('Failed to fetch users:', error.message);
      return errorResponse(res, 'Failed to fetch users');
    }
  },

  /**
   * GET /api/users/:id
   */
  async getById(req, res) {
    try {
      const user = await userService.getUserById(req.params.id);

      if (!user) {
        return errorResponse(res, 'User not found', 404);
      }

      return successResponse(res, user, 'User fetched successfully');
    } catch (error) {
      logger.error('Failed to fetch user:', error.message);
      return errorResponse(res, 'Failed to fetch user');
    }
  },

  /**
   * POST /api/users
   */
  async create(req, res) {
    try {
      const { name, email, role } = req.body;
      const user = await userService.createUser({ name, email, role });
      return successResponse(res, user, 'User created successfully', 201);
    } catch (error) {
      logger.error('Failed to create user:', error.message);

      if (error.code === 'P2002') {
        return errorResponse(res, 'A user with this email already exists', 409);
      }

      return errorResponse(res, 'Failed to create user');
    }
  },
};

module.exports = userController;
