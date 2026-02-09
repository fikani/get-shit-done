/**
 * Tool name mappings from Claude Code to Cursor
 */
const TOOL_MAPPINGS = {
  // Direct mappings (tools with different names in Cursor)
  Bash: 'Shell',
  Edit: 'Write',

  // Pass-through tools (same name in both platforms)
  Read: 'Read',
  Write: 'Write',
  Task: 'Task',
  Grep: 'Grep',
};

/**
 * Warning messages for unsupported tools
 */
const UNSUPPORTED_TOOLS = {
  Glob: "Warning: Tool 'Glob' may not be supported in Cursor. Consider using 'LS' or 'Grep' instead.",
  WebFetch: "Warning: Tool 'WebFetch' not built-in to Cursor. Recommend installing an MCP server.",
  WebSearch: "Warning: Tool 'WebSearch' not built-in to Cursor. Recommend installing ddg-search MCP server.",
};

/**
 * Maps a Claude Code tool name to its Cursor equivalent
 *
 * @param {string} toolName - The Claude Code tool name
 * @returns {{name: string, warning: string|null}} - Mapped name and optional warning
 *
 * Categories:
 * 1. Direct mappings: Bash->Shell, Edit->Write
 * 2. Pass-through: Read, Write, Task, Grep (same in both)
 * 3. Unsupported: Glob, WebFetch, WebSearch -> return original name + warning
 * 4. MCP tools: mcp__*__* -> pass through unchanged without warning
 * 5. Unknown: return original name + warning
 *
 * The function never fails - it always returns a tool name (original or mapped).
 * Warnings are returned as part of the result object, allowing the caller to
 * decide how to handle them (log, collect, ignore).
 */
function mapToolName(toolName) {
  // Handle edge cases
  if (toolName === null || toolName === undefined || toolName === '') {
    return {
      name: toolName,
      warning: `Warning: Unknown tool '${toolName}' - passing through unchanged`
    };
  }

  // Check if it's an MCP tool (pattern: mcp__*__*)
  if (typeof toolName === 'string' && toolName.startsWith('mcp__')) {
    return {
      name: toolName,
      warning: null
    };
  }

  // Check for direct mapping
  if (TOOL_MAPPINGS.hasOwnProperty(toolName)) {
    return {
      name: TOOL_MAPPINGS[toolName],
      warning: null
    };
  }

  // Check for unsupported tool with known warning
  if (UNSUPPORTED_TOOLS.hasOwnProperty(toolName)) {
    return {
      name: toolName,
      warning: UNSUPPORTED_TOOLS[toolName]
    };
  }

  // Unknown tool - pass through with warning
  return {
    name: toolName,
    warning: `Warning: Unknown tool '${toolName}' - passing through unchanged`
  };
}

module.exports = {
  mapToolName,
  TOOL_MAPPINGS
};
