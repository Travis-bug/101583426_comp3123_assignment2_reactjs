const mongoose = require('mongoose');
const env = require('./env');
const logger = require('./logger');

async function connectDatabase() {
  try {
    await mongoose.connect(env.mongodbUri);
    logger.info('Connected to MongoDB', {
      database: mongoose.connection.name,
      host: mongoose.connection.host,
    });
  } catch (error) {
    logger.error('MongoDB connection failed', { error: error.message });
    throw error;
  }
}

function getDatabaseStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const readyState = mongoose.connection.readyState;
  return {
    readyState,
    state: states[readyState] || 'unknown',
    name: mongoose.connection.name || null,
  };
}

module.exports = {
  connectDatabase,
  getDatabaseStatus,
};
