const { logger } = require('../services/logger');
const { sendError } = require('../services/response');

function errorHandler(error, req, res, next) {
  logger.error(
    {
      requestId: req.requestId,
      error: error.message,
      stack: error.stack
    },
    'Unhandled request error'
  );

  if (res.headersSent) {
    return next(error);
  }

  return sendError(req, res, error.statusCode || 500, error.publicMessage || 'Internal server error');
}

module.exports = { errorHandler };
