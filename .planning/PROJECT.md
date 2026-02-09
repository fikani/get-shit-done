# GSD × Cursor: Native Agent Integration

## What This Is

An adaptation of Get Shit Done (GSD) that works natively with Cursor CLI's agent system. Cursor users can install GSD to `.cursor/`, leveraging Cursor's native hooks, custom commands, and rules system for a first-class meta-prompting and project management experience.

## Core Value

Make GSD's proven workflow system (questioning → research → requirements → roadmap → execution → verification) available to Cursor users with zero friction, using Cursor's native extensibility rather than compatibility shims.

## Requirements

### Validated

<!-- Existing GSD capabilities for Claude Code/OpenCode/Gemini -->

- ✓ Multi-runtime installation system (Claude Code, OpenCode, Gemini) — existing
- ✓ Project initialization with deep questioning (/gsd:new-project) — existing
- ✓ Research phase with parallel domain investigation — existing
- ✓ Requirements gathering with REQ-ID tracking — existing
- ✓ Roadmap creation with phase structure — existing
- ✓ Phase planning with executable plans — existing
- ✓ Execution with atomic commits and state management — existing
- ✓ Verification system for deliverable validation — existing
- ✓ Hooks system (statusline, update checks) for Claude Code — existing
- ✓ Agent system with sub-agents for specialized tasks — existing
- ✓ Codebase mapping for brownfield projects — existing
- ✓ Atomic git commits with proper attribution — existing
- ✓ Project state tracking across context resets — existing

### Active

<!-- New features for Cursor integration -->

- [ ] **CURSOR-01**: Add Cursor as runtime option in install.js (alongside Claude/OpenCode/Gemini)
- [ ] **CURSOR-02**: Cursor installs to `.cursor/` directory with native file structure
- [ ] **CURSOR-03**: Convert GSD hooks from Claude Code format to Cursor hooks.json format
- [ ] **CURSOR-04**: Map hook events (SessionStart→sessionStart, Stop→stop, etc.)
- [ ] **CURSOR-05**: Map tool names (Bash→Shell, Edit→Write, etc.) in hooks
- [ ] **CURSOR-06**: Investigate Cursor's custom commands system (/commands)
- [ ] **CURSOR-07**: Convert GSD commands (/gsd:*) to Cursor's command format
- [ ] **CURSOR-08**: Preserve command functionality (questioning, research, planning, execution)
- [ ] **CURSOR-09**: Map GSD agents to Cursor rules system (.cursor/rules)
- [ ] **CURSOR-10**: Ensure agent discovery via Cursor's agent system
- [ ] **CURSOR-11**: Create Cursor-specific installation documentation
- [ ] **CURSOR-12**: Create Cursor-specific usage guide (hooks, commands, rules)
- [ ] **CURSOR-13**: Test full workflow (new-project → research → requirements → roadmap → execute)
- [ ] **CURSOR-14**: Verify hooks fire correctly (statusline, update check, etc.)
- [ ] **CURSOR-15**: Handle tool name mapping in command templates
- [ ] **CURSOR-16**: Ensure MCP compatibility (cursor supports mcp.json same as Claude)

### Out of Scope

- Cursor IDE integration (editor-based features) — CLI-only
- Cursor Tab completions integration — GSD is workflow/agent-focused
- Backward compatibility with Claude Code hooks in Cursor — using native Cursor format
- Web UI for Cursor agents — terminal-based workflow only
- Migration tool from Claude Code GSD to Cursor GSD — clean install preferred

## Context

**Existing GSD architecture:**
- Install.js supports multiple runtimes with conversion layers
- OpenCode uses flat command structure (command/gsd-*.md)
- Gemini uses TOML format for commands
- Claude Code uses nested structure (commands/gsd/*.md)
- Hooks are runtime-specific (settings.json for Claude, hooks.json for Cursor)

**Cursor CLI capabilities discovered:**
- Native hooks system (`.cursor/hooks.json`) with comprehensive event coverage
- Third-party hooks support (can load `.claude/settings.json` but we're going native)
- Custom commands via `/commands` slash command (format needs investigation)
- Rules system (`.cursor/rules/`) for agent context and guidance
- Reads `AGENTS.md` and `CLAUDE.md` at project root
- MCP support via `mcp.json` (same as other runtimes)
- Tool name mapping: Bash→Shell, Edit→Write, Read→Read, Task→Task

**Reference documentation:**
- Cursor CLI docs available in `cursor-cli-docs/` directory
- Hook event reference: `hooks.md` (comprehensive event schemas)
- Third-party hooks: `third-party-hooks.md` (Claude Code compatibility)
- Installation: `installation.md`, overview: `overview.md`, usage: `using.md`

**Implementation strategy:**
- Add Cursor to `bin/install.js` runtime selection (like OpenCode/Gemini)
- Create conversion functions: `convertToCursorHooks()`, `convertToC ursorCommands()`
- Investigate Cursor command format by examining `.cursor/` configs in test project
- Map GSD agents to `.cursor/rules/` with proper frontmatter
- Test each GSD workflow end-to-end with Cursor CLI

## Constraints

- **Tech stack**: Must preserve existing Node.js install.js architecture
- **Compatibility**: Hook/command conversions must preserve GSD functionality
- **Documentation**: Must use Cursor CLI docs in cursor-cli-docs/ as reference
- **Testing**: Requires Cursor CLI installed (`curl https://cursor.com/install -fsS | bash`)
- **Format**: Commands/rules/hooks must follow Cursor's schema (discovered during implementation)

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Native .cursor/ installation vs .claude/ compatibility | Use native .cursor/ for first-class experience; third-party hooks are fallback, not primary | — Pending |
| Command format (nested /gsd:* vs flat /gsd-*) | Investigate Cursor's command system first; may need flat structure like OpenCode | — Pending |
| Hooks.json conversion vs runtime detection | Convert at install time (cleaner); GSD knows target runtime during install | — Pending |
| Rules mapping strategy | Agents go to .cursor/rules/, workflows stay in get-shit-done/ with @ references | — Pending |

---
*Last updated: 2026-02-09 after initialization*
