// ================================================
// API RESPONSE HELPER
// ================================================

/**
 * Send a standardized success response
 */
const successResponse = (res, data, message = 'Success', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
  });
};

/**
 * Send a standardized error response
 */
const errorResponse = (res, message = 'Something went wrong', statusCode = 500, errors = null) => {
  const response = {
    success: false,
    message,
    timestamp: new Date().toISOString(),
  };

  if (errors) response.errors = errors;

  return res.status(statusCode).json(response);
};

module.exports = { successResponse, errorResponse };
