const { v4: uuidv4 } = require('uuid');

function requestContext(req, res, next) {
  req.requestId = uuidv4();
  req.requestStartedAt = process.hrtime.bigint();
  res.setHeader('X-Request-Id', req.requestId);
  next();
}

module.exports = { requestContext };
