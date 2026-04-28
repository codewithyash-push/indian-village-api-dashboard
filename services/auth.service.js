const crypto = require('crypto');
const { prisma } = require('./prisma');

function hashSecret(secret) {
  return crypto.createHash('sha256').update(secret).digest('hex');
}

async function getApiClientByKey(apiKey) {
  if (!apiKey) {
    return null;
  }

  return prisma.apiClient.findFirst({
    where: {
      apiKey,
      isActive: true
    }
  });
}

function validateSecret(client, secret) {
  if (!client.secretHash) {
    return true;
  }

  if (!secret) {
    return false;
  }

  return hashSecret(secret) === client.secretHash;
}

module.exports = {
  getApiClientByKey,
  hashSecret,
  validateSecret
};
