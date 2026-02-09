# Phase 2: Cursor Runtime Installation - Context

**Gathered:** 2026-02-09
**Status:** Ready for planning

<domain>
## Phase Boundary

Extend the existing GSD multi-runtime installer to support Cursor CLI as the 4th runtime target (alongside claude, opencode, gemini). Users can install GSD to Cursor using `--cursor` flag for global (~/.cursor/) or local (.cursor/) installations, or use `--all` to install to all 4 runtimes. The installer converts formats using Phase 1 converters, organizes files in Cursor-native structure, and provides clean uninstall.

**In scope:** CLI commands, format conversion integration, directory structure, merge strategy, uninstall
**Out of scope:** Workflow execution (Phase 3), verification tooling (Phase 4), changes to other runtimes

</domain>

<decisions>
## Implementation Decisions

### Installation validation & conflict handling
- **Merge strategy:** Follow Claude Code implementation pattern \u2014 merge with existing .cursor/ content, GSD wins on collisions (override)
- **Pre-flight checks:** Validate directory permissions only (no Cursor CLI presence check)
- **Rollback on failure:** Use same strategy as Claude Code implementation for consistency
- **Uninstall cleanup:** Use same strategy as Claude Code for removing GSD items

### Directory structure & file organization
- **Script location:** Use `.cursor/extensions/gsd/` for workflows, templates, and tools (Cursor-native pattern)
- **Hooks config location:** Claude's discretion on hooks.json placement and path reference style (absolute vs relative)
- **Rules location:** Claude's discretion on .mdc rules directory placement (could be .cursor/rules/, extensions/gsd/rules/, or rules/gsd/)
- **Global vs local structure:** Claude's discretion on whether ~/.cursor/ and .cursor/ share identical layout or differ

### Multi-runtime behavior (--all flag)
- **Execution model:** Claude's discretion on sequential vs parallel runtime installation
- **Partial failure handling:** Claude's discretion on whether to stop immediately or continue with other runtimes
- **Idempotency:** Claude's discretion on whether --all skips or reinstalls existing runtimes
- **Runtime selection:** Claude's discretion on supporting runtime combinations beyond individual + --all

### Progress reporting & user feedback
- **Success output verbosity:** Claude's discretion on minimal vs detailed success messages
- **Error reporting:** Claude's discretion on error detail level and troubleshooting hints
- **Verbosity control:** Claude's discretion on --verbose/--quiet flag design
- **Progress indicators:** Claude's discretion on spinner vs progress bar vs step counter

### Claude's Discretion
All areas in this phase have significant Claude discretion:
- Directory structure details (hooks.json placement, rules organization, global vs local differences)
- Multi-runtime orchestration (sequential vs parallel, failure handling, idempotency)
- User feedback design (output verbosity, error formatting, progress UI)

**Guiding principle:** Follow existing Claude Code installer patterns where applicable, choose Cursor-native approaches where they provide better UX.

</decisions>

<specifics>
## Specific Ideas

- **"Follow same idea of claude impl"** \u2014 User emphasized consistency with existing Claude Code installer behavior for merge strategy, rollback, and uninstall
- **"Use `.cursor/extensions/gsd/`"** \u2014 Prefer Cursor-native directory structure over mirroring .claude/ layout
- Directory permissions check is sufficient \u2014 don't require Cursor CLI to be installed before running installer

</specifics>

<deferred>
## Deferred Ideas

None \u2014 discussion stayed within phase scope (installation mechanics only, not workflow execution or verification)

</deferred>

---

*Phase: 02-cursor-runtime-installation*
*Context gathered: 2026-02-09*
