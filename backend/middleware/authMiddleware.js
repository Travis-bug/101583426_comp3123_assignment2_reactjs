const jwt = require('jsonwebtoken');
const env = require('../config/env');
const logger = require('../config/logger');
const User = require('../models/User');
const AppError = require('../utils/AppError');

async function authMiddleware(req, _res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    logger.warn('Authentication rejected: missing or malformed Authorization header', {
      method: req.method,
      path: req.originalUrl,
      ip: req.ip,
    });
    return next(new AppError('Authentication required. Please provide a valid Bearer token.', 401));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AppError('Authentication required. Bearer token is empty.', 401));
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.id).select('_id username email');

    if (!user) {
      logger.warn('Authentication rejected: token references non-existent user', {
        userId: decoded.id,
        path: req.originalUrl,
      });
      return next(new AppError('User account no longer exists.', 401));
    }

    req.user = {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
    };

    return next();
  } catch (err) {
    const reason = err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token';
    logger.warn(`Authentication rejected: ${reason}`, {
      method: req.method,
      path: req.originalUrl,
      ip: req.ip,
    });
    return next(new AppError(`${reason}. Please log in again.`, 401));
  }
}

module.exports = authMiddleware;
