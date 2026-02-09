/**
 * Rules converter - converts Claude Code .md commands/agents to Cursor .mdc rules
 *
 * Handles:
 * - Removing 'name' field from frontmatter
 * - Adding 'description' and 'alwaysApply: false' fields
 * - Stripping invalid fields: tools, color, allowed-tools
 * - Updating paths and tool references in body via path-resolver
 */

const { updateContentForCursor } = require('./path-resolver');

/**
 * Parse frontmatter from markdown content
 * @param {string} content - Markdown content with YAML frontmatter
 * @returns {{frontmatter: Object, body: string, hasFrontmatter: boolean}}
 */
function parseFrontmatter(content) {
  if (!content || !content.startsWith('---')) {
    return { frontmatter: {}, body: content, hasFrontmatter: false };
  }

  const endIndex = content.indexOf('---', 3);
  if (endIndex === -1) {
    return { frontmatter: {}, body: content, hasFrontmatter: false };
  }

  const frontmatterText = content.substring(3, endIndex).trim();
  const body = content.substring(endIndex + 3);

  // Parse frontmatter line by line (no YAML parser dependency)
  const frontmatter = {};
  const lines = frontmatterText.split('\n');
  let currentKey = null;
  let currentValue = '';
  let inMultiline = false;

  for (const line of lines) {
    const trimmed = line.trim();

    // Skip empty lines
    if (!trimmed) {
      if (inMultiline) {
        currentValue += '\n';
      }
      continue;
    }

    // Check if this is a new key
    if (trimmed.includes(':') && !line.startsWith(' ') && !line.startsWith('-')) {
      // Save previous key if exists
      if (currentKey) {
        frontmatter[currentKey] = currentValue.trim();
      }

      // Parse new key
      const colonIndex = trimmed.indexOf(':');
      currentKey = trimmed.substring(0, colonIndex).trim();
      let value = trimmed.substring(colonIndex + 1).trim();

      // Check for multiline indicator (|)
      if (value === '|') {
        inMultiline = true;
        currentValue = '';
      } else if (value) {
        // Inline value
        inMultiline = false;
        currentValue = value;
      } else {
        // Empty value or array follows
        inMultiline = false;
        currentValue = '';
      }
    } else if (inMultiline) {
      // Multiline content
      currentValue += (currentValue ? '\n' : '') + trimmed;
    } else if (trimmed.startsWith('-')) {
      // Array item (we'll store as string for simplicity)
      if (currentKey) {
        if (!currentValue) {
          currentValue = trimmed;
        } else {
          currentValue += '\n' + trimmed;
        }
      }
    }
  }

  // Save last key
  if (currentKey) {
    frontmatter[currentKey] = currentValue.trim();
  }

  return { frontmatter, body, hasFrontmatter: true };
}

/**
 * Build new frontmatter for Cursor .mdc rule
 * @param {Object} originalFrontmatter - Original frontmatter fields
 * @returns {string} New frontmatter YAML text
 */
function buildCursorFrontmatter(originalFrontmatter) {
  const lines = [];

  // Get description (or default)
  let description = originalFrontmatter.description || 'GSD command';
  description = description.trim() || 'GSD command';

  lines.push(`description: ${description}`);
  lines.push('alwaysApply: false');

  return lines.join('\n');
}

/**
 * Convert Claude Code .md command to Cursor .mdc rule
 * @param {string} markdownContent - Original .md command content
 * @param {Object} options - Conversion options (reserved for future use)
 * @returns {string} Converted .mdc rule content
 */
function convertCommandToRule(markdownContent, options = {}) {
  const { frontmatter, body, hasFrontmatter } = parseFrontmatter(markdownContent);

  // Build new frontmatter
  const newFrontmatter = buildCursorFrontmatter(frontmatter);

  // Process body content (update paths and tool references)
  const processedBody = updateContentForCursor(body);

  // Assemble final content
  return `---\n${newFrontmatter}\n---${processedBody}`;
}

/**
 * Convert Claude Code agent to Cursor .mdc rule
 * @param {string} agentContent - Original agent .md content
 * @param {Object} options - Conversion options (reserved for future use)
 * @returns {string} Converted .mdc rule content
 */
function convertAgentToRule(agentContent, options = {}) {
  // Agents use same conversion logic as commands
  // The main difference is context (agents vs commands) but the format is identical
  return convertCommandToRule(agentContent, options);
}

module.exports = {
  convertCommandToRule,
  convertAgentToRule
};
