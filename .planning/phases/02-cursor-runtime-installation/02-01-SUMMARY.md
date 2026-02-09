---
phase: 02-cursor-runtime-installation
plan: 01
subsystem: installer
tags: [cursor, runtime-support, format-conversion, installation, cli]

# Dependency graph
requires:
  - phase: 01-format-conversion-foundation
    provides: Phase 1 converters (hooks, rules, agents, attribution, path resolution)
provides:
  - Cursor CLI as 4th runtime target in GSD installer
  - --cursor flag for CLI argument parsing
  - Cursor-native directory structure (.cursor/hooks.json, rules/gsd/, extensions/gsd/)
  - Format conversion pipeline integration (Claude Code → Cursor)
  - Hooks.json merge strategy (GSD wins on collision)
affects: [02-02, 02-03, uninstall, multi-runtime-testing]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Cursor runtime detection with isCursor flag"
    - "Early return pattern for runtime-specific install branches"
    - "Hooks.json merge strategy (existing → GSD overlay)"
    - "Rules in rules/gsd/ as .mdc files"
    - "Core files in extensions/gsd/ (Cursor-native)"

key-files:
  created: []
  modified:
    - bin/install.js

key-decisions:
  - "Added Cursor to --all flag (4 runtimes: claude, opencode, gemini, cursor)"
  - "Use extensions/gsd/ for core files (Cursor-native pattern over get-shit-done/)"
  - "Skip statusline for Cursor (no statusline API support)"
  - "Agents keep .md extension (Cursor reads AGENTS.md and agent .md files)"
  - "Rules get .mdc extension (commands converted from .md to .mdc)"

patterns-established:
  - "installCursor*() function naming pattern for runtime-specific helpers"
  - "Phase 1 converters imported once at top of install.js"
  - "isCursor early return prevents settings.json configuration"
  - "pathPrefix used consistently for hook commands and file references"

# Metrics
duration: 4min
completed: 2026-02-09
---

# Phase 2 Plan 1: Cursor Runtime Installation Summary

**Cursor CLI integrated as 4th runtime target with Phase 1 format converters producing Cursor-native directory structure**

## Performance

- **Duration:** 4 min (239 seconds)
- **Started:** 2026-02-09T22:00:55Z
- **Completed:** 2026-02-09T22:04:54Z
- **Tasks:** 2
- **Files modified:** 1 (bin/install.js)

## Accomplishments
- Cursor CLI recognized as 4th runtime alongside claude, opencode, gemini
- --cursor flag routing to Cursor-specific install branch with native directory structure
- Phase 1 converters integrated for format transformation (hooks, rules, agents, attribution)
- Hooks.json merge strategy implemented (GSD wins on collision per user decision)
- Commands converted to .mdc rules in rules/gsd/ directory
- Core files organized in extensions/gsd/ (Cursor-native pattern)
- Statusline skipped for Cursor (no statusline API)

## Task Commits

Each task was committed atomically:

1. **Task 1: Add Cursor CLI argument parsing and runtime mapping** - `b7e234e` (feat)
2. **Task 2: Implement Cursor install branch with Phase 1 converter integration** - `dfebe1e` (feat)

## Files Created/Modified
- `bin/install.js` - Added Cursor runtime support with 4 helper functions (installCursorHooks, installCursorRules, installCursorAgents, installCursorExtensions), CLI parsing, and install branch

## Decisions Made

**Task 1 decisions:**
- Added --cursor flag alongside existing claude/opencode/gemini flags
- Updated --all to include cursor as 4th runtime
- Added Cursor CLI to interactive prompt as option 4 (All moved to option 5)
- Implemented CURSOR_CONFIG_DIR and XDG_CONFIG_HOME support for getGlobalDir

**Task 2 decisions:**
- Imported Phase 1 converters at module top for clean access
- Created 4 Cursor-specific helper functions following naming pattern
- Implemented hooks.json merge (copy existing → overlay GSD → GSD wins)
- Placed commands in rules/gsd/ as .mdc files (converted from .md)
- Placed core files in extensions/gsd/ per user decision (Cursor-native)
- Kept agents as .md files (Cursor reads AGENTS.md and agent .md files)
- Skipped gsd-statusline.js copy (Cursor has no statusline API)
- Early return from install() for Cursor prevents settings.json configuration
- Updated finishInstall() to skip writeSettings for Cursor

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None - installation logic followed existing Claude Code patterns successfully.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Cursor install branch complete and ready for testing (Plan 02-02)
- Uninstall logic needed for complete Cursor lifecycle support (Plan 02-03)
- Format converters working correctly (113 Phase 1 tests passing)
- No regressions in existing Claude/OpenCode/Gemini install paths

**Ready for:** 02-02 (Cursor Installation Testing and Verification)

## Self-Check: PASSED

All claims verified:
- ✓ bin/install.js exists and contains all modifications
- ✓ Commit b7e234e (Task 1) exists in git history
- ✓ Commit dfebe1e (Task 2) exists in git history

---
*Phase: 02-cursor-runtime-installation*
*Completed: 2026-02-09*
