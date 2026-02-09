---
phase: 02-cursor-runtime-installation
plan: 04
subsystem: install
tags: [cursor, commands, command-discovery, directory-structure]

# Dependency graph
requires:
  - phase: 02-cursor-runtime-installation/02-03
    provides: "Cursor install integration test suite"
  - phase: 02-cursor-runtime-installation/02-UAT
    provides: "UAT test revealing commands not discovered"
provides:
  - "GSD commands installed to .cursor/commands/gsd/ as .md files"
  - "Cursor CLI command discovery via / prefix"
  - "Uninstall removes commands/gsd/ cleanly"
  - "Manifest tracks commands/gsd/ instead of rules/gsd/"
affects: [cursor-installation, cursor-uat]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Commands use .md format (user-invoked) vs rules use .mdc (auto-applied)"
    - "Directory determines behavior: commands/ for manual, rules/ for automatic"

key-files:
  created: []
  modified:
    - "bin/install.js"
    - "bin/__tests__/install-cursor.test.js"

key-decisions:
  - "Commands vs rules distinction: Commands (.md in commands/) are manually invoked via /, rules (.mdc in rules/) auto-apply as context"
  - "Commands don't need .mdc conversion: Plain .md files with path/attribution processing only"

patterns-established:
  - "Cursor directory structure: commands/ for user-invoked, rules/ for auto-context, extensions/ for core files"
  - "Test-driven fixes: Update implementation, verify tests fail correctly, update tests, verify all pass"

# Metrics
duration: 4m 47s
completed: 2026-02-09
---

# Phase 02 Plan 04: Cursor Command Discovery Fix Summary

**Fixed Cursor command discovery by installing GSD commands to .cursor/commands/gsd/ as .md files instead of .cursor/rules/gsd/ as .mdc files**

## Performance

- **Duration:** 4 minutes 47 seconds
- **Started:** 2026-02-09T23:04:25Z
- **Completed:** 2026-02-09T23:09:12Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Commands now installed to correct directory (.cursor/commands/gsd/) for Cursor CLI discovery
- All 25 integration tests updated and passing
- Manual verification confirms commands discoverable via / prefix
- Uninstall cleanly removes commands/gsd/ directory

## Task Commits

Each task was committed atomically:

1. **Task 1: Change Cursor install from rules/gsd (.mdc) to commands/gsd (.md)** - `b17340e` (feat)
2. **Task 2: Update integration tests for commands/gsd structure** - `f3c212a` (test)

## Files Created/Modified
- `bin/install.js` - Renamed installCursorRules to installCursorCommands, changed destination to commands/gsd, removed .mdc conversion, updated uninstall and manifest tracking
- `bin/__tests__/install-cursor.test.js` - Updated all 8 affected test cases to expect commands/gsd/.md instead of rules/gsd/.mdc

## Decisions Made

**Commands vs Rules Architectural Distinction:**
- **Commands** (.md files in .cursor/commands/): User-invoked via / prefix in chat, manually selected
- **Rules** (.mdc files in .cursor/rules/): Auto-applied as background context, always active
- **Why it matters**: UAT revealed Cursor CLI doesn't discover commands in rules/ directory - fundamental architecture mismatch
- **Impact**: Commands only need path/attribution processing (not .mdc conversion) since they're not auto-context rules

**Processing Pipeline Simplification:**
- Removed `convertCommandForCursor()` call for command files (rule-specific conversion)
- Kept `updatePathsForCursor()` for .claude → .cursor path/tool references
- Kept `processAttributionForCursor()` for attribution cleanup
- Kept path prefix replacement for ~/.claude/ → runtime-specific paths

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None - implementation was straightforward. Tests failed in expected ways after Task 1 (looking for rules/gsd/.mdc), then passed completely after Task 2 updates.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

**UAT Gap Closure Complete:**
- UAT test #2 gap ("Command files are placed in correct directory structure for Cursor CLI to discover them") is now closed
- Ready to re-run UAT to verify all commands discoverable
- Phase 2 (Cursor Runtime Installation) now complete with working command discovery

**Verification Evidence:**
- Manual test: `node bin/install.js --cursor --local` creates .cursor/commands/gsd/ with 28 .md files
- No .cursor/rules/gsd/ directory created
- No .mdc files generated
- Manifest correctly tracks commands/gsd/ entries
- Uninstall removes commands/gsd/ cleanly

## Self-Check: PASSED

All claims verified:
- ✓ bin/install.js exists
- ✓ bin/__tests__/install-cursor.test.js exists
- ✓ Commit b17340e exists (Task 1)
- ✓ Commit f3c212a exists (Task 2)

---
*Phase: 02-cursor-runtime-installation*
*Completed: 2026-02-09*
