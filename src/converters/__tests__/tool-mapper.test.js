const { mapToolName, TOOL_MAPPINGS } = require('../tool-mapper');

describe('Tool Name Mapper', () => {
  describe('mapToolName function', () => {
    describe('direct mappings', () => {
      test('maps Bash to Shell', () => {
        const result = mapToolName('Bash');
        expect(result).toEqual({ name: 'Shell', warning: null });
      });

      test('maps Edit to Write', () => {
        const result = mapToolName('Edit');
        expect(result).toEqual({ name: 'Write', warning: null });
      });
    });

    describe('pass-through tools', () => {
      test('passes through Read unchanged', () => {
        const result = mapToolName('Read');
        expect(result).toEqual({ name: 'Read', warning: null });
      });

      test('passes through Write unchanged', () => {
        const result = mapToolName('Write');
        expect(result).toEqual({ name: 'Write', warning: null });
      });

      test('passes through Task unchanged', () => {
        const result = mapToolName('Task');
        expect(result).toEqual({ name: 'Task', warning: null });
      });

      test('passes through Grep unchanged', () => {
        const result = mapToolName('Grep');
        expect(result).toEqual({ name: 'Grep', warning: null });
      });
    });

    describe('unsupported tools with warnings', () => {
      test('handles Glob with warning', () => {
        const result = mapToolName('Glob');
        expect(result.name).toBe('Glob');
        expect(result.warning).toContain("Tool 'Glob' may not be supported in Cursor");
        expect(result.warning).toContain("Consider using 'LS' or 'Grep'");
      });

      test('handles WebFetch with warning', () => {
        const result = mapToolName('WebFetch');
        expect(result.name).toBe('WebFetch');
        expect(result.warning).toContain("Tool 'WebFetch' not built-in to Cursor");
        expect(result.warning).toContain("Recommend installing an MCP server");
      });

      test('handles WebSearch with warning', () => {
        const result = mapToolName('WebSearch');
        expect(result.name).toBe('WebSearch');
        expect(result.warning).toContain("Tool 'WebSearch' not built-in to Cursor");
        expect(result.warning).toContain("ddg-search MCP server");
      });
    });

    describe('MCP tools', () => {
      test('passes through MCP tool names unchanged without warnings', () => {
        const result = mapToolName('mcp__context7__query-docs');
        expect(result).toEqual({ name: 'mcp__context7__query-docs', warning: null });
      });

      test('handles any MCP tool pattern', () => {
        const result = mapToolName('mcp__my-server__do-thing');
        expect(result).toEqual({ name: 'mcp__my-server__do-thing', warning: null });
      });
    });

    describe('unknown tools', () => {
      test('passes through unknown tool with warning', () => {
        const result = mapToolName('UnknownTool');
        expect(result.name).toBe('UnknownTool');
        expect(result.warning).toContain("Unknown tool 'UnknownTool'");
        expect(result.warning).toContain("passing through unchanged");
      });
    });

    describe('edge cases', () => {
      test('handles empty string', () => {
        const result = mapToolName('');
        expect(result.name).toBe('');
        expect(result.warning).toContain("Unknown tool ''");
      });

      test('handles null gracefully', () => {
        const result = mapToolName(null);
        expect(result.name).toBe(null);
        expect(result.warning).toContain("Unknown tool");
      });

      test('handles undefined gracefully', () => {
        const result = mapToolName(undefined);
        expect(result.name).toBe(undefined);
        expect(result.warning).toContain("Unknown tool");
      });
    });
  });

  describe('TOOL_MAPPINGS constant', () => {
    test('exports TOOL_MAPPINGS for use by rules-converter', () => {
      expect(TOOL_MAPPINGS).toBeDefined();
      expect(typeof TOOL_MAPPINGS).toBe('object');
    });

    test('TOOL_MAPPINGS contains expected mappings', () => {
      expect(TOOL_MAPPINGS.Bash).toBe('Shell');
      expect(TOOL_MAPPINGS.Edit).toBe('Write');
    });
  });
});
