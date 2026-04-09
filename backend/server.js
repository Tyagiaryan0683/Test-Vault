import app from './src/app.js';
import connectDB from './src/config/database.js';
import config from './src/config/index.js';
import logger from './src/utils/logger.js';

const startServer = async () => {
  try {
    await connectDB();

    app.listen(config.port, () => {
      logger.info(`TestVault API running on port ${config.port} [${config.env}]`);
      logger.info(`Health check: ${config.apiBaseUrl}/api/health`);
    });
  } catch (error) {
    logger.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
};

// Handle unhandled rejections
process.on('unhandledRejection', (err) => {
  logger.error(`Unhandled Rejection: ${err.message}`);
  process.exit(1);
});

process.on('uncaughtException', (err) => {
  logger.error(`Uncaught Exception: ${err.message}`);
  process.exit(1);
});

startServer();
