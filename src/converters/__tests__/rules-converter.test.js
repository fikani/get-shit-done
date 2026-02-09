/**
 * Tests for rules-converter.js
 * Converts Claude Code .md commands/agents to Cursor .mdc rules
 */

const { convertCommandToRule, convertAgentToRule } = require('../rules-converter');

describe('convertCommandToRule', () => {
  test('converts standard command with name and description', () => {
    const input = `---
name: gsd:help
description: Show available GSD commands and usage guide
---
<objective>
Display the complete GSD command reference.
</objective>

<execution_context>
@~/.claude/get-shit-done/workflows/help.md
</execution_context>`;

    const result = convertCommandToRule(input);

    // Should have description and alwaysApply
    expect(result).toContain('description: Show available GSD commands and usage guide');
    expect(result).toContain('alwaysApply: false');

    // Should NOT have name field
    expect(result).not.toContain('name:');

    // Body should have updated paths
    expect(result).toContain('@~/.cursor/get-shit-done/workflows/help.md');
  });

  test('removes name field from frontmatter', () => {
    const input = `---
name: gsd:test
description: Test command
---
Body content`;

    const result = convertCommandToRule(input);

    expect(result).not.toContain('name:');
    expect(result).not.toContain('gsd:test');
  });

  test('adds minimal frontmatter when none exists', () => {
    const input = `<objective>
Do something
</objective>`;

    const result = convertCommandToRule(input);

    expect(result).toContain('---');
    expect(result).toContain('description: GSD command');
    expect(result).toContain('alwaysApply: false');
    expect(result).toContain('<objective>');
  });

  test('strips tools field from frontmatter', () => {
    const input = `---
name: gsd:test
description: Test command
tools: ["bash", "edit"]
---
Body`;

    const result = convertCommandToRule(input);

    expect(result).not.toContain('tools:');
    expect(result).not.toContain('bash');
    expect(result).not.toContain('edit');
  });

  test('strips color field from frontmatter', () => {
    const input = `---
name: gsd:test
description: Test command
color: blue
---
Body`;

    const result = convertCommandToRule(input);

    expect(result).not.toContain('color:');
    expect(result).not.toContain('blue');
  });

  test('preserves multiline description', () => {
    const input = `---
name: gsd:test
description: |
  This is a multiline
  description that spans
  multiple lines
---
Body`;

    const result = convertCommandToRule(input);

    expect(result).toContain('This is a multiline');
    expect(result).toContain('description that spans');
    expect(result).toContain('multiple lines');
  });

  test('uses default description when empty', () => {
    const input = `---
name: gsd:test
description:
---
Body`;

    const result = convertCommandToRule(input);

    expect(result).toContain('description: GSD command');
  });

  test('updates paths in body content', () => {
    const input = `---
description: Test
---
See .claude/commands/ and ~/.claude/agents/`;

    const result = convertCommandToRule(input);

    expect(result).toContain('.cursor/commands/');
    expect(result).toContain('~/.cursor/agents/');
  });

  test('updates tool references in body content', () => {
    const input = `---
description: Test
---
Use the Bash tool and Edit tool`;

    const result = convertCommandToRule(input);

    expect(result).toContain('Shell tool');
    expect(result).toContain('Write tool');
  });

  test('preserves code blocks without replacing paths', () => {
    const input = `---
description: Test
---
Example:
\`\`\`
.claude/test.js
\`\`\``;

    const result = convertCommandToRule(input);

    // Code block should preserve .claude
    expect(result).toContain('```\n.claude/test.js\n```');
  });

  test('handles command with no frontmatter divider', () => {
    const input = `Just some content without frontmatter`;

    const result = convertCommandToRule(input);

    expect(result).toContain('---');
    expect(result).toContain('description: GSD command');
    expect(result).toContain('alwaysApply: false');
  });
});

describe('convertAgentToRule', () => {
  test('converts agent with description and allowed-tools', () => {
    const input = `---
description: Execute GSD plans atomically
allowed-tools: ["bash", "read", "write"]
color: green
---
<role>
You are a plan executor.
</role>`;

    const result = convertAgentToRule(input);

    // Should keep description and add alwaysApply
    expect(result).toContain('description: Execute GSD plans atomically');
    expect(result).toContain('alwaysApply: false');

    // Should strip allowed-tools and color
    expect(result).not.toContain('allowed-tools:');
    expect(result).not.toContain('color:');

    // Body should be preserved
    expect(result).toContain('<role>');
    expect(result).toContain('You are a plan executor.');
  });

  test('strips allowed-tools field', () => {
    const input = `---
description: Test agent
allowed-tools: ["bash"]
---
Body`;

    const result = convertAgentToRule(input);

    expect(result).not.toContain('allowed-tools:');
  });

  test('updates paths in agent body', () => {
    const input = `---
description: Test agent
---
See @~/.claude/workflows/test.md`;

    const result = convertAgentToRule(input);

    expect(result).toContain('@~/.cursor/workflows/test.md');
  });

  test('handles agent with no frontmatter', () => {
    const input = `<role>Agent content</role>`;

    const result = convertAgentToRule(input);

    expect(result).toContain('description: GSD command');
    expect(result).toContain('alwaysApply: false');
  });
});
