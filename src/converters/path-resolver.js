/**
 * Path resolver - converts .claude/ references to .cursor/
 *
 * Handles:
 * - Relative paths: .claude/ -> .cursor/
 * - Home paths: ~/.claude/ -> ~/.cursor/
 * - Path references in any context (@references, strings, etc.)
 * - Word boundary awareness (don't replace .claudesmith)
 * - Tool name mapping in body text (Bash->Shell, Edit->Write)
 * - Preserves code blocks and inline code
 */

/**
 * Update paths from source directory to target directory
 * @param {string} str - String containing paths
 * @param {string} sourceDir - Source directory pattern (e.g., '.claude', '~/.claude')
 * @param {string} targetDir - Target directory pattern (e.g., '.cursor', '~/.cursor')
 * @returns {string} String with updated paths
 */
function updatePaths(str, sourceDir, targetDir) {
  if (!str || typeof str !== 'string') {
    return str;
  }

  // Escape dots in the source pattern for regex
  const escapedSource = sourceDir.replace(/\./g, '\\.');

  // Create regex that matches the source path with word boundary awareness
  // Match: start of string OR non-alphanumeric before the path
  // This prevents matching .claudesmith when looking for .claude
  const regex = new RegExp(`(^|[^a-zA-Z0-9])${escapedSource}/`, 'g');

  // Replace, preserving any character that came before the path
  return str.replace(regex, `$1${targetDir}/`);
}

/**
 * Update all content for Cursor compatibility
 * Performs all transformations needed for Claude Code -> Cursor conversion:
 * 1. Path replacements (~ and relative)
 * 2. Tool name replacements in body text (excluding code blocks)
 *
 * @param {string} content - Full content to transform
 * @returns {string} Transformed content
 */
function updateContentForCursor(content) {
  if (!content || typeof content !== 'string') {
    return content;
  }

  let result = content;

  // Step 1: Extract and preserve code blocks FIRST (before any replacements)
  const codeBlocks = [];
  let blockIndex = 0;

  // Preserve fenced code blocks (```...```)
  result = result.replace(/```[\s\S]*?```/g, (match) => {
    const placeholder = `__CODE_BLOCK_${blockIndex}__`;
    codeBlocks.push({ placeholder, content: match });
    blockIndex++;
    return placeholder;
  });

  // Preserve inline code (`...`)
  result = result.replace(/`[^`]+`/g, (match) => {
    const placeholder = `__CODE_BLOCK_${blockIndex}__`;
    codeBlocks.push({ placeholder, content: match });
    blockIndex++;
    return placeholder;
  });

  // Step 2: Replace path references (now safe - code blocks are placeholders)
  // Handle both ~/.claude/ and .claude/ patterns
  result = result.replace(/~\/\.claude\//g, '~/.cursor/');

  // For relative .claude/ paths, use word-boundary-aware replacement
  // This prevents replacing .claudesmith
  result = result.replace(/(^|[^a-zA-Z0-9])\.claude\//g, '$1.cursor/');

  // Step 3: Replace tool name references in body text
  // Bash -> Shell (word boundary aware)
  result = result.replace(/\bBash tool\b/g, 'Shell tool');

  // Edit -> Write (word boundary aware)
  result = result.replace(/\bEdit tool\b/g, 'Write tool');

  // Step 4: Restore code blocks
  codeBlocks.forEach(({ placeholder, content }) => {
    result = result.replace(placeholder, content);
  });

  return result;
}

module.exports = {
  updatePaths,
  updateContentForCursor
};
