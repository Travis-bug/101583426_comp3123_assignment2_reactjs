const { getDatabaseStatus } = require('../config/db');

function healthCheck(_req, res) {
  const database = getDatabaseStatus();
  const isHealthy = database.readyState === 1;

  return res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: {
      state: database.state,
      name: database.name,
    },
  });
}

module.exports = {
  healthCheck,
};
