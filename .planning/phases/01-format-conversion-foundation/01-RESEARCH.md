# Phase 1: Format Conversion Foundation - Research

**Researched:** 2026-02-09
**Domain:** JSON format conversion, Cursor CLI hooks and rules, path resolution
**Confidence:** HIGH

## Summary

Phase 1 creates conversion functions to transform Claude Code configuration formats (settings.json with hooks, .md commands) into Cursor CLI equivalents (hooks.json, .mdc rules). The conversion must handle structural differences, tool name mappings, event name casing changes, and path reference updates while maintaining the same user experience as Claude Code installation.

The research confirms that Cursor's hook and rule formats are well-documented with clear schemas. The primary challenges are structural transformation (nested to flat arrays), event name casing (PascalCase→camelCase), tool name mapping (Bash→Shell, Edit→Write), and handling unsupported tools (Glob, WebFetch, WebSearch).

**Primary recommendation:** Build conversion functions as pure transformers with clear input/output contracts. Use official Cursor hooks.json schema for validation. Follow the existing GSD installer's attribution and path resolution patterns, adapting them for Cursor's directory structure.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Overall Philosophy:**
- Maintain Claude Code experience: Conversion should feel exactly like installing to Claude Code — same user experience, same reliability
- Parity goal: Users should not notice they're using a different CLI runtime

**Error Handling:**
- Unmapped tools: Warn but include unconverted tool name in output — let Cursor handle it
  - Show warning during conversion: "Warning: Tool 'X' may not be supported in Cursor"
  - Don't fail conversion, don't skip silently
  - Example: Web search tool → include in output + recommend MCP server installation

**MCP Integration Strategy:**
- Web search handling: Use MCP server instead of built-in tool
  - Configuration: `"ddg-search": {"command": "npx", "args": ["-y", "@oevortex/ddg_search@latest"]}`
  - Installer should configure this automatically when detecting web search usage

**Validation Depth:**
- Structure validation only: Check JSON schema and required fields
  - Fast conversion without execution overhead
  - Trust that correctly structured hooks will work
  - Don't run converted hooks in test environment during conversion

**Installation Output:**
- Match Claude Code style: Use existing GSD installer output patterns
  - Progress indicators for conversion steps
  - Completion messages that match current installer
  - Same verbosity level as Claude Code installation

### Claude's Discretion

- Attribution handling details (Co-Authored-By format in Cursor)
- Specific error message wording
- Internal conversion algorithm optimizations
- Test suite structure and coverage approach

### Research Areas Required

1. **Interactive Questioning Mechanism:** How does Cursor handle interactive prompts? Does AskUserQuestion work, or is there an alternative?
2. **Hook Execution Context:** Working directory, environment variables, exit codes
3. **Command/Rule Loading Lifecycle:** When does Cursor discover .mdc files? Autocomplete behavior?
4. **MCP Integration:** How do MCP servers interact with hooks and commands?

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope.

</user_constraints>

## Standard Stack

### Core Libraries

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Node.js | 18+ | Runtime for installer and conversion | Already used by GSD installer |
| JSON Schema | Draft 7 | Validation of converted hooks.json | Cursor's official schema format |
| fs/path | Node built-in | File operations and path resolution | Zero dependencies, cross-platform |

### Validation Tools

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| JSON.parse/stringify | Node built-in | JSON manipulation | All conversion operations |
| cursor-hooks schema | Latest | hooks.json schema validation | Post-conversion validation |

**Installation:**
No external dependencies needed for conversion. All tools are Node.js built-ins or GSD's existing dependencies.

## Architecture Patterns

### Recommended Conversion Structure

```
src/
├── converters/
│   ├── hooks-converter.js      # settings.json hooks → hooks.json
│   ├── rules-converter.js      # .md commands → .mdc rules
│   ├── tool-mapper.js          # Tool name mappings
│   └── path-resolver.js        # Path reference updates
├── validators/
│   ├── hooks-validator.js      # Validate hooks.json structure
│   └── rules-validator.js      # Validate .mdc frontmatter
└── utils/
    ├── event-mapper.js         # Event name casing
    └── attribution-handler.js  # Co-Authored-By processing
```

### Pattern 1: Hooks Structure Transformation

**What:** Convert Claude Code's nested hooks structure to Cursor's flat array format

**When to use:** Converting settings.json hooks to hooks.json

**Source format (Claude Code):**
```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node .claude/hooks/gsd-check-update.js"
          }
        ]
      }
    ]
  }
}
```

**Target format (Cursor):**
```json
{
  "version": 1,
  "hooks": {
    "sessionStart": [
      {
        "command": "node .cursor/hooks/gsd-check-update.js",
        "type": "command"
      }
    ]
  }
}
```

**Key transformation rules:**
1. Flatten nested `{ hooks: [ { hooks: [...] } ] }` → direct array
2. Convert event names: PascalCase → camelCase (SessionStart → sessionStart, Stop → stop)
3. Update paths: `.claude/` → `.cursor/`
4. Add `version: 1` at root level
5. Move `type` and `command` to same level (no nesting)

Source: [Cursor Hooks Documentation](https://cursor.com/docs/agent/hooks), [Hooks in Cursor and Claude Code Guide](https://mlearning.substack.com/p/hooks-in-cursor-and-claude-code-a-step-by-step-guide)

### Pattern 2: Command to Rule Conversion

**What:** Convert .md commands with YAML frontmatter to .mdc rules

**When to use:** Converting commands/gsd/*.md files to .cursor/rules/*.mdc

**Source format (.md command):**
```markdown
---
name: gsd:help
description: Show available GSD commands and usage guide
---
<objective>
Display the complete GSD command reference.
</objective>
```

**Target format (.mdc rule):**
```markdown
---
description: Show available GSD commands and usage guide
alwaysApply: false
globs: "**/*.md"
---
<objective>
Display the complete GSD command reference.
</objective>
```

**Key transformation rules:**
1. Remove `name:` field (filename determines command name)
2. Keep `description:` field
3. Add `alwaysApply: false` (default for commands)
4. Add `globs:` field if applicable
5. Update path references in body: `~/.claude/` → `~/.cursor/`

Source: [Cursor Rules Documentation](https://cursor.com/docs/context/rules), [Medium: A Rule That Writes the Rules](https://medium.com/@devlato/a-rule-that-writes-the-rules-exploring-rules-mdc-288dc6cf4092)

### Pattern 3: Tool Name Mapping

**What:** Map Claude Code tool names to Cursor equivalents

**When to use:** Processing hook commands and rule references

**Mappings:**
```javascript
const toolMappings = {
  // Core mappings (high confidence)
  'Bash': 'Shell',
  'Edit': 'Write',
  'Read': 'Read',        // Same in both
  'Write': 'Write',      // Same in both
  'Task': 'Task',        // Same in both
  'Grep': 'Grep',        // Same in both

  // Unsupported tools → warn + recommend alternatives
  'Glob': null,          // Not in Cursor CLI → use LS or Grep
  'WebFetch': null,      // Not built-in → recommend MCP server
  'WebSearch': null,     // Not built-in → recommend ddg-search MCP

  // MCP tools (preserve as-is)
  'mcp__*': 'mcp__*'     // Pattern: keep MCP tool names unchanged
};
```

**Warning messages:**
- "Warning: Tool 'Glob' may not be supported in Cursor. Consider using 'LS' or 'Grep' instead."
- "Warning: Tool 'WebSearch' not built-in to Cursor. Recommend installing ddg-search MCP server."

Source: [Cursor Agent Tools List](https://forum.cursor.com/t/agent-tools-list/31197), [Cursor CLI Blog](https://cursor.com/blog/cli)

### Pattern 4: Path Resolution

**What:** Update path references for Cursor's directory structure

**When to use:** Converting all file content (hooks, commands, agents, workflows)

**Resolution rules:**
```javascript
const pathMappings = {
  // Directory names
  '.claude': '.cursor',
  '~/.claude': '~/.cursor',

  // File references
  '.claude/hooks': '.cursor/hooks',
  '.claude/commands': '.cursor/rules',
  '.claude/agents': '.cursor/agents',

  // Command invocation syntax
  '/gsd:': '/gsd:',  // Keep same for Cursor
};
```

**Special cases:**
1. Global vs. local: Both use same relative paths (.cursor/)
2. Project hooks: Run from project root (CURSOR_PROJECT_DIR set)
3. User hooks: Run from ~/.cursor/ (working directory)

Source: [Cursor Configuration Docs](https://cursor.com/docs/cli/reference/configuration)

### Anti-Patterns to Avoid

- **Don't hardcode paths:** Use path resolution functions for all directory references
- **Don't fail on unknown tools:** Warn and include original name (fail-open approach)
- **Don't validate by execution:** Structure validation only, no hook execution during conversion
- **Don't double-process attribution:** Check if Co-Authored-By already exists before adding

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| JSON Schema validation | Custom validator | Built-in JSON.parse + cursor-hooks schema | Official schema available, no need for custom |
| Path normalization | String replacement loops | Node.js path.normalize, path.resolve | Cross-platform, handles edge cases |
| Event name casing | Manual string manipulation | Simple mapping object + .toLowerCase() | Clear, maintainable, testable |
| Hook execution testing | Custom test harness | Trust Cursor's validation | User constraint: structure validation only |

**Key insight:** Cursor provides official schema and clear documentation. Don't build validation layers that duplicate Cursor's runtime checks. Focus on correct structural transformation.

## Common Pitfalls

### Pitfall 1: Event Name Casing Confusion

**What goes wrong:** Mixing up PascalCase (Claude Code) with camelCase (Cursor) event names

**Why it happens:** Documentation shows both formats in different contexts

**How to avoid:** Use explicit mapping object with all event names documented:
```javascript
const eventNameMap = {
  'SessionStart': 'sessionStart',
  'Stop': 'stop',
  'PreToolUse': 'preToolUse',
  'PostToolUse': 'postToolUse',
  // etc.
};
```

**Warning signs:** Hooks not firing, "unknown event" errors in Cursor logs

Source: [Cursor Hooks Documentation](https://cursor.com/docs/agent/hooks)

### Pitfall 2: Nested Structure Preservation

**What goes wrong:** Keeping Claude Code's nested `{ hooks: [ { hooks: [...] } ] }` structure in Cursor output

**Why it happens:** Easy to copy structure without flattening

**How to avoid:** Always flatten to single array level:
```javascript
// WRONG (keeps nesting)
hooks.SessionStart = claudeHooks.SessionStart;

// RIGHT (flattens)
hooks.sessionStart = claudeHooks.SessionStart
  .flatMap(entry => entry.hooks || [])
  .map(hook => ({
    command: hook.command,
    type: hook.type || 'command'
  }));
```

**Warning signs:** Hooks.json parses but hooks don't fire

Source: [Claude Code Settings Structure](https://code.claude.com/docs/en/settings), [Cursor Hooks Deep Dive](https://blog.gitbutler.com/cursor-hooks-deep-dive)

### Pitfall 3: Path Reference Incompleteness

**What goes wrong:** Updating only obvious path references (e.g., settings.json) but missing embedded references in workflow files, templates, or agent prompts

**Why it happens:** Path references appear in multiple file types (.md, .js, .json)

**How to avoid:** Process ALL file types during conversion:
1. Hook commands: Update .claude/ → .cursor/ in command paths
2. Command bodies: Update path references in markdown content
3. Agent files: Update path references in prompts and examples
4. Workflow templates: Update all @~/.claude/ references

**Warning signs:** Commands reference non-existent files, agents can't find templates

Source: Examination of GSD codebase structure

### Pitfall 4: Attribution Double-Processing

**What goes wrong:** Adding Co-Authored-By line when it already exists, or removing when user wants it

**Why it happens:** Claude Code and Cursor handle attribution differently

**How to avoid:**
1. Check Cursor's git configuration for attribution preferences
2. Only process if line doesn't already exist
3. Respect user's .cursor/settings.json attribution config if present

**Warning signs:** Duplicate Co-Authored-By lines, incorrect attribution format

Source: [How to Use Git with Claude Code](https://dev.to/deployhq/how-to-use-git-with-claude-code-understanding-the-co-authored-by-attribution-3boi), [Cursor Git Docs](https://cursor.com/docs/integrations/git)

### Pitfall 5: Tool Name Partial Mapping

**What goes wrong:** Mapping only tool names in hooks but missing tool references in command text, matcher patterns, or workflow descriptions

**Why it happens:** Tool names appear in multiple contexts beyond just hook commands

**How to avoid:** Map tool names consistently across:
1. Hook command strings
2. Hook matcher patterns (e.g., `matcher: "Bash"` → `matcher: "Shell"`)
3. Command/rule content (text references to tools)
4. Agent frontmatter (allowed-tools lists)

**Warning signs:** Tool references work in some contexts but fail in others

Source: [Cursor Tools Documentation](https://cursor.com/docs/agent/tools)

## Research Findings: Critical Questions

### 1. Interactive Questioning Mechanism

**Status:** RESOLVED (Medium confidence)

**Finding:** Cursor does NOT have an equivalent to Claude Code's AskUserQuestion tool in the CLI as of early 2026. However:
- **Plan Mode workaround:** Interactive questions work in Plan Mode (Shift+Tab)
- **Agent improvements:** Cursor 2.4+ has enhanced interactive Q&A where agents can ask clarifying questions and continue work while waiting for response
- **Recommendation:** GSD workflows that use AskUserQuestion should be adapted to use Plan Mode prompting or structured input collection at workflow start

**Sources:**
- [GitHub Issue: Interactive UI for AskUserQuestion](https://github.com/anthropics/claude-code/issues/12609)
- [Cursor Modes Documentation](https://cursor.com/docs/agent/modes)
- [Cursor 2.4 Changelog](https://cursor.com/changelog)

**Impact on Phase 1:** No direct impact on conversion (AskUserQuestion isn't in hooks). Documented for Phase 3 workflow adaptation.

### 2. Hook Execution Context

**Status:** RESOLVED (High confidence)

**Working directories:**
- Project hooks (`.cursor/hooks.json`): Execute from project root
- User hooks (`~/.cursor/hooks.json`): Execute from `~/.cursor/`
- Enterprise hooks: Execute from enterprise config directory

**Environment variables provided:**
- `CURSOR_PROJECT_DIR`: Workspace root
- `CURSOR_VERSION`: Application version
- `CURSOR_USER_EMAIL`: Authenticated user (if logged in)
- `CURSOR_CODE_REMOTE`: Remote workspace identifier
- `CLAUDE_PROJECT_DIR`: Alias for project directory (compatibility)

**Exit codes:**
- `0`: Success, use hook output
- `2`: Block action (deny permission)
- Other codes: Fail-open (proceed), except beforeMCPExecution and beforeReadFile (fail-closed)

**Source:** [Cursor Hooks Documentation](https://cursor.com/docs/agent/hooks) (fetched directly)

**Impact on Phase 1:** Hook commands must use relative paths from correct working directory. Environment variable references should be preserved/updated.

### 3. Command/Rule Loading Lifecycle

**Status:** RESOLVED (Medium confidence)

**Discovery process:**
1. Cursor scans `.cursor/rules/` directory on startup
2. Supports both `.md` and `.mdc` extensions
3. Hierarchical structure allowed (subdirectories)
4. Rules with `alwaysApply: true` activate globally
5. Rules with `alwaysApply: false` activate based on `globs` patterns or description relevance

**Autocomplete:**
- Custom commands appear as `/command-name` in autocomplete
- Agent Autocomplete (v1.7+) suggests commands contextually
- Commands from `.cursor/commands/*.md` work as reusable prompts

**Precedence order:**
1. Team Rules (highest priority)
2. Project Rules (`.cursor/rules/`)
3. User Rules (`~/.cursor/rules/`)

**Sources:**
- [Cursor Rules Documentation](https://cursor.com/docs/context/rules)
- [Cursor Features Page](https://cursor.com/features)
- [Beyond Autocomplete: Cursor Directory Guide](https://skywork.ai/skypage/en/Beyond-Autocomplete-How-Cursor-Directory-and-Custom-Rules-Transformed-My-Workflow/1972855244189659136)

**Impact on Phase 1:** Commands convert to `.mdc` rules in `.cursor/rules/`. Frontmatter must include correct `description` and `alwaysApply` fields for proper discovery.

### 4. MCP Integration

**Status:** RESOLVED (High confidence)

**Configuration location:** `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (user)

**Structure:**
```json
{
  "mcpServers": {
    "server-name": {
      "command": "npx",
      "args": ["-y", "@oevortex/ddg_search@latest"],
      "env": {
        "API_KEY": "optional-key"
      }
    }
  }
}
```

**Hook integration:**
- `beforeMCPExecution`: Fires before MCP tool use (can block)
- `afterMCPExecution`: Fires after MCP tool completes
- MCP tools appear as `mcp__server-name__tool-name` in tool calls

**Lifecycle:**
- MCP servers start on-demand when first tool is called
- Server-Sent Events (SSE) communication
- Tools auto-discovered and registered

**Web search replacement:**
- No built-in WebSearch tool in Cursor
- Recommend `@oevortex/ddg_search` MCP server
- Installer should configure automatically when detecting WebSearch usage

**Sources:**
- [Cursor MCP Documentation](https://cursor.com/docs/cli/mcp)
- [DuckDuckGo Search MCP](https://mcpcursor.com/server/duckduckgo-search-1-mcp)
- [Cursor MCP Setup Guide](https://claudefa.st/blog/tools/mcp-extensions/cursor-mcp-setup)

**Impact on Phase 1:**
1. MCP tool names (mcp__*) must be preserved unchanged
2. WebSearch usage triggers MCP server recommendation
3. Conversion should check for existing mcp.json and merge if present

## Code Examples

### Example 1: Hooks Conversion Function

```javascript
// Source: Based on Cursor hooks.json schema and Claude Code settings.json structure
function convertHooks(claudeSettings) {
  const cursorHooks = {
    version: 1,
    hooks: {}
  };

  // Event name mapping (PascalCase → camelCase)
  const eventMap = {
    'SessionStart': 'sessionStart',
    'Stop': 'stop',
    'PreToolUse': 'preToolUse',
    'PostToolUse': 'postToolUse',
    'PostToolUseFailure': 'postToolUseFailure'
  };

  // Process each hook type
  for (const [claudeEvent, hookEntries] of Object.entries(claudeSettings.hooks || {})) {
    const cursorEvent = eventMap[claudeEvent];
    if (!cursorEvent) {
      console.warn(`Unknown hook event: ${claudeEvent}`);
      continue;
    }

    // Flatten nested structure
    cursorHooks.hooks[cursorEvent] = hookEntries
      .flatMap(entry => entry.hooks || [])
      .map(hook => ({
        command: updatePaths(hook.command, '.claude', '.cursor'),
        type: hook.type || 'command',
        ...(hook.timeout && { timeout: hook.timeout })
      }));
  }

  return cursorHooks;
}

function updatePaths(str, from, to) {
  return str.replace(new RegExp(from.replace('.', '\\.'), 'g'), to);
}
```

### Example 2: Rule Frontmatter Conversion

```javascript
// Source: Based on .mdc frontmatter schema from Cursor documentation
function convertCommandToRule(markdownContent) {
  const frontmatterMatch = markdownContent.match(/^---\n([\s\S]*?)\n---/);
  if (!frontmatterMatch) return markdownContent;

  const frontmatter = parseFrontmatter(frontmatterMatch[1]);
  const body = markdownContent.slice(frontmatterMatch[0].length);

  // Build .mdc frontmatter
  const mdcFrontmatter = {
    description: frontmatter.description || 'GSD command',
    alwaysApply: frontmatter.alwaysApply || false,
    ...(frontmatter.globs && { globs: frontmatter.globs })
  };

  // Remove 'name' field (not used in .mdc)
  delete mdcFrontmatter.name;

  // Update path references in body
  const updatedBody = body
    .replace(/~\/\.claude\//g, '~/.cursor/')
    .replace(/\.claude\//g, '.cursor/');

  return `---\n${stringifyFrontmatter(mdcFrontmatter)}\n---${updatedBody}`;
}
```

### Example 3: Tool Name Mapper

```javascript
// Source: Based on Cursor CLI tool documentation and Claude Code tool names
const TOOL_MAPPINGS = {
  // Exact mappings
  'Bash': 'Shell',
  'Edit': 'Write',
  'Read': 'Read',
  'Write': 'Write',
  'Task': 'Task',
  'Grep': 'Grep',

  // Unsupported → null (will warn)
  'Glob': null,
  'WebFetch': null,
  'WebSearch': null
};

function mapToolName(claudeTool) {
  // Preserve MCP tools
  if (claudeTool.startsWith('mcp__')) {
    return claudeTool;
  }

  // Check mapping
  if (TOOL_MAPPINGS.hasOwnProperty(claudeTool)) {
    const cursorTool = TOOL_MAPPINGS[claudeTool];

    if (cursorTool === null) {
      console.warn(`Warning: Tool '${claudeTool}' may not be supported in Cursor`);
      // Return original name (fail-open approach)
      return claudeTool;
    }

    return cursorTool;
  }

  // Unknown tool: warn but keep original
  console.warn(`Warning: Unknown tool '${claudeTool}' - passing through unchanged`);
  return claudeTool;
}
```

### Example 4: MCP Server Auto-Configuration

```javascript
// Source: Based on Cursor mcp.json structure and ddg-search integration examples
function ensureMCPServers(hasWebSearch) {
  const mcpConfigPath = path.join(targetDir, 'mcp.json');
  let mcpConfig = { mcpServers: {} };

  // Read existing config if present
  if (fs.existsSync(mcpConfigPath)) {
    mcpConfig = JSON.parse(fs.readFileSync(mcpConfigPath, 'utf8'));
  }

  // Add ddg-search if WebSearch detected
  if (hasWebSearch && !mcpConfig.mcpServers['ddg-search']) {
    mcpConfig.mcpServers['ddg-search'] = {
      command: 'npx',
      args: ['-y', '@oevortex/ddg_search@latest']
    };

    console.log('✓ Configured ddg-search MCP server (replaces WebSearch)');
  }

  // Write updated config
  fs.writeFileSync(mcpConfigPath, JSON.stringify(mcpConfig, null, 2));
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| .cursorrules file | .cursor/rules/*.mdc folders | Cursor 2.2 (Jan 2026) | Better organization, frontmatter support |
| PascalCase hook events | camelCase hook events | Cursor 1.7 (Oct 2025) | Breaking change for hook configs |
| Manual MCP config | Auto-discovery from mcp.json | Cursor 2.0 (Nov 2025) | Simpler MCP integration |
| Inline command definitions | Separate .cursor/commands/ | Cursor 1.6 (Sep 2025) | Reusable, shareable commands |

**Deprecated/outdated:**
- `.cursorrules` flat file: Still works but deprecated in favor of `.cursor/rules/` directory structure (as of Cursor 2.2)
- Hook events with PascalCase: Replaced with camelCase in Cursor hooks.json schema

**Sources:**
- [Cursor Changelog](https://cursor.com/changelog)
- [Cursor Rules Guide](https://theodoroskokosioulis.com/blog/cursor-rules-commands-skills-hooks-guide/)

## Open Questions

1. **Attribution Format in Cursor**
   - What we know: Cursor adds "Co-authored-by: Cursor cursoragent@cursor.com" by default
   - What's unclear: Can this be customized via settings.json? Is there a disable flag?
   - Recommendation: Check for existing git config, preserve user's choice, don't add if already present

2. **Glob Tool Alternative**
   - What we know: Cursor CLI has LS tool for directory listing
   - What's unclear: Does LS support glob patterns like Claude Code's Glob tool?
   - Recommendation: Map Glob → LS in tool mapper, warn user about potential differences

3. **Hook Timeout Defaults**
   - What we know: Cursor hooks support timeout configuration
   - What's unclear: What's the default timeout if not specified? Does it vary by hook type?
   - Recommendation: Preserve existing timeouts from Claude Code hooks, don't add if not present

## Validation Strategy

Based on user constraint "Structure validation only":

**DO validate:**
- JSON schema conformance (hooks.json has version, hooks object)
- Event names are in allowed list (sessionStart, stop, etc.)
- Hook objects have required fields (command, type)
- Frontmatter has required fields (description for .mdc)
- Path syntax is valid (no syntax errors)

**DO NOT validate:**
- Whether hook commands are executable
- Whether paths point to existing files
- Whether tool names are actually supported
- Whether hooks will succeed at runtime

**Rationale:** Trust Cursor's runtime validation. Fast conversion without execution overhead.

## Sources

### Primary (HIGH confidence)

- [Cursor Hooks Documentation](https://cursor.com/docs/agent/hooks) - Official schema and event reference
- [Cursor Rules Documentation](https://cursor.com/docs/context/rules) - .mdc format specification
- [Cursor MCP Documentation](https://cursor.com/docs/cli/mcp) - MCP integration details
- Direct WebFetch of Cursor docs (2026-02-09) - Verified current schema

### Secondary (MEDIUM confidence)

- [Deep Dive into Cursor Hooks](https://blog.gitbutler.com/cursor-hooks-deep-dive) - Detailed explanation and examples
- [Hooks in Cursor and Claude Code](https://mlearning.substack.com/p/hooks-in-cursor-and-claude-code-a-step-by-step-guide) - Comparison guide
- [Cursor MCP Setup Guide](https://claudefa.st/blog/tools/mcp-extensions/cursor-mcp-setup) - MCP configuration patterns
- [DuckDuckGo MCP Server](https://mcpcursor.com/server/duckduckgo-search-1-mcp) - WebSearch replacement example
- [Cursor Tools List](https://forum.cursor.com/t/agent-tools-list/31197) - Tool names reference

### Tertiary (LOW confidence)

- [Cursor CLI Blog](https://cursor.com/blog/cli) - General CLI overview
- Community forum discussions on hooks and configuration

## Metadata

**Confidence breakdown:**
- Hooks format transformation: HIGH - Official documentation and schema available
- Tool name mappings: HIGH - Documented in Cursor CLI docs and community resources
- Path resolution: HIGH - Clear patterns from existing GSD installer code
- MCP integration: HIGH - Official documentation with examples
- Attribution handling: MEDIUM - Documentation exists but customization unclear
- Interactive questioning: MEDIUM - Feature exists but exact API/workflow unclear
- Hook execution context: HIGH - Official documentation specifies environment

**Research date:** 2026-02-09
**Valid until:** 60 days (stable Cursor CLI APIs, slower change rate than typical npm packages)

**Phase 1 readiness:** ✓ Ready for planning
- All conversion patterns documented
- User constraints clearly captured
- Critical questions resolved with actionable recommendations
- Code examples provide implementation templates
