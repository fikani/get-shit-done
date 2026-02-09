---
phase: 02-cursor-runtime-installation
plan: 03
subsystem: testing
tags: [jest, integration-tests, cursor, install, uninstall]

# Dependency graph
requires:
  - phase: 02-01
    provides: Cursor install.js implementation
  - phase: 02-02
    provides: Multi-runtime orchestration and uninstall logic
provides:
  - Integration test suite validating Cursor install/uninstall flows
  - Bug fixes for directory creation, hooks merge, and hooks.json cleanup

affects: [02-04, testing, cursor-installation]

# Tech tracking
tech-stack:
  added: [jest integration tests with execFileSync, temporary directories]
  patterns: [child process testing, filesystem validation, JSON structure verification]

key-files:
  created:
    - bin/__tests__/install-cursor.test.js
  modified:
    - bin/install.js

key-decisions:
  - "Use execFileSync (not execSync) to prevent shell injection in tests"
  - "Test via child process invocation rather than require() to handle script side effects"
  - "Use temp directories with crypto random names for test isolation"

patterns-established:
  - "Integration test pattern: create temp dir → run install → verify structure → cleanup"
  - "Use execFileSync with stdio: 'pipe' to capture errors for debugging"
  - "Test both install and uninstall flows to verify round-trip behavior"

# Metrics
duration: 6m 36s
completed: 2026-02-09
---

# Phase 2 Plan 3: Cursor Install Integration Tests Summary

**Comprehensive test suite validates Cursor installation, .mdc conversion, hooks.json merge, and clean uninstall with 25 passing integration tests**

## Performance

- **Duration:** 6m 36s
- **Started:** 2026-02-09T17:12:02Z
- **Completed:** 2026-02-09T17:18:38Z
- **Tasks:** 2 (both completed in Task 1, Task 2 tests were already implemented)
- **Files modified:** 2

## Accomplishments

- Created 25 integration tests validating Cursor install and uninstall flows end-to-end
- Discovered and fixed 3 critical bugs in Cursor installation (directory creation, hooks merge, uninstall cleanup)
- Verified directory structure, .mdc conversion, hooks.json merge strategy, and agent format preservation
- Confirmed --all flag creates all 4 runtime directories including Cursor
- All tests pass with no regressions in converter tests (138/138 total)

## Task Commits

Each task was committed atomically:

1. **Task 1: Create integration tests for Cursor install flow** - `edbb6f5` (test)
   - Includes Task 2 test suites (uninstall and --all tests)
   - Includes bug fixes discovered during test development

**Plan metadata:** (pending - to be created after this summary)

## Files Created/Modified

- `bin/__tests__/install-cursor.test.js` - Integration test suite with 25 tests covering install, uninstall, merge behavior, and --all flag
- `bin/install.js` - Bug fixes for directory creation, hooks.json merge strategy, and uninstall cleanup

## Decisions Made

- **Use execFileSync (not execSync):** Prevents shell injection by passing args as array rather than command string
- **Child process testing:** Test install.js via subprocess rather than require() to handle process.exit() and console.log side effects
- **Temp directory strategy:** Use crypto.randomBytes for unique names to enable parallel test execution
- **Agent path expectations:** Agents reference .planning/ not runtime directories - updated test to reflect correct behavior

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Missing directory creation in installCursorHooks**
- **Found during:** Task 1 (First test run)
- **Issue:** installCursorHooks tried to write hooks.json before ensuring .cursor directory exists, causing ENOENT error
- **Fix:** Added `fs.mkdirSync(targetDir, { recursive: true })` at start of installCursorHooks function
- **Files modified:** bin/install.js (line 1435-1436)
- **Verification:** Test "creates .cursor directory with all expected subdirectories" passes
- **Committed in:** edbb6f5 (Task 1 commit)

**2. [Rule 1 - Bug] Shallow merge losing user hooks during install**
- **Found during:** Task 1 (Test "preserves existing user hooks during install")
- **Issue:** Spread operator `{ ...existing, ...converted }` performed shallow merge, completely replacing hooks.sessionStart array with GSD hooks only
- **Fix:** Implemented deep merge that copies existing hook events, then appends GSD hooks to preserve user content
- **Files modified:** bin/install.js (lines 1470-1492)
- **Verification:** Test "preserves existing user hooks during install" passes - both user and GSD hooks present
- **Committed in:** edbb6f5 (Task 1 commit)

**3. [Rule 1 - Bug] Incorrect uninstall hooks.json cleanup**
- **Found during:** Task 1 (Test "removes GSD hooks from hooks.json")
- **Issue:** Uninstall code iterated over `Object.keys(hooksConfig)` which includes top-level keys (version, hooks), not event types inside hooks.hooks object
- **Fix:** Changed iteration to `Object.keys(hooksConfig.hooks)` to correctly target event arrays like sessionStart
- **Files modified:** bin/install.js (lines 977-995)
- **Verification:** Test "removes GSD hooks from hooks.json" passes - GSD hooks removed, user hooks preserved
- **Committed in:** edbb6f5 (Task 1 commit)

**4. [Rule 1 - Bug] Missing hooks/dist/ directory**
- **Found during:** Task 1 (Test "creates hooks/ directory with gsd-check-update.js")
- **Issue:** Hook files expected at hooks/dist/ but only exist at hooks/ - distribution build not run
- **Fix:** Ran `npm run build:hooks` to create hooks/dist/ with bundled hook scripts
- **Files modified:** hooks/dist/ (created)
- **Verification:** Test "creates hooks/ directory with gsd-check-update.js" passes
- **Committed in:** N/A (build artifact, not committed)

---

**Total deviations:** 4 auto-fixed (4 bugs)
**Impact on plan:** All bugs discovered via testing would have caused installation failures or data loss. Fixes ensure correct directory structure, preserve user configurations, and clean up properly on uninstall. No scope creep - all fixes necessary for correctness.

## Issues Encountered

- **Initial test failures due to missing hooks/dist/:** Resolved by running `npm run build:hooks` before tests
- **Agent path test assumption incorrect:** Agents in this project reference .planning/ not .cursor/ - updated test expectation to reflect actual (correct) behavior

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Cursor installation thoroughly tested with 25 passing integration tests
- Install, uninstall, and --all flag behavior verified
- Hooks.json merge strategy proven to preserve user content
- Ready for Phase 2 Plan 4 (if additional Cursor testing needed) or Phase 3 (feature development)
- No blockers or concerns

## Self-Check: PASSED

Verified all SUMMARY.md claims:
- ✓ Created file exists: bin/__tests__/install-cursor.test.js
- ✓ Modified file exists: bin/install.js
- ✓ Commit exists: edbb6f5
- ✓ Test count: 25 tests implemented
- ✓ Test results: 25 passed, 25 total

---
*Phase: 02-cursor-runtime-installation*
*Completed: 2026-02-09*
