# Technology Stack: Cursor CLI Integration

**Project:** GSD Cursor CLI Support
**Researched:** 2026-02-09
**Confidence:** HIGH

## Executive Summary

Adding Cursor CLI as a 4th runtime requires extending the existing multi-runtime install.js architecture to support Cursor's native `.cursor/` directory structure. Cursor CLI uses hooks.json (not settings.json), .mdc rules files instead of .md commands, and has native Claude Code compatibility mode that simplifies integration.

**Key Decision:** Use native `.cursor/hooks.json` format, NOT Claude Code compatibility mode, to provide full Cursor CLI feature support and future-proof the integration.

## Recommended Stack Changes

### Core Installation Architecture (install.js)

| Component | Current State | Required Changes | Why |
|-----------|--------------|------------------|-----|
| **Runtime Detection** | 3 runtimes (claude, opencode, gemini) | Add 'cursor' as 4th option | Cursor has distinct directory structure and formats |
| **Directory Mapping** | `.claude`, `.opencode`, `.gemini` | Add `.cursor` via getDirName() | Cursor uses `.cursor/` for project-level config |
| **Global Config Path** | Runtime-specific logic | Add getCursorGlobalDir() | Cursor: `~/.cursor/` (macOS/Linux) or `%USERPROFILE%\.cursor\` (Windows) |
| **Hook Registration** | settings.json (Claude/Gemini), none (OpenCode) | hooks.json for Cursor | Cursor uses separate hooks.json, not settings.json |
| **Command Structure** | Nested (Claude/Gemini), flat (OpenCode) | Native Cursor format (.mdc rules) | Cursor commands are rules files, not slash commands |

### Cursor-Specific File Formats

| File Type | Claude Code Format | Cursor CLI Format | Conversion Needed |
|-----------|-------------------|-------------------|-------------------|
| **Hooks Config** | settings.json with hooks object | hooks.json with version field | YES - Extract hooks to separate file |
| **Commands** | .md in commands/gsd/ | .mdc in .cursor/rules/ | YES - Convert to rules with frontmatter |
| **Agents** | .md with tools: field | .md with tools: field (compatible) | MAYBE - Verify tool name compatibility |
| **Status Line** | settings.json statusLine | Not supported in CLI | NO - Skip statusline for Cursor |

### Tool Name Mappings

Cursor CLI uses different tool names than Claude Code. Create `claudeToCursorTools` mapping:

| Claude Code | Cursor CLI | Notes |
|-------------|-----------|-------|
| `Bash` | `Shell` | Core runtime difference |
| `Read` | `Read` | Compatible |
| `Write` | `Write` | Compatible |
| `Edit` | `Write` | Cursor merges Edit into Write |
| `Grep` | `Grep` | Compatible |
| `Glob` | Not available | Cursor doesn't expose Glob tool |
| `Task` | `Task` | Compatible (subagents) |
| `WebFetch` | Not available | Not exposed in Cursor CLI |
| `WebSearch` | Not available | Not exposed in Cursor CLI |
| `AskUserQuestion` | `question` | OpenCode mapping may apply |
| `TodoWrite` | `todowrite` | OpenCode mapping may apply |

**Critical:** Cursor CLI has Claude Code compatibility mode that auto-maps tool names, but using native Cursor format is recommended for full feature support.

## Required Conversion Functions

### 1. convertClaudeToC ursorHooks()

**Purpose:** Extract hooks from Claude Code settings.json format to Cursor hooks.json format

**Input:** Claude Code settings.json content with hooks object

**Output:** Cursor hooks.json with version: 1 and native hook names

**Mapping:**
- `PreToolUse` → `preToolUse`
- `PostToolUse` → `postToolUse`
- `Stop` → `stop`
- `SessionStart` → `sessionStart`
- `SessionEnd` → `sessionEnd`
- `PreCompact` → `preCompact`
- `UserPromptSubmit` → `beforeSubmitPromit`
- `SubagentStop` → `subagentStop`

**Format Changes:**
```javascript
// Claude Code format (settings.json)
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

// Cursor CLI format (hooks.json)
{
  "version": 1,
  "hooks": {
    "sessionStart": [
      {
        "command": "node .cursor/hooks/gsd-check-update.js"
      }
    ]
  }
}
```

**Key Differences:**
- Cursor: Flatter structure (no nested "hooks" array wrapper)
- Cursor: Requires "version": 1 field
- Cursor: camelCase hook names (not PascalCase)
- Cursor: type field is optional (defaults to "command")

### 2. convertClaudeToC ursorRule()

**Purpose:** Convert Claude Code .md command files to Cursor .mdc rule files

**Input:** Markdown command file with YAML frontmatter
```markdown
---
name: gsd:help
description: Show available GSD commands
---
<objective>...</objective>
```

**Output:** .mdc rule file with Cursor-compatible frontmatter
```markdown
---
description: Show available GSD commands
alwaysApply: false
---
<objective>...</objective>
```

**Transformations:**
1. Remove `name:` field (Cursor uses filename)
2. Keep `description:` field (used for intelligent application)
3. Add `alwaysApply: false` for manual invocation
4. Rename file from `help.md` → `gsd-help.mdc`
5. Update tool names (Bash → Shell)
6. Update path references (`~/.claude/` → `~/.cursor/`)

**File Location Mapping:**
- Source: `commands/gsd/help.md`
- Destination: `.cursor/rules/gsd-help.mdc`

### 3. convertClaudeToC ursorAgent()

**Purpose:** Convert Claude Code agent files for Cursor CLI compatibility

**Input:** Agent .md with tools field
```markdown
---
name: gsd-executor
tools: Read, Write, Edit, Bash, Grep, Glob
color: yellow
---
```

**Output:** Cursor-compatible agent .md
```markdown
---
name: gsd-executor
tools: Read, Write, Shell, Grep
color: yellow
---
```

**Transformations:**
1. Tool name mapping (Bash → Shell, Edit → Write)
2. Remove unavailable tools (Glob, WebFetch, WebSearch)
3. Keep color field (Cursor supports it)
4. Update path references in body content
5. Keep frontmatter structure (Cursor agents use same format as Claude Code)

**Note:** Cursor CLI has experimental agent support - verify this is stable before shipping.

### 4. getCursorGlobalDir()

**Purpose:** Resolve global config directory for Cursor CLI

**Logic:**
```javascript
function getCursorGlobalDir(explicitDir = null) {
  // 1. Explicit --config-dir flag
  if (explicitDir) {
    return expandTilde(explicitDir);
  }

  // 2. CURSOR_CONFIG_DIR environment variable
  if (process.env.CURSOR_CONFIG_DIR) {
    return expandTilde(process.env.CURSOR_CONFIG_DIR);
  }

  // 3. XDG_CONFIG_HOME/cursor (Linux/BSD)
  if (process.env.XDG_CONFIG_HOME && process.platform !== 'win32') {
    return path.join(expandTilde(process.env.XDG_CONFIG_HOME), 'cursor');
  }

  // 4. Platform defaults
  if (process.platform === 'win32') {
    return path.join(process.env.USERPROFILE, '.cursor');
  }

  // macOS/Linux default
  return path.join(os.homedir(), '.cursor');
}
```

**Priority Order:**
1. --config-dir flag (highest)
2. CURSOR_CONFIG_DIR env var
3. XDG_CONFIG_HOME/cursor (Linux only)
4. ~/.cursor (macOS/Linux) or %USERPROFILE%\.cursor (Windows)

## Installation Flow Changes

### Modified install() Function

```javascript
function install(isGlobal, runtime = 'claude') {
  const isCursor = runtime === 'cursor';

  // 1. Get target directory
  const targetDir = isGlobal
    ? getGlobalDir(runtime, explicitConfigDir)
    : path.join(process.cwd(), getDirName(runtime));

  // 2. Copy commands
  if (isCursor) {
    // Convert commands to rules format
    const rulesDir = path.join(targetDir, 'rules');
    fs.mkdirSync(rulesDir, { recursive: true });
    convertCommandsToRules(commandsSrc, rulesDir, pathPrefix);
  } else {
    // Existing command installation logic
  }

  // 3. Copy agents
  if (isCursor) {
    // Convert tool names for Cursor compatibility
    convertAgentsForCursor(agentsSrc, agentsDest, pathPrefix);
  }

  // 4. Configure hooks
  if (isCursor) {
    configureC ursorHooks(targetDir, isGlobal);
  } else {
    // Existing settings.json configuration
  }

  // 5. Skip statusline for Cursor (not supported in CLI)
  if (!isCursor && !isOpencode) {
    handleStatusline(settings, isInteractive, callback);
  }
}
```

### New Functions Required

1. **convertCommandsToRules()**
   - Reads commands/gsd/*.md files
   - Converts to .cursor/rules/*.mdc format
   - Applies rule frontmatter (description, alwaysApply)
   - Handles nested command structure (commands/gsd/debug/start.md → rules/gsd-debug-start.mdc)

2. **configureCursorHooks()**
   - Creates hooks.json (not settings.json)
   - Registers SessionStart hook for update checker
   - Uses native Cursor hook names (sessionStart not SessionStart)
   - Skips statusline (not supported in Cursor CLI)

3. **convertAgentsForCursor()**
   - Maps tool names (Bash → Shell)
   - Removes unavailable tools (Glob, WebFetch, WebSearch)
   - Preserves color and description fields
   - Updates path references

## What NOT to Use

### 1. Claude Code Compatibility Mode

| Approach | Why NOT to Use |
|----------|----------------|
| **Use .claude/ directory** | Requires "Third-party skills" setting + loses native Cursor features |
| **Keep settings.json format** | Cursor uses hooks.json - settings.json is for IDE config only |
| **Rely on auto-mapping** | Tool name auto-mapping is for compatibility, not first-class support |

**Instead:** Use native `.cursor/` structure with hooks.json and .mdc rules for full feature support.

### 2. Statusline Configuration

**Why:** Cursor CLI doesn't support statusLine in hooks.json or settings.json. The CLI has its own built-in status display.

**Action:** Skip statusline installation for Cursor runtime (similar to OpenCode).

### 3. OpenCode Conversion Functions

**Why:** Cursor is closer to Claude Code than OpenCode. Don't reuse OpenCode conversion logic.

**Differences:**
- OpenCode: Flat command structure, tools: { tool: true } object format
- Cursor: Rules with globs, tools: [tool1, tool2] array format
- OpenCode: No hooks support
- Cursor: Full hooks.json with version field

### 4. Gemini TOML Conversion

**Why:** Cursor uses Markdown (.md/.mdc), not TOML.

**Action:** Create separate Cursor conversion path, don't extend Gemini logic.

## File Structure Mapping

### Source (Repository)
```
get-shit-done/
├── commands/gsd/
│   ├── help.md
│   ├── new-project.md
│   └── debug/
│       └── start.md
├── agents/
│   ├── gsd-executor.md
│   └── gsd-planner.md
└── hooks/dist/
    ├── gsd-statusline.js
    └── gsd-check-update.js
```

### Destination (Cursor CLI)
```
~/.cursor/                          # Global install
├── rules/                          # Commands → Rules
│   ├── gsd-help.mdc
│   ├── gsd-new-project.mdc
│   └── gsd-debug-start.mdc        # Flattened nested commands
├── agents/
│   ├── gsd-executor.md            # Tool names converted
│   └── gsd-planner.md
├── hooks/
│   └── gsd-check-update.js        # No statusline for CLI
├── hooks.json                      # NOT settings.json
└── get-shit-done/                  # Reference docs
    ├── workflows/
    └── references/
```

### Project Install
```
.cursor/                            # Local install
├── rules/
├── agents/
├── hooks/
├── hooks.json
└── get-shit-done/
```

## Configuration Examples

### hooks.json (Cursor CLI Format)

```json
{
  "version": 1,
  "hooks": {
    "sessionStart": [
      {
        "command": "node .cursor/hooks/gsd-check-update.js"
      }
    ]
  }
}
```

**Key Points:**
- Flat structure (no nested "hooks" array)
- camelCase event names
- version field required
- Minimal - no statusLine property

### GSD Command → Cursor Rule Conversion

**Before (Claude Code):**
```markdown
---
name: gsd:help
description: Show available GSD commands
---
Execute workflow from @~/.claude/get-shit-done/workflows/help.md
```

**After (Cursor CLI):**
```markdown
---
description: Show available GSD commands
alwaysApply: false
---
Execute workflow from @~/.cursor/get-shit-done/workflows/help.md
```

**Invocation:**
- Claude Code: `/gsd:help`
- Cursor CLI: `@gsd-help` (manual rule) or detected automatically if `alwaysApply: true`

## Verification Checklist

After implementing Cursor support, verify:

- [ ] `npx get-shit-done-cc --cursor --global` installs to `~/.cursor/`
- [ ] `npx get-shit-done-cc --cursor --local` installs to `.cursor/`
- [ ] Commands converted to `.mdc` rules in `.cursor/rules/`
- [ ] Agents have tool names mapped (Bash → Shell)
- [ ] hooks.json created with sessionStart hook
- [ ] No statusline configuration attempted
- [ ] Update checker hook uses correct path (`.cursor/` not `.claude/`)
- [ ] Tool names in workflows converted (Bash → Shell)
- [ ] Glob/WebFetch/WebSearch tools removed from agent definitions
- [ ] `--all` flag installs to all 4 runtimes correctly

## Sources

**HIGH CONFIDENCE** (Official Documentation):
- [Cursor CLI Hooks Documentation](file:///Users/fikani/Workspace/gsd-cursor/cursor-cli-docs/hooks.md) - Hook format, event names, configuration structure
- [Cursor CLI Configuration](file:///Users/fikani/Workspace/gsd-cursor/cursor-cli-docs/reference/configuration.md) - Config file locations, global vs project paths
- [Cursor CLI Third-Party Hooks](file:///Users/fikani/Workspace/gsd-cursor/cursor-cli-docs/third-party-hooks.md) - Claude Code compatibility, tool name mapping
- [Cursor Rules Documentation](https://cursor.com/docs/context/rules) - .mdc format, frontmatter fields, rule types
- [Cursor CLI Slash Commands](file:///Users/fikani/Workspace/gsd-cursor/cursor-cli-docs/reference/slash-commands.md) - Available commands, `/rules` and `/commands` features

**MEDIUM CONFIDENCE** (Community/Announcements):
- [Cursor CLI Jan 2026 Release](https://forum.cursor.com/t/cursor-cli-jan-8-2026-new-commands-and-performance-improvement/148372) - Recent command features

**VERIFIED** (Existing Codebase):
- install.js (lines 286-351) - Tool name mapping patterns for OpenCode and Gemini
- install.js (lines 44-107) - Global directory resolution patterns
- install.js (lines 441-543) - Frontmatter conversion patterns

---
*Stack research for: Cursor CLI Integration*
*Researched: 2026-02-09*
