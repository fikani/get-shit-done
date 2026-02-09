# Project Research Summary

**Project:** Cursor CLI Integration for GSD
**Domain:** Multi-Runtime CLI Tool Integration
**Researched:** 2026-02-09
**Confidence:** HIGH

## Executive Summary

GSD's Cursor CLI integration requires extending the existing multi-runtime installer to support Cursor's native `.cursor/` directory structure, hooks.json format, and .mdc rules files. Unlike Claude Code, Cursor CLI has distinct file formats (separate hooks.json vs settings.json), different tool names (Shell vs Bash, merged Write vs separate Edit), and additional lifecycle hooks (preCompact, afterAgentThought, beforeTabFileRead). The recommended approach is to use native Cursor formats rather than the Claude Code compatibility mode, providing full feature support and future-proofing the integration.

The key insight is that Cursor CLI's extensibility model aligns well with GSD's existing architecture—commands delegate to workflows which spawn agents—allowing a clean separation between integration points (.cursor/) and core orchestration (.claude/get-shit-done/). However, format conversion is more complex than simple field renaming: nested hook structures differ, path resolution varies by hook location (project vs user vs enterprise), and tool name mappings must handle unmapped tools gracefully. The critical risks are hook conversion assumptions, fail-open/fail-closed inconsistencies for security hooks, and cross-platform path handling.

Success requires automated conversion with comprehensive validation testing, not just JSON schema validation. Hooks must be tested for execution, path resolution, and failure modes (timeout, crash, invalid JSON) from all deployment contexts. The installer should support dual-runtime deployment (.claude/ and .cursor/ coexist) with runtime detection to enable gradual migration.

## Key Findings

### Recommended Stack

Cursor CLI integration builds on GSD's existing Node.js tooling (install.js, gsd-tools.js) with targeted additions for Cursor-specific formats. The core approach: extend install.js to detect Cursor runtime and apply format conversion during installation.

**Core technologies:**
- **Node.js conversion functions** (convertClaudeToC ursorHooks, convertClaudeToC ursorRule, convertClaudeToC ursorAgent): Transform Claude Code formats to Cursor CLI equivalents with structure flattening, tool name mapping, and path resolution
- **Cursor hooks.json** (version: 1 format): Separate hook configuration file using camelCase event names, flatter structure than Claude Code, with fail-closed security hooks
- **Cursor .mdc rules** (frontmatter with description/alwaysApply): Command files converted to rules format, filename-based naming, manual invocation via @rule-name
- **Tool name mapping** (Bash→Shell, Edit→Write): Required for hook matchers and agent tool lists; needs capability-based fallbacks for unmapped tools (Glob, WebFetch, WebSearch unavailable in Cursor)
- **Platform-specific path resolution** (getCursorGlobalDir): Respects CURSOR_CONFIG_DIR, XDG_CONFIG_HOME, platform defaults (~/.cursor/ on Mac/Linux, %USERPROFILE%\.cursor\ on Windows)

**Critical version requirements:**
- Cursor CLI with hooks.json v1 format support (Jan 2026+ release)
- Existing GSD install.js multi-runtime architecture (3 runtimes currently: claude, opencode, gemini)

### Expected Features

Cursor CLI integration must achieve installation parity with existing runtimes (Claude Code, OpenCode, Gemini) while leveraging Cursor-specific capabilities where they provide value.

**Must have (table stakes):**
- Custom slash commands in `.cursor/commands/gsd/` discoverable via autocomplete and /commands
- Basic hooks for state tracking (sessionStart for context injection, sessionEnd for persistence, stop for progress checks)
- MCP and rules coexistence (GSD doesn't conflict with user's existing mcp.json or .cursor/rules/)
- Installation parity (--cursor --global installs to ~/.cursor/, --cursor --local installs to .cursor/, --all installs to all 4 runtimes)
- Session resumption compatibility (Cursor's native conversation history + GSD state files)
- Git commit attribution (follow Cursor's native Co-Authored-By format, avoid double attribution)

**Should have (competitive):**
- Cursor Tab protection hooks (beforeTabFileRead denies .planning/ paths to prevent Tab from corrupting GSD state)
- Enhanced approval prompts (rich context in permission requests explaining GSD orchestration steps)
- Cursor settings templates (optional cli-config.json snippets for recommended permissions/attribution)
- Non-interactive CI mode (--auto flag skips all prompts for GitHub Actions/CI pipelines)

**Defer (v2+):**
- Cloud Agent handoff (push long-running executions to Cursor's cloud with & prefix syntax)
- Team command distribution (enterprise Cursor Dashboard for centralized GSD updates)
- Native progress statusline (inline phase progress in CLI output, requires Cursor API access)
- Cursor-specific analytics (track usage patterns unique to Cursor runtime)

**Anti-features to avoid:**
- Cursor IDE integration (IDE and CLI are separate products with different context models)
- Custom MCP server for GSD (GSD is orchestration framework, not atomic tool set)
- Cursor Tab code generation for plans (Tab is for autocomplete, Agent mode for strategic documents)
- Automatic Cursor settings sync (never modify user settings without explicit consent)
- Cursor-specific command syntax (maintain /gsd: prefix across all runtimes for consistency)

### Architecture Approach

GSD's architecture adapts from Claude Code's structure to Cursor CLI's extensibility model through layered components: Cursor CLI Layer (.cursor/commands/, .cursor/rules/, .cursor/hooks.json) integrates with GSD Orchestration Layer (workflows, agents, templates) via a shared Utility Layer (gsd-tools.js) that accesses the Data Layer (.planning/ state, project memory).

**Major components:**
1. **Commands** (.cursor/commands/gsd/*.md) — Thin entry points that validate input and delegate to workflows; metadata defines name, description, allowed-tools
2. **Workflows** (.claude/get-shit-done/workflows/*.md) — Orchestration scripts that coordinate agents, manage state, handle user interaction; runtime-agnostic markdown
3. **Agents** (.claude/agents/gsd-*.md) — Specialized prompt templates for spawned subagents with clear role, tools, success criteria; require tool name conversion (Bash→Shell)
4. **Hooks** (.cursor/hooks.json + .claude/hooks/*.js) — Lifecycle automation for session start checks, status line, commit tracking; separate config file in Cursor
5. **gsd-tools.js** (.claude/get-shit-done/bin/) — Centralized CLI for state/config/git/verification operations; eliminates inline bash repetition
6. **Planning Docs** (.planning/**/*.md) — Project memory including PROJECT.md, ROADMAP.md, STATE.md, phase plans/summaries

**Key patterns:**
- **Command → Workflow → Agent**: Commands delegate to workflows which spawn agents; clear separation enables parallel execution and testable components
- **Init commands for context injection**: gsd-tools.js init <workflow> returns JSON with all context needed (config, state, models, paths)
- **Hooks for lifecycle automation**: SessionStart for version checks, StatusLine for progress display (future), afterFileEdit for formatting (future)
- **Parallel agent execution**: Spawn multiple Task agents simultaneously for independent work (research, execution, codebase mapping)

**Integration points:**
- Commands: Cursor reads .md files in .cursor/commands/gsd/, frontmatter `name` becomes /gsd:command-name
- Hooks: .cursor/hooks.json maps lifecycle events to Node.js scripts with structured JSON I/O
- Rules: .cursor/rules/ auto-injects context based on file patterns (planning.md, workflow.md)
- StatusLine: Future integration showing current phase progress via command output

### Critical Pitfalls

Top pitfalls that will cause integration failures if not prevented:

1. **Hook Format Conversion Assumptions** — Converting Claude Code hooks to Cursor appears straightforward but breaks due to subtle differences: nested matcher structures, tool name mappings (Bash→Shell, Edit→Write), and working directory contexts (.claude/hooks/ vs .cursor/hooks/). Hooks validate as JSON but don't execute, or scripts can't find files despite correct relative paths. **Prevention:** Create conversion tests that verify hook execution, not just JSON validity; test from all deployment contexts (project, user, enterprise); validate tool name mappings with actual tool invocations.

2. **Fail-Open vs Fail-Closed Inconsistency** — Security-critical hooks (beforeReadFile, beforeMCPExecution) use fail-closed behavior (block on hook failure), while others use fail-open (allow on hook failure). Teams implement security policies assuming consistent behavior, creating exploitable gaps when hooks timeout or crash. **Prevention:** Document which hooks are fail-closed; test hook failure scenarios (timeout, crash, invalid JSON); prefer fail-closed hooks for security-critical operations; add monitoring for hook execution failures.

3. **Attribution Handling in Converted Hooks** — Git commit hooks that handle Co-Authored-By attribution work differently between Claude Code (expects hooks to add attribution) and Cursor (has built-in attribution that hooks can disable). Converting hooks naively causes double attribution or lost attribution. **Prevention:** Check Cursor's attribution.attributeCommitsToAgent config before conversion; remove explicit attribution logic from Claude Code hooks; test commit messages with hooks enabled/disabled.

4. **Path Reference Resolution in Cross-Runtime Hooks** — File paths in hook commands resolve differently based on hook source (project vs user vs enterprise). Claude Code hooks run from project root with relative paths, but when converted to Cursor user hooks, those same relative paths fail because execution context is ~/.cursor/. **Prevention:** Convert project hooks keeping paths, user hooks updating paths; use absolute paths for shared scripts; test hooks from their deployment location; check CURSOR_PROJECT_DIR environment variable availability.

5. **Tool Discovery vs Static Mapping** — Static tool name mappings (Bash→Shell, Edit→Write) break when Cursor's tool set evolves. New tools (Delete, LS, Grep variants) have no Claude Code equivalent; matchers that worked fail to match Cursor tools. **Prevention:** Implement tool discovery with capability-based mapping rather than hardcoded names; log when matchers don't match expected tools; version mapping tables and warn about unmapped tools.

**Additional risks:**
- Command discovery and loading lifecycle (commands load from multiple sources with complex priority: enterprise → team → project → user → Claude Code)
- Rules loading context and timing (rules load at different times than hooks, may load before project indexing completes)
- Cross-platform path handling (Windows paths, Git Bash vs PowerShell, WSL compatibility)

## Implications for Roadmap

Based on research, suggested phase structure focusing on incremental validation with clear deliverables:

### Phase 1: Core Format Conversion
**Rationale:** Foundation for all Cursor integration; automated conversion prevents manual errors and enables dual-runtime support. Hook format differences are more complex than field renaming—nested structures, path resolution, tool mappings all require testing beyond JSON validation.

**Delivers:**
- convertClaudeToC ursorHooks() function with structure flattening (nested hooks array → flat hooks object)
- convertClaudeToC ursorRule() function with frontmatter transformation (name field → filename, add alwaysApply)
- convertClaudeToC ursorAgent() function with tool name mapping (Bash→Shell, Edit→Write, remove Glob/WebFetch/WebSearch)
- getCursorGlobalDir() function respecting CURSOR_CONFIG_DIR, XDG_CONFIG_HOME, platform defaults
- Comprehensive test suite validating hook execution, path resolution, tool mappings from all deployment contexts

**Addresses:**
- Hook format conversion assumptions (Pitfall 1) — test execution, not just JSON
- Path reference resolution (Pitfall 4) — context-aware path rewriting
- Attribution handling (Pitfall 3) — strip Claude Code logic, let Cursor native handle it
- Tool discovery vs static mapping (Pitfall 5) — capability-based mapping with warnings

**Avoids:**
- Manual conversion docs users can get wrong
- Hardcoded path assumptions breaking in deployment
- Silent hook failures in production

### Phase 2: Installer Extension
**Rationale:** Extends existing install.js multi-runtime architecture (claude, opencode, gemini) to add 'cursor' as 4th runtime. Depends on Phase 1 conversion functions being tested and reliable.

**Delivers:**
- Runtime detection for Cursor CLI (check for cursor binary, CURSOR_CONFIG_DIR)
- Modified install() function with isCursor branch using conversion functions
- New functions: convertCommandsToRules(), configureCursorHooks(), convertAgentsForCursor()
- Dual-runtime support (--all flag installs to claude + cursor, shared get-shit-done/ core)
- Directory mapping: getDirName('cursor') → '.cursor', getGlobalDir('cursor') → ~/.cursor/

**Uses:**
- Node.js conversion functions from Phase 1
- Cursor hooks.json format
- Cursor .mdc rules format
- Platform-specific path resolution (getCursorGlobalDir)

**Implements:**
- Installation parity feature (table stakes) — --cursor --global/--local work identically to other runtimes
- Dual installation support (compatibility strategy) — claude and cursor coexist with shared core

**Avoids:**
- OpenCode conversion reuse (Cursor closer to Claude Code than OpenCode)
- Gemini TOML conversion reuse (Cursor uses Markdown .md/.mdc)
- Statusline installation for Cursor (CLI doesn't support statusLine config)

### Phase 3: Verification & Documentation
**Rationale:** Validates installation works end-to-end across platforms and provides migration path for existing GSD users. Cannot be done until Phases 1-2 are complete and testable.

**Delivers:**
- Installation verification checklist (commands load, hooks execute, paths resolve)
- Cross-platform testing (Mac, Linux, Windows with Git Bash/PowerShell/WSL)
- Migration guide for Claude Code → Cursor CLI
- Troubleshooting guide for common issues
- Architecture documentation explaining component boundaries and data flow

**Addresses:**
- Cross-platform paths anti-pattern — Windows compatibility verified
- Command discovery (Pitfall 6) — /commands shows all gsd commands
- Rules loading context (Pitfall 7) — verify rules reach model context when expected

**Avoids:**
- "Looks done but isn't" trap — comprehensive checklist catches missing pieces
- Platform-specific failures — test on all target platforms

### Phase 4: Enhanced Cursor Features (Future)
**Rationale:** Deferred until core integration stable and validated by users. Leverages Cursor-specific capabilities that provide value but aren't essential for launch.

**Delivers:**
- Cursor Tab protection hooks (beforeTabFileRead denies .planning/ paths)
- Enhanced approval prompts (permission: "ask" with rich context)
- Cursor settings templates (optional cli-config.json snippets)
- Non-interactive CI mode (--auto flag for headless execution)

**Addresses:**
- Competitive differentiators from FEATURES.md
- Cursor-native progress statusline (if API available)
- Enhanced hooks (afterFileEdit, beforeShellExecution, stop)

### Phase Ordering Rationale

- **Phase 1 before 2**: Conversion functions must be tested before installer uses them; hook execution validation prevents production failures
- **Phase 2 before 3**: Can't verify installation until installer exists; migration guide documents what exists, not what's planned
- **Phase 3 before 4**: Enhanced features only valuable if core works reliably; user feedback from Phase 3 informs Phase 4 priorities
- **Parallel work**: Phase 1 conversion functions can be developed in parallel (hooks, rules, agents are independent); Phase 3 docs can start during Phase 2 completion

**Dependency chain:**
```
Phase 1 (Format Conversion) → Phase 2 (Installer) → Phase 3 (Verification) → Phase 4 (Enhanced Features)
```

### Research Flags

Phases likely needing deeper research during planning:

- **Phase 1:** Hook execution environment research needed — working directory resolution, environment variables, exit code behavior in different failure scenarios. PITFALLS.md flags this as complex (Pitfall 1, 2, 4).

- **Phase 2:** Command and rule loading lifecycle research needed — configuration precedence (enterprise > team > project > user > Claude Code), when commands appear in /commands autocomplete, when rules reach model context. PITFALLS.md identifies this as underspecified (Pitfall 6, 7).

Phases with standard patterns (skip research-phase):

- **Phase 3:** Verification testing — standard QA patterns, documented cross-platform testing approaches, migration guide follows existing GSD documentation structure.

- **Phase 4:** Enhanced features — Cursor documentation covers hook events and permission prompts; implementation straightforward once core stable.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Official Cursor CLI docs (hooks.md, configuration.md, third-party-hooks.md) provide complete format specifications; existing install.js shows conversion patterns for OpenCode/Gemini |
| Features | HIGH | Cursor CLI feature set documented; GSD's existing multi-runtime support provides clear precedent for table stakes features |
| Architecture | HIGH | Current GSD architecture (command → workflow → agent) maps cleanly to Cursor's extensibility model; separation of concerns well-established |
| Pitfalls | HIGH | Official Cursor docs specify fail-open/fail-closed behavior, path resolution rules, hook execution model; cross-platform considerations documented in community resources |

**Overall confidence:** HIGH

Research based on official Cursor CLI documentation, verified against local cursor-cli-docs/ files and existing GSD codebase patterns. All four research dimensions have authoritative sources.

### Gaps to Address

Areas where research was inconclusive or needs validation during implementation:

- **Command loading lifecycle**: Documentation shows configuration precedence but doesn't specify exactly when commands become available in /commands autocomplete or how shadowing resolution works in practice. Needs experimentation during Phase 2.

- **Rules context timing**: When rules content reaches model context (startup vs file open vs command execution) not fully specified. May need Phase 2 experimentation to understand for documentation.

- **Hook performance limits**: No documented limits on hook count, execution time, or frequency. PITFALLS.md suggests >50 hooks or >100 executions/minute may degrade UX, but needs validation. Add telemetry in Phase 2.

- **Tool set evolution**: Cursor CLI tool names may change or expand in future releases. Static mapping table in Phase 1 should include versioning and warning system for unmapped tools to prevent silent failures.

- **Cross-platform edge cases**: While path resolution rules are documented, edge cases (network drives, spaces in paths, symbolic links) need real-world testing across Windows/Mac/Linux in Phase 3.

## Sources

### Primary (HIGH confidence)
- [Cursor CLI Hooks Documentation](file:///Users/fikani/Workspace/gsd-cursor/cursor-cli-docs/hooks.md) — Hook format, event names, configuration structure, fail-open/fail-closed behavior, execution model
- [Cursor CLI Configuration](file:///Users/fikani/Workspace/gsd-cursor/cursor-cli-docs/reference/configuration.md) — Config file locations, global vs project paths, attribution settings
- [Cursor CLI Third-Party Hooks](file:///Users/fikani/Workspace/gsd-cursor/cursor-cli-docs/third-party-hooks.md) — Claude Code compatibility, tool name mapping, hook step conversion table
- [Cursor Rules Documentation](https://cursor.com/docs/context/rules) — .mdc format, frontmatter fields, rule types
- [Cursor CLI Slash Commands](file:///Users/fikani/Workspace/gsd-cursor/cursor-cli-docs/reference/slash-commands.md) — /commands, /rules, /mcp commands
- GSD install.js (lines 44-107, 286-351, 441-543) — Existing multi-runtime patterns, tool name mapping, frontmatter conversion
- GSD README.md, workflows/new-project.md, bin/gsd-tools.js — Current architecture, orchestration patterns, utility functions

### Secondary (MEDIUM confidence)
- [Cursor CLI Jan 2026 Release](https://forum.cursor.com/t/cursor-cli-jan-8-2026-new-commands-and-performance-improvement/148372) — Recent command features, performance improvements
- [Command Line Interface Guidelines](https://clig.dev/) — CLI design best practices, cross-platform considerations
- [Five Considerations When Building Cross-Platform Tools](https://semgrep.dev/blog/2025/five-considerations-when-building-cross-platform-tools-for-windows-and-macos/) — Path resolution, platform-specific issues
- [AI Agent Protocols 2026: The Complete Guide](https://www.ruh.ai/blogs/ai-agent-protocols-2026-complete-guide) — Multi-agent communication standards
- [Tool Discovery Plugin Security](https://www.promptfoo.dev/docs/red-team/plugins/tool-discovery/) — Security implications of tool discovery

### Tertiary (LOW confidence)
- [Cursor Custom Commands Tutorial](https://dev.to/dev-tngsh/how-to-add-custom-command-shortcuts-in-cursor-1an) — Community developer experience creating custom commands
- [GitHub: cursor-commands](https://github.com/hamzafer/cursor-commands) — Example custom command repository

---
*Research completed: 2026-02-09*
*Ready for roadmap: yes*
