/**
 * Integration tests for the full conversion pipeline
 *
 * Tests use realistic GSD content to validate end-to-end conversion.
 * Tests cover:
 * 1. Hook conversion integration (settings.hooks -> hooks.json)
 * 2. Command conversion integration (.md -> .mdc)
 * 3. Agent conversion integration (agent .md -> .mdc rule)
 * 4. Warning collection (unsupported tools)
 * 5. Full pipeline test (hooks + commands + agents)
 */

const {
  convertHooksForCursor,
  convertCommandForCursor,
  convertAgentForCursor,
  updatePathsForCursor,
  processAttributionForCursor,
  shouldSkipStatusline,
  mapToolName,
  TOOL_MAPPINGS
} = require('../index');

describe('Hooks conversion integration', () => {
  test('converts realistic SessionStart hook with update check', () => {
    const claudeSettings = {
      hooks: {
        SessionStart: [
          {
            hooks: [
              {
                type: 'command',
                command: 'node ~/.claude/hooks/gsd-check-update.js',
                timeout: 5000
              }
            ]
          }
        ]
      }
    };

    const { result, warnings } = convertHooksForCursor(claudeSettings);

    expect(result.version).toBe(1);
    expect(result.hooks.sessionStart).toBeDefined();
    expect(result.hooks.sessionStart).toHaveLength(1);
    expect(result.hooks.sessionStart[0].type).toBe('command');
    expect(result.hooks.sessionStart[0].command).toContain('.cursor/hooks/gsd-check-update.js');
    expect(result.hooks.sessionStart[0].timeout).toBe(5000);
    expect(warnings).toHaveLength(0);
  });

  test('converts hooks with matcher-based tool filtering', () => {
    const claudeSettings = {
      hooks: {
        PreToolUse: [
          {
            hooks: [
              {
                type: 'command',
                command: 'node ~/.claude/hooks/audit-tool.js',
                matcher: {
                  tool: 'Bash'
                }
              }
            ]
          }
        ]
      }
    };

    const { result, warnings } = convertHooksForCursor(claudeSettings);

    expect(result.hooks.preToolUse).toBeDefined();
    expect(result.hooks.preToolUse[0].matcher.tool).toBe('Shell'); // Bash mapped to Shell
    expect(warnings).toHaveLength(0);
  });

  test('collects warnings for unsupported tools in matchers', () => {
    const claudeSettings = {
      hooks: {
        PreToolUse: [
          {
            hooks: [
              {
                type: 'command',
                command: 'echo "logging"',
                matcher: {
                  tool: 'WebSearch'
                }
              }
            ]
          }
        ]
      }
    };

    const { result, warnings } = convertHooksForCursor(claudeSettings);

    expect(result.hooks.preToolUse[0].matcher.tool).toBe('WebSearch');
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('WebSearch');
    expect(warnings[0]).toContain('not built-in to Cursor');
  });

  test('flattens multiple event types correctly', () => {
    const claudeSettings = {
      hooks: {
        SessionStart: [
          {
            hooks: [{ type: 'command', command: 'echo "start"' }]
          }
        ],
        Stop: [
          {
            hooks: [{ type: 'command', command: 'echo "stop"' }]
          }
        ]
      }
    };

    const { result } = convertHooksForCursor(claudeSettings);

    expect(result.hooks.sessionStart).toBeDefined();
    expect(result.hooks.stop).toBeDefined();
    expect(result.hooks.sessionStart).toHaveLength(1);
    expect(result.hooks.stop).toHaveLength(1);
  });
});

describe('Command conversion integration', () => {
  test('converts realistic GSD help command', () => {
    const helpCommand = `---
name: gsd:help
description: Show available GSD commands and usage guide
---
<objective>
Display the complete GSD command reference.

Output ONLY the reference content below. Do NOT add:
- Project-specific analysis
- Git status or file context
- Next-step suggestions
- Any commentary beyond the reference
</objective>

<execution_context>
@~/.claude/get-shit-done/workflows/help.md
</execution_context>

<process>
Output the complete GSD command reference from @~/.claude/get-shit-done/workflows/help.md.
Display the reference content directly — no additions or modifications.
</process>`;

    const result = convertCommandForCursor(helpCommand);

    // Should have frontmatter
    expect(result).toContain('---');
    expect(result).toContain('description: Show available GSD commands and usage guide');
    expect(result).toContain('alwaysApply: false');

    // Should NOT have name field
    expect(result).not.toMatch(/^name:/m);

    // Paths should be updated
    expect(result).toContain('.cursor/get-shit-done');
    expect(result).not.toContain('.claude/get-shit-done');

    // Body content should be preserved
    expect(result).toContain('<objective>');
    expect(result).toContain('<process>');
  });

  test('handles command with multiline description', () => {
    const command = `---
name: test:command
description: |
  This is a multiline description
  that spans several lines
  and should be preserved
---
Body content here`;

    const result = convertCommandForCursor(command);

    expect(result).toContain('description: This is a multiline description');
    expect(result).toContain('that spans several lines');
    expect(result).toContain('and should be preserved');
  });

  test('updates tool references in command body', () => {
    const command = `---
name: test:command
description: Test command
---
Use the Bash tool to run commands.
The Edit tool modifies files.`;

    const result = convertCommandForCursor(command);

    expect(result).toContain('Shell tool');
    expect(result).not.toContain('Bash tool');
    expect(result).toContain('Write tool');
    expect(result).not.toContain('Edit tool');
  });

  test('preserves code blocks without path replacement', () => {
    const command = `---
name: test:command
description: Test command
---
Run this command:

\`\`\`bash
cd ~/.claude/workspace
npm install
\`\`\`

Reference paths like ~/.cursor/ in text.`;

    const result = convertCommandForCursor(command);

    // Code block should preserve .claude
    expect(result).toContain('cd ~/.claude/workspace');

    // But text reference should be updated
    expect(result).toContain('~/.cursor/ in text');
  });
});

describe('Agent conversion integration', () => {
  test('converts realistic GSD agent with tools and color', () => {
    const agent = `---
name: gsd-planner
description: Creates executable phase plans with task breakdown
tools: Read, Write, Bash, Glob, Grep, WebFetch
color: green
---
<role>
You are a GSD planner. You create executable phase plans.
</role>`;

    const result = convertAgentForCursor(agent);

    // Should have frontmatter
    expect(result).toContain('---');
    expect(result).toContain('description: Creates executable phase plans with task breakdown');
    expect(result).toContain('alwaysApply: false');

    // Should NOT have name, tools, or color fields
    expect(result).not.toMatch(/^name:/m);
    expect(result).not.toMatch(/^tools:/m);
    expect(result).not.toMatch(/^color:/m);

    // Body should be preserved
    expect(result).toContain('<role>');
  });

  test('strips allowed-tools array format from agent', () => {
    const agent = `---
name: test-agent
description: Test agent
allowed-tools:
  - Read
  - Write
  - Bash
---
Agent body`;

    const result = convertAgentForCursor(agent);

    expect(result).not.toMatch(/^allowed-tools:/m);
    expect(result).not.toContain('- Read');
    expect(result).not.toContain('- Write');
  });

  test('updates paths in agent body', () => {
    const agent = `---
name: test-agent
description: Test agent
---
Reference files at @~/.claude/get-shit-done/workflows/

Use patterns from .claude/templates/`;

    const result = convertAgentForCursor(agent);

    expect(result).toContain('~/.cursor/get-shit-done');
    expect(result).toContain('.cursor/templates');
    expect(result).not.toContain('.claude');
  });
});

describe('Warning collection integration', () => {
  test('collects warnings from multiple unsupported tools', () => {
    const claudeSettings = {
      hooks: {
        PreToolUse: [
          {
            hooks: [
              {
                type: 'command',
                command: 'echo "1"',
                matcher: { tool: 'WebSearch' }
              }
            ]
          },
          {
            hooks: [
              {
                type: 'command',
                command: 'echo "2"',
                matcher: { tool: 'Glob' }
              }
            ]
          }
        ]
      }
    };

    const { warnings } = convertHooksForCursor(claudeSettings);

    expect(warnings).toHaveLength(2);
    expect(warnings.some(w => w.includes('WebSearch'))).toBe(true);
    expect(warnings.some(w => w.includes('Glob'))).toBe(true);
  });

  test('no warnings for supported tools', () => {
    const claudeSettings = {
      hooks: {
        PreToolUse: [
          {
            hooks: [
              {
                type: 'command',
                command: 'echo "1"',
                matcher: { tool: 'Bash' }
              },
              {
                type: 'command',
                command: 'echo "2"',
                matcher: { tool: 'Read' }
              }
            ]
          }
        ]
      }
    };

    const { warnings } = convertHooksForCursor(claudeSettings);

    expect(warnings).toHaveLength(0);
  });
});

describe('Full pipeline integration', () => {
  test('converts complete GSD setup with hooks, command, and agent', () => {
    // Realistic hooks configuration
    const hooks = {
      hooks: {
        SessionStart: [
          {
            hooks: [
              {
                type: 'command',
                command: 'node ~/.claude/hooks/gsd-check-update.js'
              }
            ]
          }
        ]
      }
    };

    // Realistic command
    const command = `---
name: gsd:progress
description: Show project progress and phase status
---
<objective>
Display current project progress.
</objective>

<execution_context>
@~/.claude/get-shit-done/workflows/progress.md
</execution_context>`;

    // Realistic agent
    const agent = `---
name: gsd-executor
description: Execute phase plans atomically
tools: Read, Write, Bash, Grep
color: cyan
---
<role>
You are a GSD executor. You implement plans.
</role>`;

    // Convert all components
    const hooksResult = convertHooksForCursor(hooks);
    const commandResult = convertCommandForCursor(command);
    const agentResult = convertAgentForCursor(agent);

    // Verify hooks conversion
    expect(hooksResult.result.version).toBe(1);
    expect(hooksResult.result.hooks.sessionStart).toBeDefined();
    expect(hooksResult.result.hooks.sessionStart[0].command).toContain('.cursor/hooks');
    expect(hooksResult.warnings).toHaveLength(0);

    // Verify command conversion
    expect(commandResult).toContain('description: Show project progress and phase status');
    expect(commandResult).toContain('alwaysApply: false');
    expect(commandResult).not.toMatch(/^name:/m);
    expect(commandResult).toContain('.cursor/get-shit-done');

    // Verify agent conversion
    expect(agentResult).toContain('description: Execute phase plans atomically');
    expect(agentResult).toContain('alwaysApply: false');
    expect(agentResult).not.toMatch(/^name:/m);
    expect(agentResult).not.toMatch(/^tools:/m);
    expect(agentResult).not.toMatch(/^color:/m);

    // All conversions should be valid .mdc/.json structures
    expect(() => JSON.parse(JSON.stringify(hooksResult.result))).not.toThrow();
    expect(commandResult.startsWith('---')).toBe(true);
    expect(agentResult.startsWith('---')).toBe(true);
  });

  test('API exports are consistent and complete', () => {
    // Verify all expected exports exist
    expect(typeof convertHooksForCursor).toBe('function');
    expect(typeof convertCommandForCursor).toBe('function');
    expect(typeof convertAgentForCursor).toBe('function');
    expect(typeof updatePathsForCursor).toBe('function');
    expect(typeof processAttributionForCursor).toBe('function');
    expect(typeof shouldSkipStatusline).toBe('function');
    expect(typeof mapToolName).toBe('function');
    expect(typeof TOOL_MAPPINGS).toBe('object');

    // Verify tool mappings are accessible
    expect(TOOL_MAPPINGS.Bash).toBe('Shell');
    expect(TOOL_MAPPINGS.Edit).toBe('Write');
  });

  test('attribution and statusline utilities work with other converters', () => {
    const content = `Some content

Co-Authored-By: Claude <noreply@anthropic.com>`;

    const processed = processAttributionForCursor(content);
    expect(processed).not.toContain('Co-Authored-By');

    expect(shouldSkipStatusline('cursor')).toBe(true);
    expect(shouldSkipStatusline('claude')).toBe(false);
  });
});

describe('Structural validation', () => {
  test('converted hooks have correct JSON structure', () => {
    const claudeSettings = {
      hooks: {
        SessionStart: [
          {
            hooks: [{ type: 'command', command: 'echo "test"' }]
          }
        ]
      }
    };

    const { result } = convertHooksForCursor(claudeSettings);

    // Should be valid JSON structure
    expect(typeof result).toBe('object');
    expect(typeof result.version).toBe('number');
    expect(typeof result.hooks).toBe('object');
    expect(Array.isArray(result.hooks.sessionStart)).toBe(true);
  });

  test('converted commands have correct frontmatter structure', () => {
    const command = `---
name: test
description: Test
---
Body`;

    const result = convertCommandForCursor(command);

    // Should start with frontmatter delimiter
    expect(result.startsWith('---\n')).toBe(true);

    // Should have closing frontmatter delimiter
    const parts = result.split('---');
    expect(parts.length).toBeGreaterThanOrEqual(3);

    // Frontmatter should have required fields
    const frontmatter = parts[1];
    expect(frontmatter).toContain('description:');
    expect(frontmatter).toContain('alwaysApply:');
  });

  test('empty inputs produce valid outputs', () => {
    const emptyHooks = {};
    const { result } = convertHooksForCursor(emptyHooks);
    expect(result.version).toBe(1);
    expect(result.hooks).toEqual({});

    const emptyCommand = 'No frontmatter';
    const commandResult = convertCommandForCursor(emptyCommand);
    expect(commandResult).toContain('description: GSD command');
    expect(commandResult).toContain('alwaysApply: false');
  });
});
