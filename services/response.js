function sendSuccess(req, res, data, options = {}) {
  const duration = Number(process.hrtime.bigint() - req.requestStartedAt) / 1e6;
  const payload = Array.isArray(data) ? data : options.wrapSingle === false ? data : [data];

  return res.status(options.statusCode || 200).json({
    success: true,
    count: Array.isArray(payload) ? payload.length : 1,
    data: payload,
    meta: {
      requestId: req.requestId,
      responseTime: Number(duration.toFixed(2)),
      rateLimit: res.locals.rateLimit || null,
      ...(options.meta || {})
    }
  });
}

function sendError(req, res, statusCode, message, extras = {}) {
  const duration = Number(process.hrtime.bigint() - req.requestStartedAt) / 1e6;

  return res.status(statusCode).json({
    success: false,
    count: 0,
    data: [],
    error: {
      message,
      ...(extras.error || {})
    },
    meta: {
      requestId: req.requestId,
      responseTime: Number(duration.toFixed(2)),
      rateLimit: res.locals.rateLimit || null,
      ...(extras.meta || {})
    }
  });
}

module.exports = {
  sendError,
  sendSuccess
};
