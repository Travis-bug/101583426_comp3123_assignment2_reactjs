const rateLimit = require('express-rate-limit');
const env = require('../config/env');
const logger = require('../config/logger');

function buildLimiter({ windowMs, max, scope, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res, _next, options) => {
      const retryAfterHeader = res.getHeader('Retry-After');
      const retryAfter = retryAfterHeader ? Number(retryAfterHeader) : Math.ceil(options.windowMs / 1000);

      logger.warn('Rate limit exceeded', {
        scope,
        method: req.method,
        path: req.originalUrl,
        ip: req.ip,
        retryAfter,
      });

      res.status(429).json({
        status: 'error',
        message,
        retryAfter,
      });
    },
  });
}

const authLimiter = buildLimiter({
  windowMs: env.authRateLimitWindowMs,
  max: env.authRateLimitMax,
  scope: 'auth',
  message: 'Too many authentication attempts. Please wait before trying again.',
});

const apiLimiter = buildLimiter({
  windowMs: env.apiRateLimitWindowMs,
  max: env.apiRateLimitMax,
  scope: 'api',
  message: 'Too many requests from this IP. Please slow down and try again shortly.',
});

module.exports = {
  authLimiter,
  apiLimiter,
};
