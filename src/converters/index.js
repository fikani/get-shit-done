/**
 * Unified converter API for Phase 2 installer
 *
 * This module provides a clean, documented interface for all GSD->Cursor
 * conversion functionality. The installer should import from this module
 * rather than individual converters.
 *
 * Conversion pipeline:
 * 1. Hooks: settings.json hooks -> hooks.json (convertHooksForCursor)
 * 2. Commands: .md files -> .mdc rules (convertCommandForCursor)
 * 3. Agents: agent .md files -> .mdc rules (convertAgentForCursor)
 * 4. Attribution: Remove Co-Authored-By lines (processAttributionForCursor)
 * 5. Runtime checks: shouldSkipStatusline for Cursor-specific configs
 */

const { convertHooks } = require('./hooks-converter');
const { convertCommandToRule, convertAgentToRule } = require('./rules-converter');
const { updatePaths, updateContentForCursor } = require('./path-resolver');
const { mapToolName, TOOL_MAPPINGS } = require('./tool-mapper');
const { processAttributionForCursor, shouldSkipStatusline } = require('./attribution-handler');

/**
 * Convert Claude Code hooks to Cursor hooks.json format
 *
 * @param {object} claudeSettings - Claude Code settings.json (or just the hooks section)
 * @returns {{result: object, warnings: string[]}} - Converted hooks and warnings
 *
 * Example:
 * ```js
 * const { result, warnings } = convertHooksForCursor(settings);
 * fs.writeFileSync('.cursor/hooks.json', JSON.stringify(result, null, 2));
 * warnings.forEach(w => console.warn(w));
 * ```
 */
function convertHooksForCursor(claudeSettings) {
  return convertHooks(claudeSettings);
}

/**
 * Convert Claude Code .md command to Cursor .mdc rule
 *
 * @param {string} mdContent - Original .md command content
 * @returns {string} Converted .mdc rule content
 *
 * Example:
 * ```js
 * const mdContent = fs.readFileSync('.claude/commands/gsd/help.md', 'utf8');
 * const mdcContent = convertCommandForCursor(mdContent);
 * fs.writeFileSync('.cursor/rules/gsd-help.mdc', mdcContent);
 * ```
 */
function convertCommandForCursor(mdContent) {
  return convertCommandToRule(mdContent);
}

/**
 * Convert Claude Code agent to Cursor .mdc rule
 *
 * @param {string} mdContent - Original agent .md content
 * @returns {string} Converted .mdc rule content
 *
 * Example:
 * ```js
 * const agentContent = fs.readFileSync('.claude/agents/gsd-planner.md', 'utf8');
 * const mdcContent = convertAgentForCursor(agentContent);
 * fs.writeFileSync('.cursor/rules/gsd-planner.mdc', mdcContent);
 * ```
 */
function convertAgentForCursor(mdContent) {
  return convertAgentToRule(mdContent);
}

/**
 * Update paths in content from .claude/ to .cursor/
 *
 * @param {string} content - Content with path references
 * @returns {string} Content with updated paths
 *
 * This is a lower-level utility. Most callers should use convertCommandForCursor
 * or convertAgentForCursor which handle this automatically.
 */
function updatePathsForCursor(content) {
  return updateContentForCursor(content);
}

/**
 * Process attribution for Cursor runtime
 *
 * Removes Co-Authored-By lines to avoid duplication with Cursor's native attribution.
 *
 * @param {string} content - Content to process
 * @returns {string} Content with attribution removed
 */
function processAttributionForCursorExport(content) {
  return processAttributionForCursor(content);
}

/**
 * Check if statusline config should be skipped for a runtime
 *
 * @param {string} runtime - Runtime identifier ('cursor', 'claude', etc.)
 * @returns {boolean} True if statusline should be skipped
 *
 * Example:
 * ```js
 * if (!shouldSkipStatusline('cursor')) {
 *   settings.statusLine = { ... };
 * }
 * ```
 */
function shouldSkipStatuslineExport(runtime) {
  return shouldSkipStatusline(runtime);
}

/**
 * Map a tool name from Claude Code to Cursor
 *
 * @param {string} toolName - Claude Code tool name
 * @returns {{name: string, warning: string|null}} - Mapped name and optional warning
 *
 * Example:
 * ```js
 * const { name, warning } = mapToolName('Bash');
 * // name: 'Shell', warning: null
 * ```
 */
function mapToolNameExport(toolName) {
  return mapToolName(toolName);
}

// Export unified API
module.exports = {
  // High-level conversion functions
  convertHooksForCursor,
  convertCommandForCursor,
  convertAgentForCursor,

  // Utility functions
  updatePathsForCursor,
  processAttributionForCursor: processAttributionForCursorExport,
  shouldSkipStatusline: shouldSkipStatuslineExport,

  // Tool mapping utilities
  mapToolName: mapToolNameExport,
  TOOL_MAPPINGS
};
