const { consumeRateLimit } = require('../services/rate-limit.service');
const { sendError } = require('../services/response');

async function rateLimit(req, res, next) {
  const dailyLimit = req.apiClient?.rateLimitPerDay || 5000;
  const result = await consumeRateLimit(req.apiClient.apiKey, dailyLimit);

  res.locals.rateLimit = {
    limit: result.limit,
    remaining: result.remaining,
    reset: result.reset
  };

  res.setHeader('X-RateLimit-Limit', String(result.limit));
  res.setHeader('X-RateLimit-Remaining', String(result.remaining));
  if (result.reset) {
    res.setHeader('X-RateLimit-Reset', String(result.reset));
  }

  if (!result.allowed) {
    return sendError(req, res, 429, 'Daily rate limit exceeded');
  }

  next();
}

module.exports = { rateLimit };
