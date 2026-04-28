const { getApiClientByKey, validateSecret } = require('../services/auth.service');
const { sendError } = require('../services/response');

async function requireApiKey(req, res, next) {
  const apiKey = req.header('X-API-Key');
  const apiSecret = req.header('X-API-Secret');

  if (!apiKey) {
    return sendError(req, res, 401, 'Missing X-API-Key header');
  }

  const client = await getApiClientByKey(apiKey);
  if (!client) {
    return sendError(req, res, 401, 'Invalid API key');
  }

  const writeMethod = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
  if (writeMethod && !validateSecret(client, apiSecret)) {
    return sendError(req, res, 403, 'Invalid API secret for write operation');
  }

  req.apiClient = client;
  next();
}

module.exports = { requireApiKey };
