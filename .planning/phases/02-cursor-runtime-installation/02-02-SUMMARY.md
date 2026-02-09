---
phase: 02-cursor-runtime-installation
plan: 02
subsystem: installer
tags: [cursor, uninstall, multi-runtime, manifest, orchestration]
dependency_graph:
  requires: ["02-01"]
  provides: ["cursor-uninstall", "multi-runtime-resilience", "cursor-manifest"]
  affects: ["installer-core"]
tech_stack:
  added: []
  patterns: ["fail-open-installation", "runtime-specific-manifest", "hooks-json-cleanup"]
key_files:
  created: []
  modified:
    - path: "bin/install.js"
      changes: "Added Cursor uninstall branch, updated multi-runtime orchestration, runtime-aware manifest"
decisions:
  - decision: "Use fail-open pattern for multi-runtime installation"
    rationale: "Each runtime install wrapped in try/catch to prevent one failure from blocking others"
    impact: "Users can install to multiple runtimes without cascading failures"
  - decision: "Cursor uninstall cleans hooks.json instead of settings.json"
    rationale: "Cursor uses hooks.json for hook configuration, not settings.json"
    impact: "Proper cleanup for Cursor-specific configuration format"
  - decision: "Track extensions/gsd/ and rules/gsd/ in Cursor manifest"
    rationale: "Cursor uses different directory structure than Claude/OpenCode/Gemini"
    impact: "Manifest accurately reflects Cursor installation for modification detection"
metrics:
  duration: "2m 58s"
  completed: "2026-02-09"
  tasks: 2
  commits: 2
---

# Phase 02 Plan 02: Multi-Runtime Orchestration and Cursor Uninstall Summary

**One-liner:** Complete Cursor runtime support with uninstall logic, fail-open multi-runtime installation, and runtime-specific manifest tracking.

## What Was Built

**Cursor Uninstall Branch**
- Added `isCursor` flag and "Cursor CLI" label to uninstall flow
- Removed Cursor-specific directories: `rules/gsd/`, `extensions/gsd/`
- Removed only `gsd-check-update.js` hook (no statusline for Cursor)
- Cleaned `hooks.json` instead of `settings.json` (Cursor-specific format)
- Added MCP cleanup (`ddg-search` removal), manifest, and patches directory cleanup
- Preserved non-GSD content in `.cursor/` throughout cleanup

**Multi-Runtime Orchestration**
- Wrapped each `install()` call in try/catch for fail-open behavior
- Added Cursor result handling without statusline prompt
- Updated `finishInstall()` to skip statusline and settings.json for Cursor
- Added null check for `settingsPath` before writing (Cursor returns null)
- Cursor uses `/gsd:help` command format (same as Claude)

**Runtime-Specific Manifest**
- Updated `writeManifest()` to accept `runtime` parameter (default 'claude')
- For Cursor: tracks `extensions/gsd/` instead of `get-shit-done/`
- For Cursor: tracks `rules/gsd/` instead of `commands/gsd/`
- For other runtimes: tracks traditional `get-shit-done/` and `commands/gsd/`
- Agents tracking remains consistent across all runtimes
- Updated both call sites to pass runtime parameter

## Deviations from Plan

None - plan executed exactly as written.

## Verification Results

**Syntax Check:** ✓ Passed
```bash
node -c bin/install.js
```

**Code Presence Checks:** ✓ All passed
- `isCursor` flag present in uninstall
- `rules/gsd` and `extensions/gsd` cleanup present
- `hooks.json` cleanup present
- `try/catch` error handling present in installAllRuntimes
- `Cursor CLI` label present in finishInstall
- `extensions/gsd` tracking present in writeManifest

**Regression Tests:** ✓ All passed (113 tests)
```bash
npx jest src/converters/ --passWithNoTests
```

## Commits

1. **f33224f** - feat(02-02): add Cursor uninstall branch
   - Add isCursor flag and Cursor CLI label
   - Remove rules/gsd/ and extensions/gsd/ for Cursor
   - Remove only gsd-check-update.js hook (no statusline)
   - Clean hooks.json instead of settings.json for Cursor
   - Clean mcp.json, manifest, and patches directory
   - Preserve non-GSD content in .cursor/

2. **80538b7** - feat(02-02): update multi-runtime orchestration for Cursor
   - Add try/catch to installAllRuntimes for fail-open behavior
   - Handle Cursor result without statusline in orchestration flow
   - Update finishInstall to skip statusline and settings.json for Cursor
   - Guard writeSettings with null check for Cursor (settingsPath is null)
   - Update writeManifest to accept runtime parameter
   - Track extensions/gsd/ and rules/gsd/ for Cursor in manifest
   - Pass runtime to writeManifest at all call sites

## Key Insights

**Fail-Open Pattern**
The try/catch wrapper in `installAllRuntimes` ensures that a failure in one runtime (e.g., missing directory, permission error) doesn't block installation to other runtimes. This is crucial for `--all` flag usage where users expect partial success.

**Runtime-Specific Cleanup**
Cursor's uninstall branch demonstrates the importance of runtime-aware cleanup:
- Different hook files (no statusline for Cursor)
- Different config files (hooks.json vs settings.json)
- Different directory structures (rules/gsd vs commands/gsd)

**Manifest Flexibility**
The runtime parameter in `writeManifest()` enables accurate tracking of runtime-specific directory structures without duplicating the manifest logic. The `saveLocalPatches()` function automatically works with Cursor paths since the manifest stores relative paths.

## Testing Notes

All converter tests passed without modification, confirming that the installer changes don't affect the Phase 1 conversion logic. The uninstall flow preserves user content by targeting only GSD-specific files and directories.

## Self-Check

**Created files:** N/A (no new files)

**Modified files:**
```bash
[ -f "bin/install.js" ] && echo "FOUND: bin/install.js" || echo "MISSING: bin/install.js"
```
✓ FOUND: bin/install.js

**Commits:**
```bash
git log --oneline --all | grep -q "f33224f" && echo "FOUND: f33224f" || echo "MISSING: f33224f"
git log --oneline --all | grep -q "80538b7" && echo "FOUND: 80538b7" || echo "MISSING: 80538b7"
```
✓ FOUND: f33224f
✓ FOUND: 80538b7

## Self-Check: PASSED

All claimed files and commits verified.
