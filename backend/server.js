const env = require('./config/env');
const logger = require('./config/logger');
const { connectDatabase } = require('./config/db');
const app = require('./app');

async function startServer() {
  await connectDatabase();

  const server = app.listen(env.port, () => {
    logger.info('Server started', {
      port: env.port,
      environment: env.nodeEnv,
      corsOrigins: env.corsOrigins,
    });
  });

  const shutdown = (signal) => {
    logger.info(`Received ${signal}; shutting down gracefully`);
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  logger.error('Failed to start server', { error: err.message });
  process.exit(1);
});
