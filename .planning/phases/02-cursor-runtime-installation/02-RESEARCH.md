# Phase 2: Cursor Runtime Installation - Research

**Researched:** 2026-02-09
**Domain:** Multi-runtime installer extension, Cursor CLI directory structure, format conversion integration
**Confidence:** HIGH

## Summary

Phase 2 extends the existing GSD multi-runtime installer (currently supporting Claude, OpenCode, Gemini) to add Cursor CLI as the 4th target. The installer will integrate Phase 1's format converters to transform hooks and commands, organize files in Cursor's native `.cursor/` structure, and provide clean uninstall. The implementation follows established patterns from the existing install.js while adapting to Cursor-specific requirements like hooks.json placement and rules directory organization.

The research confirms that Cursor CLI uses `.cursor/` directory structure (both global and local), supports hooks.json configuration, reads rules from `.cursor/rules/` directory, and is compatible with third-party hooks from Claude Code. The primary challenges are directory structure decisions (where to place hooks.json, rules, and tools), multi-runtime orchestration (sequential vs parallel, failure handling), and maintaining consistency with existing Claude Code installer patterns.

**Primary recommendation:** Follow the existing install.js architecture pattern — add Cursor to getDirName/getGlobalDir functions, create cursor-specific installation branch in install() function, integrate Phase 1 converters for format transformation, and mirror Claude Code's merge/rollback/uninstall strategy for consistency.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Merge strategy:**
- Follow Claude Code implementation pattern — merge with existing .cursor/ content, GSD wins on collisions (override)

**Pre-flight checks:**
- Validate directory permissions only (no Cursor CLI presence check)

**Rollback on failure:**
- Use same strategy as Claude Code implementation for consistency

**Uninstall cleanup:**
- Use same strategy as Claude Code for removing GSD items

**Script location:**
- Use `.cursor/extensions/gsd/` for workflows, templates, and tools (Cursor-native pattern)

**Installation philosophy:**
- Follow Claude Code installer patterns where applicable
- Choose Cursor-native approaches where they provide better UX

**Consistency with existing installers:**
- "Follow same idea of claude impl" — User emphasized consistency with existing Claude Code installer behavior for merge strategy, rollback, and uninstall

### Claude's Discretion

- **Hooks config location:** Placement of hooks.json and path reference style (absolute vs relative)
- **Rules location:** Where to place .mdc rules directory (could be .cursor/rules/, extensions/gsd/rules/, or rules/gsd/)
- **Global vs local structure:** Whether ~/.cursor/ and .cursor/ share identical layout or differ
- **Execution model:** Sequential vs parallel runtime installation for --all flag
- **Partial failure handling:** Whether to stop immediately or continue with other runtimes on --all
- **Idempotency:** Whether --all skips or reinstalls existing runtimes
- **Runtime selection:** Supporting runtime combinations beyond individual + --all
- **Success output verbosity:** Minimal vs detailed success messages
- **Error reporting:** Error detail level and troubleshooting hints
- **Verbosity control:** --verbose/--quiet flag design
- **Progress indicators:** Spinner vs progress bar vs step counter

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope (installation mechanics only, not workflow execution or verification)

</user_constraints>

## Standard Stack

### Core Libraries

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Node.js | 18+ | Runtime for installer | Already used by GSD installer |
| fs/path | Node built-in | File operations and path resolution | Zero dependencies, cross-platform |
| Phase 1 converters | Local | Format transformation (hooks, commands) | Built in Phase 1 |

### Installation Tools

| Tool | Purpose | When to Use |
|------|---------|-------------|
| fs.mkdirSync | Create directories | All directory creation operations |
| fs.copyFileSync | Copy files | Hooks, agents, binary files |
| fs.writeFileSync | Write converted files | hooks.json, .mdc rules |
| fs.rmSync | Clean uninstall | Removing GSD directories on uninstall |

**Installation:**
No external dependencies needed. All tools are Node.js built-ins or existing GSD codebase components.

## Architecture Patterns

### Recommended Directory Structure

#### Global Installation (~/.cursor/)

```
~/.cursor/
├── cli-config.json           # Cursor CLI config (don't modify)
├── hooks.json                # GSD hooks (converted from settings.json)
├── mcp.json                  # MCP servers (merge with existing)
├── hooks/
│   ├── gsd-statusline.js     # Statusline hook (skip for Cursor - no statusline API)
│   └── gsd-check-update.js   # Update check hook
├── rules/
│   └── gsd/                  # GSD commands as .mdc rules
│       ├── help.mdc
│       ├── new-project.mdc
│       └── ...
├── agents/
│   └── gsd-*.md              # GSD agents (kept as .md)
└── extensions/
    └── gsd/                  # GSD core files (Cursor-native pattern)
        ├── bin/
        │   └── gsd-tools.js
        ├── workflows/
        ├── templates/
        └── VERSION
```

#### Local Installation (.cursor/)

```
.cursor/
├── cli.json                  # Project-level config (permissions only)
├── hooks.json                # Project hooks
├── mcp.json                  # Project MCP servers
├── hooks/
│   ├── gsd-statusline.js     # Skip for Cursor
│   └── gsd-check-update.js
├── rules/
│   └── gsd/
│       └── *.mdc
├── agents/
│   └── gsd-*.md
└── extensions/
    └── gsd/
        └── ...
```

**Key differences from Claude Code:**
- `extensions/gsd/` instead of `get-shit-done/` (Cursor-native pattern)
- `rules/gsd/` for commands instead of `commands/gsd/` (Cursor uses rules)
- `hooks.json` instead of `settings.json` with hooks array
- No `statusLine` config (Cursor CLI doesn't support statusline API)
- `cli-config.json` / `cli.json` instead of `settings.json`

Source: [Cursor Configuration Docs](https://cursor.com/docs/cli/reference/configuration), [Cursor Hooks Documentation](https://cursor.com/docs/agent/hooks), User CONTEXT.md decision "Use `.cursor/extensions/gsd/`"

### Pattern 1: Runtime Addition to Multi-Runtime Installer

**What:** Add Cursor to existing getDirName/getGlobalDir mapping functions

**When to use:** When adding a new runtime target to install.js

**Implementation:**

```javascript
// Helper to get directory name for a runtime (used for local/project installs)
function getDirName(runtime) {
  if (runtime === 'opencode') return '.opencode';
  if (runtime === 'gemini') return '.gemini';
  if (runtime === 'cursor') return '.cursor';  // NEW
  return '.claude';
}

/**
 * Get the global config directory for a runtime
 * @param {string} runtime - 'claude', 'opencode', 'gemini', or 'cursor'
 * @param {string|null} explicitDir - Explicit directory from --config-dir flag
 */
function getGlobalDir(runtime, explicitDir = null) {
  if (runtime === 'cursor') {
    // Cursor: --config-dir > CURSOR_CONFIG_DIR > XDG_CONFIG_HOME/cursor > ~/.cursor
    if (explicitDir) {
      return expandTilde(explicitDir);
    }
    if (process.env.CURSOR_CONFIG_DIR) {
      return expandTilde(process.env.CURSOR_CONFIG_DIR);
    }
    // XDG support for Linux/BSD
    if (process.env.XDG_CONFIG_HOME && os.platform() !== 'win32') {
      return path.join(expandTilde(process.env.XDG_CONFIG_HOME), 'cursor');
    }
    return path.join(os.homedir(), '.cursor');
  }

  // ... existing runtime logic
}
```

**Key transformation rules:**
1. Add cursor to getDirName mapping → '.cursor'
2. Add cursor to getGlobalDir with environment variable priority
3. Support XDG_CONFIG_HOME on Linux (Cursor follows XDG spec)
4. Add --cursor flag to argument parsing (hasCursor)
5. Update --all flag to include cursor: `selectedRuntimes = ['claude', 'opencode', 'gemini', 'cursor']`

Source: [Cursor Configuration Docs](https://cursor.com/docs/cli/reference/configuration), existing install.js patterns

### Pattern 2: Directory-Specific Installation Logic

**What:** Create Cursor-specific installation branch that uses Phase 1 converters and Cursor directory structure

**When to use:** Installing files to .cursor/ directory

**Implementation structure:**

```javascript
function install(isGlobal, runtime = 'claude') {
  const isCursor = runtime === 'cursor';
  const dirName = getDirName(runtime);
  const src = path.join(__dirname, '..');
  const targetDir = isGlobal
    ? getGlobalDir(runtime, explicitConfigDir)
    : path.join(process.cwd(), dirName);

  // ... common setup

  if (isCursor) {
    // 1. Convert and install hooks
    installCursorHooks(targetDir, src);

    // 2. Convert and install commands as rules
    installCursorRules(targetDir, src, pathPrefix);

    // 3. Install agents (convert to .mdc if needed)
    installCursorAgents(targetDir, src, pathPrefix);

    // 4. Install core files to extensions/gsd/
    installCursorExtensions(targetDir, src);

    // 5. Skip statusline (Cursor CLI doesn't support statusline API)
    // 6. Configure MCP servers if needed
    ensureMCPServers(targetDir, hasWebSearch);
  } else {
    // ... existing runtime logic
  }

  return { settingsPath: null, settings: {}, statuslineCommand: null, runtime };
}
```

**Key decisions:**
- Use `extensions/gsd/` for core files (user-specified pattern)
- Use `rules/gsd/` for converted commands
- Keep `agents/` at same level (standard across runtimes)
- Keep `hooks/` at same level (standard across runtimes)
- Skip statusline (Cursor CLI has no statusline API)

Source: User CONTEXT.md ("Use `.cursor/extensions/gsd/`"), Cursor CLI documentation

### Pattern 3: Hooks Conversion and Installation

**What:** Convert Claude Code hooks to Cursor hooks.json format using Phase 1 converters

**When to use:** Installing hooks to .cursor/hooks.json

**Implementation:**

```javascript
function installCursorHooks(targetDir, src) {
  const hooksJsonPath = path.join(targetDir, 'hooks.json');

  // Read existing hooks.json if present (merge strategy)
  let existingHooks = { version: 1, hooks: {} };
  if (fs.existsSync(hooksJsonPath)) {
    try {
      existingHooks = JSON.parse(fs.readFileSync(hooksJsonPath, 'utf8'));
    } catch (e) {
      console.warn(`  ${yellow}⚠${reset} Could not parse existing hooks.json, will overwrite`);
    }
  }

  // Build Claude Code-style settings for conversion
  const claudeHooks = {
    hooks: {
      SessionStart: [{
        hooks: [{
          type: 'command',
          command: 'node .cursor/hooks/gsd-check-update.js'
        }]
      }]
      // ... other hooks
    }
  };

  // Convert using Phase 1 converter
  const { result: convertedHooks, warnings } = convertHooksForCursor(claudeHooks);

  // Merge: GSD hooks take priority
  const mergedHooks = {
    version: 1,
    hooks: {
      ...existingHooks.hooks,
      ...convertedHooks.hooks  // GSD wins on collision
    }
  };

  // Write hooks.json
  fs.writeFileSync(hooksJsonPath, JSON.stringify(mergedHooks, null, 2) + '\n');

  // Copy hook scripts to hooks/ directory
  const hooksSrc = path.join(src, 'hooks', 'dist');
  const hooksDest = path.join(targetDir, 'hooks');
  fs.mkdirSync(hooksDest, { recursive: true });

  // Copy gsd-check-update.js (skip gsd-statusline.js for Cursor)
  const hookFiles = ['gsd-check-update.js'];
  for (const file of hookFiles) {
    fs.copyFileSync(path.join(hooksSrc, file), path.join(hooksDest, file));
  }

  console.log(`  ${green}✓${reset} Installed hooks.json with ${Object.keys(convertedHooks.hooks).length} hook events`);

  // Show warnings if any
  warnings.forEach(w => console.warn(`  ${yellow}⚠${reset} ${w}`));
}
```

**Key transformation rules:**
1. Merge with existing hooks.json (don't overwrite)
2. GSD hooks take priority on collision
3. Use Phase 1 convertHooksForCursor() for format conversion
4. Skip gsd-statusline.js (Cursor CLI has no statusline API)
5. Use relative paths for project hooks, absolute for global
6. Show warnings for unsupported tools

Source: Phase 1 converters API, Cursor hooks.json schema

### Pattern 4: Commands to Rules Conversion

**What:** Convert .md commands to .mdc rules and place in .cursor/rules/gsd/

**When to use:** Installing GSD commands to Cursor

**Implementation:**

```javascript
function installCursorRules(targetDir, src, pathPrefix) {
  const rulesSrc = path.join(src, 'commands', 'gsd');
  const rulesDest = path.join(targetDir, 'rules', 'gsd');

  // Clean install: remove existing rules to prevent orphaned files
  if (fs.existsSync(rulesDest)) {
    fs.rmSync(rulesDest, { recursive: true });
  }
  fs.mkdirSync(rulesDest, { recursive: true });

  // Recursively convert and copy .md files
  convertCommandDirectory(rulesSrc, rulesDest, pathPrefix);

  console.log(`  ${green}✓${reset} Installed commands as rules in rules/gsd/`);
}

function convertCommandDirectory(srcDir, destDir, pathPrefix) {
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);

    if (entry.isDirectory()) {
      fs.mkdirSync(destPath, { recursive: true });
      convertCommandDirectory(srcPath, destPath, pathPrefix);
    } else if (entry.name.endsWith('.md')) {
      // Convert .md command to .mdc rule
      let content = fs.readFileSync(srcPath, 'utf8');
      content = convertCommandForCursor(content);  // Phase 1 converter
      content = processAttributionForCursor(content);  // Remove Co-Authored-By

      // Change extension to .mdc
      const mdcName = entry.name.replace('.md', '.mdc');
      const mdcPath = path.join(destDir, mdcName);
      fs.writeFileSync(mdcPath, content);
    } else {
      // Copy non-.md files as-is
      fs.copyFileSync(srcPath, destPath);
    }
  }
}
```

**Key transformation rules:**
1. Recursively process commands/gsd/ directory
2. Convert each .md file using Phase 1 convertCommandForCursor()
3. Change extension from .md to .mdc
4. Update path references to .cursor/
5. Remove Co-Authored-By (Cursor has native attribution)
6. Maintain directory structure under rules/gsd/

Source: Phase 1 converters API, Cursor rules documentation

### Pattern 5: Extensions Directory Installation

**What:** Install core GSD files to .cursor/extensions/gsd/ (Cursor-native pattern)

**When to use:** Installing workflow tools, templates, and scripts

**Implementation:**

```javascript
function installCursorExtensions(targetDir, src) {
  const extensionsSrc = path.join(src, 'get-shit-done');
  const extensionsDest = path.join(targetDir, 'extensions', 'gsd');

  // Clean install: remove existing to prevent orphaned files
  if (fs.existsSync(extensionsDest)) {
    fs.rmSync(extensionsDest, { recursive: true });
  }

  // Copy entire get-shit-done/ directory to extensions/gsd/
  copyRecursive(extensionsSrc, extensionsDest);

  // Update internal path references if needed
  updateExtensionPaths(extensionsDest, '.claude', '.cursor');

  // Write VERSION file
  const versionPath = path.join(extensionsDest, 'VERSION');
  fs.writeFileSync(versionPath, pkg.version);

  console.log(`  ${green}✓${reset} Installed GSD core to extensions/gsd/`);
}

function copyRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}
```

**Key decisions:**
- Use `extensions/gsd/` as base directory (user-specified pattern)
- Map source `get-shit-done/` → destination `extensions/gsd/`
- Maintain internal directory structure (bin/, workflows/, templates/)
- Update path references from .claude/ to .cursor/
- Write VERSION file for version tracking

Source: User CONTEXT.md decision "Use `.cursor/extensions/gsd/`"

### Anti-Patterns to Avoid

- **Don't hardcode Cursor paths:** Use getGlobalDir('cursor') and getDirName('cursor') consistently
- **Don't skip merge strategy:** Always read existing hooks.json/mcp.json and merge (don't overwrite)
- **Don't install statusline for Cursor:** Cursor CLI has no statusline API — skip gsd-statusline.js completely
- **Don't assume directory structure:** Verify with fs.existsSync before operations
- **Don't fail silently on conversion warnings:** Show tool mapping warnings to user

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Hook format conversion | Custom converter | Phase 1 convertHooksForCursor() | Already built, tested, validated |
| Command conversion | Manual transformation | Phase 1 convertCommandForCursor() | Handles frontmatter, paths, attribution |
| Tool name mapping | String replacement | Phase 1 mapToolName() | Centralized mapping, consistent warnings |
| Path resolution | Manual regex | Phase 1 updatePathsForCursor() | Cross-platform, tested edge cases |
| Runtime selection logic | New argument parser | Extend existing install.js patterns | Consistency with Claude/OpenCode/Gemini |

**Key insight:** Phase 1 built all conversion logic. Phase 2 is integration and orchestration, not rebuilding converters.

## Common Pitfalls

### Pitfall 1: Statusline API Assumption

**What goes wrong:** Installing gsd-statusline.js and configuring statusLine in Cursor config, expecting it to work

**Why it happens:** Claude Code, OpenCode, and Gemini all support statusline API — easy to assume Cursor does too

**How to avoid:**
- Explicitly skip statusline for Cursor runtime
- Don't copy gsd-statusline.js to .cursor/hooks/
- Don't configure statusLine in any Cursor config files
- Document in completion message that statusline isn't available in Cursor

**Warning signs:** Installation completes but no statusline appears in Cursor CLI

Source: [Cursor CLI Documentation](https://cursor.com/docs/cli/reference/configuration) (no statusline field in cli-config.json schema)

### Pitfall 2: Hooks.json Merge Strategy Inconsistency

**What goes wrong:** Overwriting existing hooks.json instead of merging, breaking user's custom hooks

**Why it happens:** Claude Code uses settings.json (single file merge), easy to forget hooks.json might exist

**How to avoid:**
1. Always read existing hooks.json before writing
2. Merge hooks arrays for each event type
3. GSD hooks take priority (user decision: "GSD wins on collisions")
4. Preserve hooks.json structure (version: 1, hooks: {})
5. Warn if parse fails, offer to backup

**Warning signs:** User reports losing custom hooks after GSD installation

Source: User CONTEXT.md ("merge with existing .cursor/ content, GSD wins on collisions")

### Pitfall 3: Directory Structure Confusion

**What goes wrong:** Mixing up where to place files — rules/ vs extensions/ vs commands/

**Why it happens:** Different runtimes use different conventions (Claude: commands/, OpenCode: command/, Cursor: rules/)

**How to avoid:**
- **Commands** → `.cursor/rules/gsd/` (Cursor uses rules, not commands)
- **Agents** → `.cursor/agents/` (standard across runtimes)
- **Hooks scripts** → `.cursor/hooks/` (standard across runtimes)
- **Core files** → `.cursor/extensions/gsd/` (Cursor-native pattern, user-specified)
- **Config** → `.cursor/hooks.json`, `.cursor/mcp.json`, `.cursor/cli-config.json`

**Warning signs:** Commands don't appear in autocomplete, workflows fail to load

Source: User CONTEXT.md ("Use `.cursor/extensions/gsd/`"), Cursor docs

### Pitfall 4: Path Reference Style Inconsistency

**What goes wrong:** Mixing absolute and relative paths in hooks, breaking project vs global installations

**Why it happens:** Claude Code uses different path styles for global vs local installations

**How to avoid:**
1. **Global hooks (~/.cursor/)**: Use absolute paths: `node ~/.cursor/hooks/gsd-check-update.js`
2. **Project hooks (.cursor/)**: Use relative paths from project root: `node .cursor/hooks/gsd-check-update.js`
3. Don't use `./hooks/` for project hooks (runs from project root, not .cursor/)
4. Test both global and local installations

**Warning signs:** Hooks work in global but fail in local (or vice versa)

Source: [Cursor Hooks Documentation](https://cursor.com/docs/agent/hooks) (working directory section)

### Pitfall 5: --all Flag Partial Failure Handling

**What goes wrong:** Installing to Claude, OpenCode, Gemini succeeds, but Cursor fails — user left with incomplete installation state

**Why it happens:** No clear policy on whether --all should be atomic or continue-on-failure

**How to avoid (Claude's discretion area):**

**Option A: Continue on failure (recommended):**
- Install to each runtime independently
- Track successes and failures
- Report summary at end: "✓ Claude, ✓ OpenCode, ✗ Cursor (permission denied), ✓ Gemini"
- User can retry failed runtimes individually

**Option B: Atomic --all (rollback on any failure):**
- Install all runtimes
- If any fails, rollback all installations
- Guarantees consistent state
- More complex, might surprise users

**Recommendation:** Continue on failure (matches Claude Code installer behavior for multi-runtime)

**Warning signs:** User reports partial installation with no clear error message

Source: Existing install.js behavior observation

### Pitfall 6: MCP Server Configuration Overwrite

**What goes wrong:** Overwriting existing .cursor/mcp.json with GSD-only config, losing user's MCP servers

**Why it happens:** Easy to write fresh mcp.json without checking for existing config

**How to avoid:**
1. Read existing mcp.json if present
2. Merge mcpServers objects (preserve user's servers)
3. Only add GSD-required servers (e.g., ddg-search if WebSearch detected)
4. Use same merge priority: GSD wins on name collision
5. Validate JSON structure before writing

**Warning signs:** User reports MCP servers stopped working after GSD installation

Source: [Cursor MCP Documentation](https://cursor.com/docs/cli/mcp), Claude Code installer merge pattern

## Code Examples

### Example 1: Runtime Selection Addition

```javascript
// Source: Existing install.js pattern, extended for Cursor
const args = process.argv.slice(2);
const hasGlobal = args.includes('--global') || args.includes('-g');
const hasLocal = args.includes('--local') || args.includes('-l');
const hasOpencode = args.includes('--opencode');
const hasClaude = args.includes('--claude');
const hasGemini = args.includes('--gemini');
const hasCursor = args.includes('--cursor');  // NEW
const hasBoth = args.includes('--both'); // Legacy flag
const hasAll = args.includes('--all');
const hasUninstall = args.includes('--uninstall') || args.includes('-u');

// Runtime selection
let selectedRuntimes = [];
if (hasAll) {
  selectedRuntimes = ['claude', 'opencode', 'gemini', 'cursor'];  // NEW: added cursor
} else if (hasBoth) {
  selectedRuntimes = ['claude', 'opencode'];
} else {
  if (hasOpencode) selectedRuntimes.push('opencode');
  if (hasClaude) selectedRuntimes.push('claude');
  if (hasGemini) selectedRuntimes.push('gemini');
  if (hasCursor) selectedRuntimes.push('cursor');  // NEW
}
```

### Example 2: Cursor-Specific Installation Branch

```javascript
// Source: Adapted from existing install.js pattern
function install(isGlobal, runtime = 'claude') {
  const isCursor = runtime === 'cursor';
  const dirName = getDirName(runtime);
  const src = path.join(__dirname, '..');
  const targetDir = isGlobal
    ? getGlobalDir(runtime, explicitConfigDir)
    : path.join(process.cwd(), dirName);

  const pathPrefix = isGlobal
    ? `${targetDir.replace(/\\/g, '/')}/`
    : `./${dirName}/`;

  let runtimeLabel = 'Cursor CLI';
  console.log(`  Installing for ${cyan}${runtimeLabel}${reset} to ${cyan}${locationLabel}${reset}\n`);

  const failures = [];
  saveLocalPatches(targetDir);  // Backup modified files
  cleanupOrphanedFiles(targetDir);

  if (isCursor) {
    // 1. Convert and install hooks
    const hooksJsonPath = path.join(targetDir, 'hooks.json');
    installCursorHooks(targetDir, src, pathPrefix);
    if (verifyFileInstalled(hooksJsonPath, 'hooks.json')) {
      console.log(`  ${green}✓${reset} Installed hooks.json`);
    } else {
      failures.push('hooks.json');
    }

    // 2. Convert and install commands as rules
    const rulesDest = path.join(targetDir, 'rules', 'gsd');
    installCursorRules(targetDir, src, pathPrefix);
    if (verifyInstalled(rulesDest, 'rules/gsd')) {
      console.log(`  ${green}✓${reset} Installed commands as rules`);
    } else {
      failures.push('rules/gsd');
    }

    // 3. Install agents (kept as .md, not converted)
    const agentsDest = path.join(targetDir, 'agents');
    installAgents(targetDir, src, pathPrefix, runtime);
    if (verifyInstalled(agentsDest, 'agents')) {
      console.log(`  ${green}✓${reset} Installed agents`);
    } else {
      failures.push('agents');
    }

    // 4. Install core files to extensions/gsd/
    const extensionsDest = path.join(targetDir, 'extensions', 'gsd');
    installCursorExtensions(targetDir, src);
    if (verifyInstalled(extensionsDest, 'extensions/gsd')) {
      console.log(`  ${green}✓${reset} Installed core to extensions/gsd/`);
    } else {
      failures.push('extensions/gsd');
    }

    // 5. Copy CHANGELOG
    const changelogSrc = path.join(src, 'CHANGELOG.md');
    const changelogDest = path.join(extensionsDest, 'CHANGELOG.md');
    if (fs.existsSync(changelogSrc)) {
      fs.copyFileSync(changelogSrc, changelogDest);
      console.log(`  ${green}✓${reset} Installed CHANGELOG.md`);
    }

    // 6. MCP configuration (if needed)
    const hasWebSearch = detectWebSearchUsage(src);
    if (hasWebSearch) {
      ensureMCPServers(targetDir, hasWebSearch);
      console.log(`  ${green}✓${reset} Configured MCP servers`);
    }
  } else {
    // ... existing runtime logic (Claude, OpenCode, Gemini)
  }

  if (failures.length > 0) {
    console.error(`\n  ${yellow}Installation incomplete!${reset} Failed: ${failures.join(', ')}`);
    process.exit(1);
  }

  // Note: Cursor doesn't support statusline, so skip settings configuration
  return { settingsPath: null, settings: {}, statuslineCommand: null, runtime };
}
```

### Example 3: Hooks Conversion Integration

```javascript
// Source: Phase 1 converters integration
const { convertHooksForCursor, processAttributionForCursor } = require('../../src/converters');

function installCursorHooks(targetDir, src, pathPrefix) {
  const hooksJsonPath = path.join(targetDir, 'hooks.json');

  // Merge strategy: read existing hooks.json
  let existingHooks = { version: 1, hooks: {} };
  if (fs.existsSync(hooksJsonPath)) {
    try {
      existingHooks = JSON.parse(fs.readFileSync(hooksJsonPath, 'utf8'));
    } catch (e) {
      console.warn(`  ${yellow}⚠${reset} Could not parse existing hooks.json, will overwrite`);
    }
  }

  // Build Claude-style hooks for conversion
  const updateCheckCmd = pathPrefix.startsWith('~/')
    ? `node ${pathPrefix}hooks/gsd-check-update.js`  // Global
    : `node .cursor/hooks/gsd-check-update.js`;       // Local

  const claudeHooks = {
    hooks: {
      SessionStart: [{
        hooks: [{
          type: 'command',
          command: updateCheckCmd
        }]
      }]
    }
  };

  // Convert using Phase 1 converter
  const { result: convertedHooks, warnings } = convertHooksForCursor(claudeHooks);

  // Merge: GSD hooks win on collision
  const mergedHooks = {
    version: 1,
    hooks: {}
  };

  // Copy existing hooks
  for (const [event, hooks] of Object.entries(existingHooks.hooks || {})) {
    mergedHooks.hooks[event] = [...hooks];
  }

  // Merge GSD hooks (append to arrays)
  for (const [event, hooks] of Object.entries(convertedHooks.hooks || {})) {
    if (mergedHooks.hooks[event]) {
      mergedHooks.hooks[event].push(...hooks);
    } else {
      mergedHooks.hooks[event] = hooks;
    }
  }

  // Write hooks.json
  fs.writeFileSync(hooksJsonPath, JSON.stringify(mergedHooks, null, 2) + '\n');

  // Copy hook scripts (skip statusline)
  const hooksSrc = path.join(src, 'hooks', 'dist');
  const hooksDest = path.join(targetDir, 'hooks');
  fs.mkdirSync(hooksDest, { recursive: true });

  const hookFiles = ['gsd-check-update.js'];  // Skip gsd-statusline.js
  for (const file of hookFiles) {
    fs.copyFileSync(path.join(hooksSrc, file), path.join(hooksDest, file));
  }

  // Show warnings
  warnings.forEach(w => console.warn(`  ${yellow}⚠${reset} ${w}`));
}
```

### Example 4: Uninstall for Cursor

```javascript
// Source: Adapted from existing uninstall() function
function uninstall(isGlobal, runtime = 'claude') {
  const isCursor = runtime === 'cursor';
  const dirName = getDirName(runtime);
  const targetDir = isGlobal
    ? getGlobalDir(runtime, explicitConfigDir)
    : path.join(process.cwd(), dirName);

  const runtimeLabel = isCursor ? 'Cursor CLI' : /* other labels */;
  console.log(`  Uninstalling GSD from ${cyan}${runtimeLabel}${reset}\n`);

  if (!fs.existsSync(targetDir)) {
    console.log(`  ${yellow}⚠${reset} Directory does not exist: ${locationLabel}`);
    return;
  }

  let removedCount = 0;

  if (isCursor) {
    // 1. Remove rules/gsd/ directory
    const rulesDest = path.join(targetDir, 'rules', 'gsd');
    if (fs.existsSync(rulesDest)) {
      fs.rmSync(rulesDest, { recursive: true });
      removedCount++;
      console.log(`  ${green}✓${reset} Removed rules/gsd/`);
    }

    // 2. Remove extensions/gsd/ directory
    const extensionsDest = path.join(targetDir, 'extensions', 'gsd');
    if (fs.existsSync(extensionsDest)) {
      fs.rmSync(extensionsDest, { recursive: true });
      removedCount++;
      console.log(`  ${green}✓${reset} Removed extensions/gsd/`);
    }

    // 3. Remove GSD agents
    const agentsDir = path.join(targetDir, 'agents');
    if (fs.existsSync(agentsDir)) {
      const files = fs.readdirSync(agentsDir);
      let agentCount = 0;
      for (const file of files) {
        if (file.startsWith('gsd-') && file.endsWith('.md')) {
          fs.unlinkSync(path.join(agentsDir, file));
          agentCount++;
        }
      }
      if (agentCount > 0) {
        removedCount++;
        console.log(`  ${green}✓${reset} Removed ${agentCount} GSD agents`);
      }
    }

    // 4. Remove GSD hooks from hooks/
    const hooksDir = path.join(targetDir, 'hooks');
    if (fs.existsSync(hooksDir)) {
      const gsdHooks = ['gsd-check-update.js'];  // No statusline for Cursor
      let hookCount = 0;
      for (const hook of gsdHooks) {
        const hookPath = path.join(hooksDir, hook);
        if (fs.existsSync(hookPath)) {
          fs.unlinkSync(hookPath);
          hookCount++;
        }
      }
      if (hookCount > 0) {
        removedCount++;
        console.log(`  ${green}✓${reset} Removed ${hookCount} GSD hooks`);
      }
    }

    // 5. Clean up hooks.json (remove GSD entries)
    const hooksJsonPath = path.join(targetDir, 'hooks.json');
    if (fs.existsSync(hooksJsonPath)) {
      try {
        const hooks = JSON.parse(fs.readFileSync(hooksJsonPath, 'utf8'));
        let modified = false;

        // Remove GSD hooks from each event type
        for (const [event, hookArray] of Object.entries(hooks.hooks || {})) {
          const before = hookArray.length;
          hooks.hooks[event] = hookArray.filter(h =>
            !h.command || !h.command.includes('gsd-')
          );
          if (hooks.hooks[event].length < before) {
            modified = true;
          }
          // Clean up empty arrays
          if (hooks.hooks[event].length === 0) {
            delete hooks.hooks[event];
          }
        }

        if (modified) {
          fs.writeFileSync(hooksJsonPath, JSON.stringify(hooks, null, 2) + '\n');
          removedCount++;
          console.log(`  ${green}✓${reset} Removed GSD hooks from hooks.json`);
        }
      } catch (e) {
        console.warn(`  ${yellow}⚠${reset} Could not clean hooks.json: ${e.message}`);
      }
    }

    // 6. Clean up MCP servers (remove GSD-added servers)
    const mcpJsonPath = path.join(targetDir, 'mcp.json');
    if (fs.existsSync(mcpJsonPath)) {
      try {
        const mcp = JSON.parse(fs.readFileSync(mcpJsonPath, 'utf8'));
        const before = Object.keys(mcp.mcpServers || {}).length;

        // Remove servers that look like GSD additions (e.g., ddg-search)
        if (mcp.mcpServers && mcp.mcpServers['ddg-search']) {
          delete mcp.mcpServers['ddg-search'];
        }

        const after = Object.keys(mcp.mcpServers || {}).length;
        if (after < before) {
          fs.writeFileSync(mcpJsonPath, JSON.stringify(mcp, null, 2) + '\n');
          removedCount++;
          console.log(`  ${green}✓${reset} Removed GSD MCP servers from mcp.json`);
        }
      } catch (e) {
        console.warn(`  ${yellow}⚠${reset} Could not clean mcp.json: ${e.message}`);
      }
    }
  } else {
    // ... existing runtime logic
  }

  if (removedCount === 0) {
    console.log(`  ${yellow}⚠${reset} No GSD files found to remove.`);
  }

  console.log(`\n  ${green}Done!${reset} GSD has been uninstalled from ${runtimeLabel}.\n`);
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Manual .cursorrules file | .cursor/rules/*.mdc directory structure | Cursor 2.2 (Jan 2026) | Organized rules, better autocomplete |
| Single config file | Separate cli-config.json and hooks.json | Cursor 1.7 (Oct 2025) | Cleaner separation of concerns |
| Global config only | Project + user + enterprise levels | Cursor 2.0 (Nov 2025) | Team distribution, per-project settings |
| PascalCase hook events | camelCase hook events | Cursor 1.7 (Oct 2025) | Breaking change, requires conversion |

**Deprecated/outdated:**
- `.cursorrules` flat file: Still works but deprecated (use `.cursor/rules/` directory)
- PascalCase hook names: Replaced with camelCase in Cursor hooks.json

**Sources:**
- [Cursor Changelog](https://cursor.com/changelog)
- [Cursor Configuration Docs](https://cursor.com/docs/cli/reference/configuration)

## Open Questions

1. **Hooks.json vs cli-config.json placement**
   - What we know: Cursor uses separate files — cli-config.json for general config, hooks.json for hooks
   - What's unclear: Is there a preference for global vs project placement for hooks.json?
   - Recommendation: Support both — user hooks at ~/.cursor/hooks.json, project hooks at .cursor/hooks.json

2. **Rules directory organization**
   - What we know: Cursor reads from .cursor/rules/ directory
   - What's unclear: Is there a convention for subdirectories? (rules/gsd/ vs rules/tools/gsd/)
   - Recommendation: Use .cursor/rules/gsd/ (flat subdirectory, matches user expectation from /gsd:command pattern)

3. **Extensions directory convention**
   - What we know: User specified `.cursor/extensions/gsd/` as preference
   - What's unclear: Is "extensions/" a Cursor convention or a GSD choice?
   - Recommendation: Use .cursor/extensions/gsd/ (user-specified, clear namespace)

4. **MCP server auto-configuration**
   - What we know: Cursor reads mcp.json for MCP servers
   - What's unclear: Should installer auto-configure ddg-search for WebSearch replacement?
   - Recommendation: Yes — detect WebSearch usage, auto-configure ddg-search in mcp.json, notify user

## Multi-Runtime Orchestration

Based on user constraint "Sequential vs parallel runtime installation" in Claude's discretion:

### Recommended Approach: Sequential Installation

```javascript
function installAllRuntimes(runtimes, isGlobal, isInteractive) {
  const results = [];
  const failures = [];

  for (const runtime of runtimes) {
    try {
      console.log(`\n${'='.repeat(60)}`);
      const result = install(isGlobal, runtime);
      results.push(result);
    } catch (error) {
      failures.push({ runtime, error: error.message });
      console.error(`  ${yellow}✗${reset} Failed to install to ${runtime}: ${error.message}`);
      // Continue with other runtimes (fail-open for --all)
    }
  }

  // Report summary
  console.log(`\n${'='.repeat(60)}`);
  console.log(`  ${cyan}Installation Summary${reset}\n`);

  results.forEach(r => {
    console.log(`  ${green}✓${reset} ${r.runtime}`);
  });

  failures.forEach(f => {
    console.log(`  ${yellow}✗${reset} ${f.runtime}: ${f.error}`);
  });

  // ... proceed with statusline configuration for non-Cursor runtimes
}
```

**Rationale:**
- Sequential is simpler and more debuggable
- User can see progress per-runtime
- Failures don't block other runtimes (fail-open)
- Matches existing multi-runtime pattern in install.js

**Alternative (Parallel):**
- Could use Promise.all() for speed
- More complex error handling
- Harder to debug for users
- Recommendation: Start with sequential, optimize later if needed

## Verification Strategy

Post-installation verification steps:

```javascript
function verifyInstallation(targetDir, runtime) {
  const checks = [];

  if (runtime === 'cursor') {
    // 1. Verify hooks.json exists and is valid JSON
    const hooksJsonPath = path.join(targetDir, 'hooks.json');
    checks.push(verifyFileInstalled(hooksJsonPath, 'hooks.json'));
    checks.push(verifyValidJson(hooksJsonPath, 'hooks.json'));

    // 2. Verify rules/gsd/ directory has .mdc files
    const rulesDest = path.join(targetDir, 'rules', 'gsd');
    checks.push(verifyInstalled(rulesDest, 'rules/gsd'));

    // 3. Verify extensions/gsd/ has core files
    const extensionsDest = path.join(targetDir, 'extensions', 'gsd');
    checks.push(verifyInstalled(extensionsDest, 'extensions/gsd'));

    // 4. Verify VERSION file
    const versionPath = path.join(extensionsDest, 'VERSION');
    checks.push(verifyFileInstalled(versionPath, 'VERSION'));

    // 5. Verify agents directory
    const agentsDest = path.join(targetDir, 'agents');
    checks.push(verifyInstalled(agentsDest, 'agents'));
  }

  return checks.every(c => c === true);
}
```

## Sources

### Primary (HIGH confidence)

- [Cursor Configuration Documentation](https://cursor.com/docs/cli/reference/configuration) - Official config schema
- [Cursor Hooks Documentation](https://cursor.com/docs/agent/hooks) - Official hooks.json format
- [Cursor Using CLI Documentation](https://cursor.com/docs/cli/using) - Rules and workflow patterns
- [Cursor Third-Party Hooks](https://cursor.com/docs/agent/third-party-hooks) - Claude Code compatibility
- Existing install.js codebase — Verified patterns for Claude/OpenCode/Gemini
- Phase 1 converters API — Verified conversion functions

### Secondary (MEDIUM confidence)

- User CONTEXT.md decisions — Installation requirements and constraints
- [Cursor Changelog](https://cursor.com/changelog) — Feature timeline and deprecations
- Phase 1 RESEARCH.md — Directory structure and format patterns

### Tertiary (LOW confidence)

- Community discussions on Cursor CLI structure (not official)

## Metadata

**Confidence breakdown:**
- Directory structure: HIGH — User-specified and documented in Cursor docs
- Multi-runtime integration: HIGH — Existing install.js pattern is proven
- Format conversion integration: HIGH — Phase 1 converters are built and tested
- Hooks.json merge strategy: HIGH — User-specified "GSD wins on collisions"
- Statusline handling: HIGH — Cursor CLI docs confirm no statusline API
- MCP integration: MEDIUM — Merge strategy is straightforward but needs testing
- Multi-runtime orchestration: MEDIUM — Sequential vs parallel is implementation choice

**Research date:** 2026-02-09
**Valid until:** 60 days (stable installer patterns, slower change rate than typical features)

**Phase 2 readiness:** ✓ Ready for planning
- All installation patterns documented
- User constraints clearly captured
- Directory structure decisions resolved
- Phase 1 converter integration approach defined
- Code examples provide implementation templates
- Uninstall strategy matches Claude Code for consistency
