/**
 * Escapes RegExp special characters in user-supplied search strings
 * to prevent regex errors or ReDoS.
 */
function escapeRegex(input) {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  escapeRegex,
};
