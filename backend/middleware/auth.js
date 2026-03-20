// ================================================
// AUTH MIDDLEWARE (Demo Version)
// ================================================
const prisma = require('../models');
const { errorResponse } = require('../utils/response');

const authenticate = async (req, res, next) => {
  const userId = req.headers['x-user-id'];
  
  if (!userId) {
    return errorResponse(res, 'Authentication required (x-user-id header missing)', 401);
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: parseInt(userId) }
    });

    if (!user) {
      return errorResponse(res, 'User not found', 401);
    }

    req.user = user;
    next();
  } catch (error) {
    return errorResponse(res, 'Internal authentication error', 500);
  }
};

module.exports = { authenticate };
