const multer = require('multer');
const env = require('../config/env');
const logger = require('../config/logger');
const AppError = require('../utils/AppError');
const { deleteUploadedFile } = require('../utils/fileHelper');

function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

async function errorHandler(err, req, res, _next) {
  // Ensure no orphan uploaded file remains if an error occurs after Multer runs.
  if (req.file) {
    await deleteUploadedFile(req.file.filename);
    req.file = undefined;
  }

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors;

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      const maxMb = (env.maxUploadSizeBytes / (1024 * 1024)).toFixed(1);
      message = `Uploaded file exceeds the ${maxMb} MB size limit.`;
    } else {
      message = `File upload error: ${err.message}`;
    }
  } else if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    statusCode = 400;
    message = 'Malformed JSON in request body.';
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for field "${err.path}".`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Database validation failed.';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateFields = Object.keys(err.keyPattern || {});
    if (duplicateFields.includes('username')) {
      message = 'Username is already taken.';
    } else if (duplicateFields.includes('email')) {
      message = 'An account or employee with this email already exists.';
    } else {
      message = 'Duplicate resource conflict.';
    }
  }

  if (statusCode >= 500) {
    logger.error('Unhandled server error', {
      method: req.method,
      path: req.originalUrl,
      userId: req.user?.id || null,
      error: err.message,
      stack: err.stack,
    });
    if (env.nodeEnv === 'production') {
      message = 'Internal server error';
    }
  } else if (!(err instanceof AppError)) {
    logger.warn('Normalized error response', {
      statusCode,
      method: req.method,
      path: req.originalUrl,
      message,
    });
  }

  const payload = {
    status: 'error',
    message,
  };

  if (errors && errors.length > 0) {
    payload.errors = errors;
  }

  res.status(statusCode).json(payload);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
