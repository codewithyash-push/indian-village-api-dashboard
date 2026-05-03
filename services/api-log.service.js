const { prisma } = require('./prisma');
const { logger } = require('./logger');

function attachApiLogger(req, res, next) {
  res.on('finish', () => {
    if (!req.apiClient || req.path === '/health') {
      return;
    }

    const responseTimeMs = Number(process.hrtime.bigint() - req.requestStartedAt) / 1e6;

    prisma.apiLog
      .create({
        data: {
          apiClientId: req.apiClient.id,
          endpoint: req.originalUrl.slice(0, 240),
          method: req.method,
          statusCode: res.statusCode,
          responseTimeMs: Number(responseTimeMs.toFixed(2)),
          ipAddress: req.ip,
          userAgent: req.header('user-agent')?.slice(0, 320)
        }
      })
      .catch((error) => logger.warn({ error: error.message }, 'Failed to write API log'));
  });

  next();
}

module.exports = { attachApiLogger };
