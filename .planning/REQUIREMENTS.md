# Requirements: GSD × Cursor

**Defined:** 2026-02-09
**Core Value:** Make GSD's workflow system available to Cursor users with native experience

## v1 Requirements

Requirements for Cursor CLI integration. Each maps to roadmap phases.

### Installation & Runtime

- [ ] **INSTALL-01**: Add Cursor to install.js runtime selection (alongside Claude/OpenCode/Gemini)
- [ ] **INSTALL-02**: Install to native `.cursor/` directory structure
- [ ] **INSTALL-03**: Create getDirName('cursor') → '.cursor' mapping
- [ ] **INSTALL-04**: Create getGlobalDir('cursor') for config directory resolution
- [ ] **INSTALL-05**: Handle --cursor flag in install.js argument parsing
- [ ] **INSTALL-06**: Support --all flag to install for all 4 runtimes

### Format Conversion

- [ ] **CONVERT-01**: Convert hooks from settings.json to hooks.json format
- [ ] **CONVERT-02**: Map hook events to camelCase (SessionStart→sessionStart, Stop→stop, etc.)
- [ ] **CONVERT-03**: Convert nested hook structure to flat array structure
- [ ] **CONVERT-04**: Map tool names (Bash→Shell, Edit→Write, Read→Read, Task→Task)
- [ ] **CONVERT-05**: Remove unsupported tools (Glob, WebFetch, WebSearch) from hooks
- [ ] **CONVERT-06**: Convert commands to .mdc rules with frontmatter
- [ ] **CONVERT-07**: Add frontmatter fields (description, alwaysApply) to converted rules
- [ ] **CONVERT-08**: Handle path references in converted files (update to .cursor/ paths)
- [ ] **CONVERT-09**: Process Co-Authored-By attribution based on Cursor settings
- [ ] **CONVERT-10**: Skip statusline configuration for Cursor runtime

### Workflow Preservation

- [ ] **WORKFLOW-01**: All 29 GSD commands work in Cursor (/gsd:new-project, /gsd:plan-phase, etc.)
- [ ] **WORKFLOW-02**: Command invocation triggers workflows correctly
- [ ] **WORKFLOW-03**: Agents spawn via Task tool with proper context
- [ ] **WORKFLOW-04**: State tracking persists in .planning/ across context resets
- [ ] **WORKFLOW-05**: Atomic git commits work with proper attribution
- [ ] **WORKFLOW-06**: gsd-tools.js functions work (init, commit, etc.)
- [ ] **WORKFLOW-07**: Parallel agent execution works as expected
- [ ] **WORKFLOW-08**: Sub-agent types are discovered and invokable

### Hook Integration

- [ ] **HOOK-01**: sessionStart hook fires and initializes session context
- [ ] **HOOK-02**: sessionEnd hook fires for cleanup/logging
- [ ] **HOOK-03**: stop hook fires on agent loop completion
- [ ] **HOOK-04**: Update check hook (gsd-check-update.js) works in Cursor
- [ ] **HOOK-05**: Hook scripts receive correct environment variables (CURSOR_PROJECT_DIR, etc.)
- [ ] **HOOK-06**: Hook working directory is correct based on hook source (project/user)
- [ ] **HOOK-07**: Hook timeout configuration works as expected

### MCP & Compatibility

- [ ] **MCP-01**: MCP servers configured in mcp.json work with Cursor
- [ ] **MCP-02**: mcp__* tools are excluded from hook tool name conversion
- [ ] **MCP-03**: Context7 MCP server (if configured) works for documentation queries
- [ ] **MCP-04**: MCP tool execution hooks (beforeMCPExecution, afterMCPExecution) fire correctly

### Cursor-Specific Features

- [ ] **CURSOR-FEAT-01**: Verify 2026 feature compatibility (which GSD features work as-is, which need adaptation)
- [ ] **CURSOR-FEAT-02**: Tab protection via beforeTabFileRead hook (prevent GSD files from Tab access)
- [ ] **CURSOR-FEAT-03**: Enhanced approval prompts using Cursor-specific hook capabilities
- [ ] **CURSOR-FEAT-04**: preCompact hook for context window compression logging
- [ ] **CURSOR-FEAT-05**: afterAgentThought hook for reasoning process observation

### Verification & Testing

- [ ] **VERIFY-01**: Test global install (`npx get-shit-done --cursor --global`)
- [ ] **VERIFY-02**: Test local install (`npx get-shit-done --cursor --local`)
- [ ] **VERIFY-03**: Test --all install (all 4 runtimes)
- [ ] **VERIFY-04**: Test uninstall (`npx get-shit-done --cursor --global --uninstall`)
- [ ] **VERIFY-05**: Verify hook format conversion produces valid hooks.json
- [ ] **VERIFY-06**: Verify command conversion produces valid .mdc rules
- [ ] **VERIFY-07**: Test full workflow: new-project → research → requirements → roadmap → execute
- [ ] **VERIFY-08**: Cross-platform testing (macOS, Linux, Windows/WSL)

### Documentation

- [ ] **DOCS-01**: Cursor-specific installation guide
- [ ] **DOCS-02**: Cursor-specific usage guide (hooks, commands, rules)
- [ ] **DOCS-03**: Migration guide from Claude Code to Cursor
- [ ] **DOCS-04**: Troubleshooting guide (common Cursor-specific issues)
- [ ] **DOCS-05**: Architecture documentation (how GSD integrates with Cursor)

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Advanced Cursor Integration

- **CURSOR-ADV-01**: Cloud Agent handoff integration (`&` prefix support with resume)
- **CURSOR-ADV-02**: Team distribution via Cursor Dashboard
- **CURSOR-ADV-03**: Native statusline API (if/when Cursor CLI exposes metadata API)
- **CURSOR-ADV-04**: CI/CD optimizations (output format, non-interactive improvements)
- **CURSOR-ADV-05**: Enterprise hooks distribution (if enterprise tier adopted)

### Enhanced Workflows

- **WORKFLOW-ADV-01**: Cursor mode integration (leverage agent/plan/ask modes in GSD workflows)
- **WORKFLOW-ADV-02**: Multi-workspace support (if Cursor CLI adds multiroot support)
- **WORKFLOW-ADV-03**: Session resume optimization (leverage Cursor's resume capabilities)

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Cursor IDE integration | CLI-only project; IDE features are separate concern |
| Tab code generation | GSD is workflow/agent-focused, not inline completion |
| Custom MCP servers for GSD | Unnecessary complexity; existing tools sufficient |
| Automatic settings sync | Violates user agency; manual config preferred |
| Backward compatibility with Claude Code hooks in Cursor | Using native Cursor format for first-class experience |
| Migration tool from Claude Code GSD to Cursor GSD | Clean install preferred; separate tools |
| Web UI for Cursor agents | Terminal-based workflow only |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| CONVERT-01 | Phase 1 | Pending |
| CONVERT-02 | Phase 1 | Pending |
| CONVERT-03 | Phase 1 | Pending |
| CONVERT-04 | Phase 1 | Pending |
| CONVERT-05 | Phase 1 | Pending |
| CONVERT-06 | Phase 1 | Pending |
| CONVERT-07 | Phase 1 | Pending |
| CONVERT-08 | Phase 1 | Pending |
| CONVERT-09 | Phase 1 | Pending |
| CONVERT-10 | Phase 1 | Pending |
| INSTALL-01 | Phase 2 | Pending |
| INSTALL-02 | Phase 2 | Pending |
| INSTALL-03 | Phase 2 | Pending |
| INSTALL-04 | Phase 2 | Pending |
| INSTALL-05 | Phase 2 | Pending |
| INSTALL-06 | Phase 2 | Pending |
| WORKFLOW-01 | Phase 3 | Pending |
| WORKFLOW-02 | Phase 3 | Pending |
| WORKFLOW-03 | Phase 3 | Pending |
| WORKFLOW-04 | Phase 3 | Pending |
| WORKFLOW-05 | Phase 3 | Pending |
| WORKFLOW-06 | Phase 3 | Pending |
| WORKFLOW-07 | Phase 3 | Pending |
| WORKFLOW-08 | Phase 3 | Pending |
| HOOK-01 | Phase 3 | Pending |
| HOOK-02 | Phase 3 | Pending |
| HOOK-03 | Phase 3 | Pending |
| HOOK-04 | Phase 3 | Pending |
| HOOK-05 | Phase 3 | Pending |
| HOOK-06 | Phase 3 | Pending |
| HOOK-07 | Phase 3 | Pending |
| MCP-01 | Phase 3 | Pending |
| MCP-02 | Phase 3 | Pending |
| MCP-03 | Phase 3 | Pending |
| MCP-04 | Phase 3 | Pending |
| CURSOR-FEAT-01 | Phase 3 | Pending |
| CURSOR-FEAT-02 | Phase 3 | Pending |
| CURSOR-FEAT-03 | Phase 3 | Pending |
| CURSOR-FEAT-04 | Phase 3 | Pending |
| CURSOR-FEAT-05 | Phase 3 | Pending |
| VERIFY-01 | Phase 4 | Pending |
| VERIFY-02 | Phase 4 | Pending |
| VERIFY-03 | Phase 4 | Pending |
| VERIFY-04 | Phase 4 | Pending |
| VERIFY-05 | Phase 4 | Pending |
| VERIFY-06 | Phase 4 | Pending |
| VERIFY-07 | Phase 4 | Pending |
| VERIFY-08 | Phase 4 | Pending |
| DOCS-01 | Phase 4 | Pending |
| DOCS-02 | Phase 4 | Pending |
| DOCS-03 | Phase 4 | Pending |
| DOCS-04 | Phase 4 | Pending |
| DOCS-05 | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 47 total
- Mapped to phases: 47
- Unmapped: 0 ✓

---
*Requirements defined: 2026-02-09*
*Last updated: 2026-02-09 after roadmap creation*
