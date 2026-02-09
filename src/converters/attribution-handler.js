/**
 * Attribution handler - manages Co-Authored-By attribution for Cursor
 *
 * Cursor natively adds "Co-authored-by: Cursor cursoragent@cursor.com" to commits.
 * To avoid double attribution, GSD's Co-Authored-By lines should be removed
 * when converting content for Cursor.
 *
 * Also handles runtime-specific configuration like statusline support.
 */

/**
 * Process attribution for Cursor runtime
 *
 * Cursor adds its own Co-Authored-By line at commit time, so we remove
 * GSD's Co-Authored-By lines to avoid duplication.
 *
 * Pattern matches:
 * - Co-Authored-By: ... (standard casing)
 * - Co-authored-by: ... (lowercase variant)
 * - Removes the preceding blank line to maintain clean formatting
 *
 * @param {string} content - Content to process
 * @returns {string} Content with Co-Authored-By lines removed
 */
function processAttributionForCursor(content) {
  // Handle edge cases
  if (content === null || content === undefined) {
    return content;
  }

  if (typeof content !== 'string') {
    return content;
  }

  // Match the behavior of processAttribution from install.js
  // Remove Co-Authored-By lines and the preceding blank line
  // Pattern: (\r?\n){2} matches blank line before attribution
  // Co-Authored-By:.*$ matches the attribution line
  // Flags: gim = global, case-insensitive, multiline
  return content.replace(/(\r?\n){2}Co-Authored-By:.*$/gim, '');
}

/**
 * Check if statusline should be skipped for a given runtime
 *
 * Cursor CLI does not support the statusLine config in settings.json.
 * The installer should skip statusline configuration when installing for Cursor.
 *
 * @param {string} runtime - Runtime identifier ('cursor', 'claude', 'opencode', 'gemini')
 * @returns {boolean} True if statusline should be skipped
 */
function shouldSkipStatusline(runtime) {
  return runtime === 'cursor';
}

module.exports = {
  processAttributionForCursor,
  shouldSkipStatusline
};
