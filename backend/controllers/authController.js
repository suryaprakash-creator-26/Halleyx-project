const prisma = require('../models');
const { successResponse, errorResponse } = require('../utils/response');
const logger = require('../utils/logger');

const authController = {
  async login(req, res) {
    try {
      const { email } = req.body;
      const user = await prisma.user.findUnique({ where: { email } });
      
      if (!user) {
         // Auto-create for demo so it's frictionless
         // But wait, seed.js has users created already.
         return errorResponse(res, 'Invalid login credentials', 401);
      }

      logger.success(`User logged in: ${user.name} (${user.role})`);
      return successResponse(res, user, 'Logged in successfully');
    } catch (error) {
       return errorResponse(res, 'Internal error during login');
    }
  }
};

module.exports = authController;
