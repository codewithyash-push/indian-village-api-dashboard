require('dotenv').config();

const express = require('express');
const path = require('path');
const pinoHttp = require('pino-http');
const routes = require('../routes');
const { logger } = require('../services/logger');
const { requestContext } = require('../middleware/request-context');
const { requireApiKey } = require('../middleware/auth');
const { rateLimit } = require('../middleware/rate-limit');
const { errorHandler } = require('../middleware/error-handler');
const { sendSuccess } = require('../services/response');
const { attachApiLogger } = require('../services/api-log.service');

const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(requestContext);
app.use(
  pinoHttp({
    logger,
    genReqId: (req) => req.requestId
  })
);

app.get('/health', (req, res) =>
  sendSuccess(req, res, { status: 'ok' }, { wrapSingle: false })
);

app.use(requireApiKey);
app.use(rateLimit);
app.use(attachApiLogger);
app.use('/v1', routes);
app.use(errorHandler);

module.exports = { app };
