class AppError extends Error {
  /**
   * Operational HTTP error handled by the centralized error middleware.
   * @param {string} message
   * @param {number} statusCode
   * @param {Array<{field?: string, message: string}>} [errors]
   */
  constructor(message, statusCode = 500, errors = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
