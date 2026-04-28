require('dotenv').config();

const crypto = require('crypto');
const { prisma } = require('../services/prisma');
const { logger } = require('../services/logger');
const { hashSecret } = require('../services/auth.service');

function generateToken(prefix) {
  return `${prefix}_${crypto.randomBytes(18).toString('hex')}`;
}

async function main() {
  const name = process.argv[2] || 'Default Client';
  const providedKey = process.argv[3];
  const providedSecret = process.argv[4];

  const apiKey = providedKey || generateToken('ivk');
  const apiSecret = providedSecret || generateToken('ivs');

  const client = await prisma.apiClient.upsert({
    where: { apiKey },
    update: {
      name,
      secretHash: hashSecret(apiSecret),
      isActive: true
    },
    create: {
      name,
      apiKey,
      secretHash: hashSecret(apiSecret),
      isActive: true,
      rateLimitPerDay: 5000
    }
  });

  logger.info(
    {
      clientId: client.id,
      name: client.name,
      apiKey,
      apiSecret,
      rateLimitPerDay: client.rateLimitPerDay
    },
    'API client ready'
  );
}

main()
  .catch((error) => {
    logger.error({ error: error.message, stack: error.stack }, 'Failed to seed API client');
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
