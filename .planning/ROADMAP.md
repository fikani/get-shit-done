# Roadmap: GSD × Cursor

## Overview

This roadmap adapts Get Shit Done (GSD) for native Cursor CLI integration by extending the existing multi-runtime installer to support Cursor's `.cursor/` directory structure, hooks.json format, and .mdc rules files. The journey converts Claude Code formats to Cursor equivalents, integrates the installer, validates full workflow execution, and provides comprehensive documentation for migration and troubleshooting.

## Phases

- [x] **Phase 1: Format Conversion Foundation** - Build and test conversion functions for Cursor formats
- [x] **Phase 2: Cursor Runtime Installation** - Extend installer to support Cursor as 4th runtime
- [ ] **Phase 3: Workflow Integration** - Validate full GSD workflows execute correctly in Cursor
- [ ] **Phase 4: Verification & Documentation** - Create guides and verify cross-platform compatibility

## Phase Details

### Phase 1: Format Conversion Foundation
**Goal**: Create reliable conversion functions that transform Claude Code formats to Cursor CLI equivalents

**Depends on**: Nothing (first phase)

**Requirements**: CONVERT-01, CONVERT-02, CONVERT-03, CONVERT-04, CONVERT-05, CONVERT-06, CONVERT-07, CONVERT-08, CONVERT-09, CONVERT-10

**Success Criteria** (what must be TRUE):
  1. Conversion functions transform hooks from settings.json to hooks.json format with correct structure flattening
  2. Tool name mappings work correctly (Bash→Shell, Edit→Write) and handle unmapped tools gracefully
  3. Path references resolve correctly from both project and user hook deployment contexts
  4. Converted hooks execute successfully and pass validation tests from all deployment locations
  5. Attribution handling respects Cursor's native Co-Authored-By without double attribution

**Plans**: 3 plans

Plans:
- [x] 01-01-PLAN.md -- Hooks converter + tool name mapper (TDD)
- [x] 01-02-PLAN.md -- Rules converter + path resolver (TDD)
- [x] 01-03-PLAN.md -- Attribution handler + converter index API + integration tests

### Phase 2: Cursor Runtime Installation
**Goal**: Users can install GSD to Cursor CLI using native .cursor/ directory structure with commands discoverable via / prefix

**Depends on**: Phase 1

**Requirements**: INSTALL-01, INSTALL-02, INSTALL-03, INSTALL-04, INSTALL-05, INSTALL-06

**Success Criteria** (what must be TRUE):
  1. Users can run `npx get-shit-done --cursor --global` and install succeeds to ~/.cursor/
  2. Users can run `npx get-shit-done --cursor --local` and install succeeds to .cursor/
  3. Users can run `npx get-shit-done --all` and install succeeds to all 4 runtimes (claude, opencode, gemini, cursor)
  4. Installed files use correct Cursor formats (hooks.json, commands as .md in commands/gsd/, proper directory structure)
  5. Uninstall command removes Cursor installation cleanly without affecting other runtimes

**Plans**: 4 plans

Plans:
- [x] 02-01-PLAN.md -- CLI argument parsing + Cursor install with Phase 1 converter integration
- [x] 02-02-PLAN.md -- Cursor uninstall + multi-runtime orchestration updates
- [x] 02-03-PLAN.md -- Integration tests for Cursor install/uninstall flows
- [x] 02-04-PLAN.md -- Fix Cursor command discovery (commands/gsd .md instead of rules/gsd .mdc)

### Phase 3: Workflow Integration
**Goal**: Full GSD workflows execute correctly in Cursor CLI environment

**Depends on**: Phase 2

**Requirements**: WORKFLOW-01, WORKFLOW-02, WORKFLOW-03, WORKFLOW-04, WORKFLOW-05, WORKFLOW-06, WORKFLOW-07, WORKFLOW-08, HOOK-01, HOOK-02, HOOK-03, HOOK-04, HOOK-05, HOOK-06, HOOK-07, MCP-01, MCP-02, MCP-03, MCP-04, CURSOR-FEAT-01, CURSOR-FEAT-02, CURSOR-FEAT-03, CURSOR-FEAT-04, CURSOR-FEAT-05

**Success Criteria** (what must be TRUE):
  1. Users can invoke all 29 GSD commands via /gsd: prefix in Cursor CLI
  2. End-to-end workflow completes successfully (new-project → research → requirements → roadmap → execute → verify)
  3. Hooks fire at correct lifecycle events (sessionStart initializes context, stop checks progress, sessionEnd logs)
  4. Sub-agents spawn correctly via Task tool and execute with proper context
  5. State tracking persists across context resets in .planning/ directory
  6. Git commits include proper attribution without duplication
  7. MCP servers configured in mcp.json work alongside GSD commands

**Plans**: TBD

Plans:
- [ ] 03-01: TBD during phase planning

### Phase 4: Verification & Documentation
**Goal**: Users can verify installation, troubleshoot issues, and migrate from Claude Code

**Depends on**: Phase 3

**Requirements**: VERIFY-01, VERIFY-02, VERIFY-03, VERIFY-04, VERIFY-05, VERIFY-06, VERIFY-07, VERIFY-08, DOCS-01, DOCS-02, DOCS-03, DOCS-04, DOCS-05

**Success Criteria** (what must be TRUE):
  1. Cross-platform testing passes on macOS, Linux, and Windows (Git Bash/PowerShell/WSL)
  2. Installation verification checklist confirms commands load, hooks execute, and paths resolve
  3. Migration guide enables Claude Code users to transition to Cursor with clear steps
  4. Troubleshooting guide addresses common Cursor-specific issues with solutions
  5. Architecture documentation explains component boundaries and data flow

**Plans**: TBD

Plans:
- [ ] 04-01: TBD during phase planning

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Format Conversion Foundation | 3/3 | Complete | 2026-02-09 |
| 2. Cursor Runtime Installation | 4/4 | Complete | 2026-02-09 |
| 3. Workflow Integration | 0/TBD | Not started | - |
| 4. Verification & Documentation | 0/TBD | Not started | - |

---
*Roadmap created: 2026-02-09*
*Last updated: 2026-02-09*
