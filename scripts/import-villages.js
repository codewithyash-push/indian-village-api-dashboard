require('dotenv').config();

const path = require('path');
const { importVillageDirectory } = require('../services/import.service');
const { prisma } = require('../services/prisma');
const { logger } = require('../services/logger');

async function main() {
  const sourceDir = process.argv[2] || process.env.IMPORT_SOURCE_DIR;
  if (!sourceDir) {
    throw new Error('Provide a source directory as an argument or IMPORT_SOURCE_DIR in .env');
  }

  const summary = await importVillageDirectory({
    sourceDir: path.resolve(sourceDir)
  });

  logger.info({ summary }, 'Village import finished');
}

main()
  .catch((error) => {
    logger.error({ error: error.message, stack: error.stack }, 'Village import failed');
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
