/**
 * Tests for path-resolver.js
 * Converts .claude/ path references to .cursor/ equivalents
 */

const { updatePaths, updateContentForCursor } = require('../path-resolver');

describe('updatePaths', () => {
  test('converts relative .claude/ paths to .cursor/', () => {
    expect(updatePaths('.claude/hooks/gsd-check-update.js', '.claude', '.cursor'))
      .toBe('.cursor/hooks/gsd-check-update.js');
  });

  test('converts home directory ~/.claude/ paths to ~/.cursor/', () => {
    expect(updatePaths('~/.claude/get-shit-done/workflows/help.md', '~/.claude', '~/.cursor'))
      .toBe('~/.cursor/get-shit-done/workflows/help.md');
  });

  test('returns unchanged string when no matching paths', () => {
    expect(updatePaths('no paths here', '.claude', '.cursor'))
      .toBe('no paths here');
  });

  test('handles multiple replacements in one string', () => {
    expect(updatePaths('.claude/first and .claude/second', '.claude', '.cursor'))
      .toBe('.cursor/first and .cursor/second');
  });

  test('handles path at start of line', () => {
    expect(updatePaths('.claude/commands/help.md', '.claude', '.cursor'))
      .toBe('.cursor/commands/help.md');
  });

  test('does not replace .claude when part of another word', () => {
    expect(updatePaths('.claudesmith is not a path', '.claude', '.cursor'))
      .toBe('.claudesmith is not a path');
  });
});

describe('updateContentForCursor', () => {
  test('replaces ~/.claude/ with ~/.cursor/', () => {
    const content = 'See @~/.claude/get-shit-done/workflows/help.md';
    expect(updateContentForCursor(content))
      .toBe('See @~/.cursor/get-shit-done/workflows/help.md');
  });

  test('replaces relative .claude/ with .cursor/', () => {
    const content = 'Load .claude/hooks/pre-commit.js';
    expect(updateContentForCursor(content))
      .toBe('Load .cursor/hooks/pre-commit.js');
  });

  test('handles multiple path types in same content', () => {
    const content = 'Both ~/.claude/agents and .claude/commands paths';
    expect(updateContentForCursor(content))
      .toBe('Both ~/.cursor/agents and .cursor/commands paths');
  });

  test('does not replace inside code fences', () => {
    const content = '```\n.claude/test.js\n```';
    // Code fences should be preserved
    expect(updateContentForCursor(content))
      .toBe('```\n.claude/test.js\n```');
  });

  test('does not replace inside inline code', () => {
    const content = 'Use `~/.claude/config.json` for settings';
    // Inline code should be preserved
    expect(updateContentForCursor(content))
      .toBe('Use `~/.claude/config.json` for settings');
  });

  test('replaces tool name Bash with Shell in body text', () => {
    const content = 'Use the Bash tool to run commands';
    expect(updateContentForCursor(content))
      .toBe('Use the Shell tool to run commands');
  });

  test('replaces tool name Edit with Write in body text', () => {
    const content = 'Use the Edit tool to modify files';
    expect(updateContentForCursor(content))
      .toBe('Use the Write tool to modify files');
  });

  test('does not replace Bash in code blocks', () => {
    const content = '```bash\necho "test"\n```';
    expect(updateContentForCursor(content))
      .toBe('```bash\necho "test"\n```');
  });

  test('handles @reference syntax with path', () => {
    const content = '@~/.claude/workflows/test.md';
    expect(updateContentForCursor(content))
      .toBe('@~/.cursor/workflows/test.md');
  });

  test('does not replace .claude when part of another word', () => {
    const content = 'The .claudesmith file is special';
    expect(updateContentForCursor(content))
      .toBe('The .claudesmith file is special');
  });

  test('handles empty content', () => {
    expect(updateContentForCursor('')).toBe('');
  });

  test('handles content with no replacements needed', () => {
    const content = 'This is just plain text';
    expect(updateContentForCursor(content))
      .toBe('This is just plain text');
  });
});
