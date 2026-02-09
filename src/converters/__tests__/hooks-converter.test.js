const { convertHooks } = require('../hooks-converter');

describe('Hooks Converter', () => {
  describe('basic structure conversion', () => {
    test('converts empty hooks object', () => {
      const input = { hooks: {} };
      const result = convertHooks(input);

      expect(result.result).toEqual({
        version: 1,
        hooks: {}
      });
      expect(result.warnings).toEqual([]);
    });

    test('adds version:1 to output', () => {
      const input = {
        hooks: {
          SessionStart: [
            {
              hooks: [
                { type: 'command', command: 'echo test' }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.version).toBe(1);
    });
  });

  describe('event name conversion', () => {
    test('converts SessionStart to sessionStart', () => {
      const input = {
        hooks: {
          SessionStart: [
            {
              hooks: [
                { type: 'command', command: 'echo start' }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.sessionStart).toBeDefined();
      expect(result.result.hooks.SessionStart).toBeUndefined();
    });

    test('converts Stop to stop', () => {
      const input = {
        hooks: {
          Stop: [
            {
              hooks: [
                { type: 'command', command: 'echo stop' }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.stop).toBeDefined();
    });

    test('converts PreToolUse to preToolUse', () => {
      const input = {
        hooks: {
          PreToolUse: [
            {
              hooks: [
                { type: 'command', command: 'echo pre' }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.preToolUse).toBeDefined();
    });

    test('converts PostToolUse to postToolUse', () => {
      const input = {
        hooks: {
          PostToolUse: [
            {
              hooks: [
                { type: 'command', command: 'echo post' }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.postToolUse).toBeDefined();
    });

    test('converts PostToolUseFailure to postToolUseFailure', () => {
      const input = {
        hooks: {
          PostToolUseFailure: [
            {
              hooks: [
                { type: 'command', command: 'echo failure' }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.postToolUseFailure).toBeDefined();
    });

    test('converts SessionEnd to sessionEnd', () => {
      const input = {
        hooks: {
          SessionEnd: [
            {
              hooks: [
                { type: 'command', command: 'echo end' }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.sessionEnd).toBeDefined();
    });

    test('handles unknown event name with warning', () => {
      const input = {
        hooks: {
          UnknownEvent: [
            {
              hooks: [
                { type: 'command', command: 'echo unknown' }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.UnknownEvent).toBeUndefined();
      expect(result.warnings).toContain("Warning: Unknown event 'UnknownEvent' - skipping");
    });
  });

  describe('structure flattening', () => {
    test('flattens single hook from nested structure', () => {
      const input = {
        hooks: {
          SessionStart: [
            {
              hooks: [
                { type: 'command', command: 'echo test' }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.sessionStart).toEqual([
        { command: 'echo test', type: 'command' }
      ]);
    });

    test('flattens multiple hooks in single entry', () => {
      const input = {
        hooks: {
          SessionStart: [
            {
              hooks: [
                { type: 'command', command: 'echo first' },
                { type: 'command', command: 'echo second' }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.sessionStart).toEqual([
        { command: 'echo first', type: 'command' },
        { command: 'echo second', type: 'command' }
      ]);
    });

    test('flattens multiple entries into single array', () => {
      const input = {
        hooks: {
          SessionStart: [
            {
              hooks: [
                { type: 'command', command: 'echo first' }
              ]
            },
            {
              hooks: [
                { type: 'command', command: 'echo second' }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.sessionStart).toEqual([
        { command: 'echo first', type: 'command' },
        { command: 'echo second', type: 'command' }
      ]);
    });
  });

  describe('path conversion', () => {
    test('converts .claude/ to .cursor/ in commands', () => {
      const input = {
        hooks: {
          SessionStart: [
            {
              hooks: [
                { type: 'command', command: 'node .claude/hooks/gsd-check-update.js' }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.sessionStart[0].command).toBe('node .cursor/hooks/gsd-check-update.js');
    });

    test('converts multiple .claude/ occurrences in same command', () => {
      const input = {
        hooks: {
          SessionStart: [
            {
              hooks: [
                { type: 'command', command: 'cp .claude/config .claude/backup' }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.sessionStart[0].command).toBe('cp .cursor/config .cursor/backup');
    });
  });

  describe('hook properties preservation', () => {
    test('preserves timeout field', () => {
      const input = {
        hooks: {
          SessionStart: [
            {
              hooks: [
                { type: 'command', command: 'echo test', timeout: 5000 }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.sessionStart[0].timeout).toBe(5000);
    });

    test('preserves all hook properties', () => {
      const input = {
        hooks: {
          SessionStart: [
            {
              hooks: [
                {
                  type: 'command',
                  command: 'echo test',
                  timeout: 5000,
                  customProp: 'value'
                }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.sessionStart[0]).toEqual({
        command: 'echo test',
        type: 'command',
        timeout: 5000,
        customProp: 'value'
      });
    });
  });

  describe('matcher tool name conversion', () => {
    test('converts tool name in matcher using tool-mapper', () => {
      const input = {
        hooks: {
          PreToolUse: [
            {
              hooks: [
                {
                  type: 'command',
                  command: 'echo before bash',
                  matcher: { tool: 'Bash' }
                }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.preToolUse[0].matcher.tool).toBe('Shell');
    });

    test('collects warnings from tool mapper', () => {
      const input = {
        hooks: {
          PreToolUse: [
            {
              hooks: [
                {
                  type: 'command',
                  command: 'echo before glob',
                  matcher: { tool: 'Glob' }
                }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.preToolUse[0].matcher.tool).toBe('Glob');
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings[0]).toContain('Glob');
    });

    test('handles matcher without tool field', () => {
      const input = {
        hooks: {
          PreToolUse: [
            {
              hooks: [
                {
                  type: 'command',
                  command: 'echo before',
                  matcher: { someOtherField: 'value' }
                }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.preToolUse[0].matcher).toEqual({ someOtherField: 'value' });
    });
  });

  describe('multiple events', () => {
    test('converts multiple events independently', () => {
      const input = {
        hooks: {
          SessionStart: [
            {
              hooks: [
                { type: 'command', command: 'echo start' }
              ]
            }
          ],
          Stop: [
            {
              hooks: [
                { type: 'command', command: 'echo stop' }
              ]
            }
          ],
          SessionEnd: [
            {
              hooks: [
                { type: 'command', command: 'echo end' }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.sessionStart).toBeDefined();
      expect(result.result.hooks.stop).toBeDefined();
      expect(result.result.hooks.sessionEnd).toBeDefined();
      expect(Object.keys(result.result.hooks).length).toBe(3);
    });
  });

  describe('edge cases', () => {
    test('handles missing hooks property', () => {
      const input = {};
      const result = convertHooks(input);

      expect(result.result).toEqual({
        version: 1,
        hooks: {}
      });
    });

    test('handles null input gracefully', () => {
      const result = convertHooks(null);

      expect(result.result).toEqual({
        version: 1,
        hooks: {}
      });
    });

    test('handles undefined input gracefully', () => {
      const result = convertHooks(undefined);

      expect(result.result).toEqual({
        version: 1,
        hooks: {}
      });
    });

    test('handles entry without hooks array', () => {
      const input = {
        hooks: {
          SessionStart: [
            {}
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.sessionStart).toEqual([]);
    });

    test('handles empty hooks array in entry', () => {
      const input = {
        hooks: {
          SessionStart: [
            {
              hooks: []
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result.hooks.sessionStart).toEqual([]);
    });
  });

  describe('complete example from spec', () => {
    test('converts complex example correctly', () => {
      const input = {
        hooks: {
          SessionStart: [
            {
              hooks: [
                { type: 'command', command: 'node .claude/hooks/gsd-check-update.js' }
              ]
            }
          ],
          Stop: [
            {
              hooks: [
                { type: 'command', command: 'echo stopped' }
              ]
            }
          ]
        }
      };
      const result = convertHooks(input);

      expect(result.result).toEqual({
        version: 1,
        hooks: {
          sessionStart: [
            { command: 'node .cursor/hooks/gsd-check-update.js', type: 'command' }
          ],
          stop: [
            { command: 'echo stopped', type: 'command' }
          ]
        }
      });
    });
  });
});
