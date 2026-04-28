require('dotenv').config();

const { app } = require('./app');
const { prisma } = require('../services/prisma');
const { logger } = require('../services/logger');

const port = Number(process.env.PORT || 3000);

async function startServer() {
  try {
    await prisma.$connect();

    app.listen(port, () => {
      logger.info({ port }, 'Indian village API server listening');
    });
  } catch (error) {
    logger.error({ error: error.message, stack: error.stack }, 'Failed to start server');
    process.exit(1);
  }
}

startServer();
