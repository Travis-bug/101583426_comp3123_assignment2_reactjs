const fs = require('fs');
const path = require('path');
const logger = require('../config/logger');

const UPLOADS_DIR = path.resolve(__dirname, '..', 'uploads');

/**
 * Safely deletes a file inside the uploads directory given either a filename
 * or a stored relative path like `/uploads/<filename>`.
 */
async function deleteUploadedFile(relativeOrFilename) {
  if (!relativeOrFilename) return;

  const filename = path.basename(relativeOrFilename);
  const resolvedPath = path.resolve(UPLOADS_DIR, filename);

  if (!resolvedPath.startsWith(`${UPLOADS_DIR}${path.sep}`)) {
    logger.warn('Blocked attempt to delete file outside uploads directory', {
      target: relativeOrFilename,
    });
    return;
  }

  try {
    await fs.promises.unlink(resolvedPath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      logger.warn('Failed to remove uploaded file', {
        file: filename,
        error: err.message,
      });
    }
  }
}

module.exports = {
  UPLOADS_DIR,
  deleteUploadedFile,
};
