const { validationResult } = require('express-validator');
const logger = require('../config/logger');
const AppError = require('../utils/AppError');
const { deleteUploadedFile } = require('../utils/fileHelper');

async function validateRequest(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  // Clean up any uploaded image so failed validation does not leave orphan files on disk.
  if (req.file) {
    await deleteUploadedFile(req.file.filename);
    req.file = undefined;
  }

  const formattedErrors = result.array({ onlyFirstError: true }).map((err) => ({
    field: err.path || err.param,
    message: err.msg,
  }));

  logger.warn('Input validation failed', {
    method: req.method,
    path: req.originalUrl,
    userId: req.user?.id || null,
    errors: formattedErrors,
  });

  return next(new AppError('Validation failed. Please check your input.', 400, formattedErrors));
}

module.exports = validateRequest;
