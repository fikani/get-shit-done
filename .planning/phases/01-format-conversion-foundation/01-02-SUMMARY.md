---
phase: 01-format-conversion-foundation
plan: 02
subsystem: converters
tags: [tdd, conversion, testing]

dependency_graph:
  requires: []
  provides:
    - path-resolver module (updatePaths, updateContentForCursor)
    - rules-converter module (convertCommandToRule, convertAgentToRule)
  affects:
    - Future conversion pipeline implementation
    - Install script integration

tech_stack:
  added:
    - Jest test framework
    - Node.js module pattern for converters
  patterns:
    - TDD: RED-GREEN-REFACTOR cycle
    - Line-by-line frontmatter parsing (no YAML dependency)
    - Code block preservation via placeholder extraction

key_files:
  created:
    - src/converters/path-resolver.js
    - src/converters/__tests__/path-resolver.test.js (18 tests)
    - src/converters/rules-converter.js
    - src/converters/__tests__/rules-converter.test.js (15 tests)
  modified:
    - package.json (added Jest dependency)
    - package-lock.json (Jest dependencies)

decisions:
  - title: Code block preservation strategy
    choice: Extract code blocks to placeholders before path/tool replacements, restore after
    rationale: Prevents false replacements inside code examples, maintains code integrity
    alternatives:
      - Complex regex with negative lookaheads: harder to maintain, less reliable
      - AST parsing: overkill for this use case, adds heavy dependencies

  - title: Frontmatter parsing approach
    choice: Line-by-line parsing without YAML library
    rationale: Matches existing install.js pattern, avoids new dependencies, handles edge cases we control
    alternatives:
      - YAML parser library: adds dependency, may not handle our specific edge cases

  - title: Tool name mapping location
    choice: Inline in updateContentForCursor for body text references
    rationale: Simple display-only replacements, separate from structured tool-mapper module
    alternatives:
      - Reuse tool-mapper module: overengineered for simple string replacements

metrics:
  duration_seconds: 257
  duration_human: 4m 17s
  tasks_completed: 2
  files_created: 4
  tests_written: 33
  tests_passing: 33
  commits: 3
  completed_date: 2026-02-09
---

# Phase 01 Plan 02: Rules Converter and Path Resolver Summary

**One-liner:** Built path resolver and rules converter modules with TDD coverage for transforming Claude Code .md commands to Cursor .mdc rules with correct frontmatter and path references.

## Execution Overview

Implemented two core converter modules following TDD methodology:

1. **Path Resolver** - Converts .claude/ path references to .cursor/ equivalents across all file types
2. **Rules Converter** - Transforms Claude Code command/agent frontmatter to Cursor .mdc rule format

Both modules include comprehensive test suites (33 tests total) covering edge cases, multiline content, code block preservation, and tool name mapping.

## Tasks Completed

### Task 1: Path Resolver (TDD)

**RED Phase:**
- Created 18 failing tests for updatePaths and updateContentForCursor functions
- Tests covered: path conversions, tool name mapping, code block preservation, edge cases

**GREEN Phase:**
- Implemented updatePaths with word-boundary-aware regex
- Implemented updateContentForCursor with code block extraction
- Fixed bug: code blocks were being replaced before extraction (moved extraction to line 51, before replacements)
- All 18 tests passing

**Commits:**
- `9c06e9a`: feat(01-02): implement path-resolver module

### Task 2: Rules Converter (TDD)

**RED Phase:**
- Created 15 failing tests for convertCommandToRule and convertAgentToRule functions
- Tests covered: frontmatter transformation, field stripping, path updates, multiline descriptions

**GREEN Phase:**
- Implemented line-by-line frontmatter parser (following install.js pattern)
- Implemented buildCursorFrontmatter to create .mdc frontmatter structure
- Both converter functions working with path-resolver integration
- All 15 tests passing

**Commits:**
- `575e814`: test(01-02): add failing tests for rules-converter
- `04a4a06`: feat(01-02): implement rules-converter module

## Verification Results

```bash
npx jest src/converters/__tests__/ --verbose
```

**Results:** ✅ All 76 tests pass
- path-resolver: 18 tests ✓
- rules-converter: 15 tests ✓
- tool-mapper: 19 tests ✓ (from plan 01-01)
- hooks-converter: 24 tests ✓ (from plan 01-01)

## Success Criteria Verification

- [x] Path resolver correctly transforms all .claude/ references to .cursor/
- [x] Rules converter produces valid .mdc frontmatter with description and alwaysApply
- [x] Name field stripped from output
- [x] Tools/color fields stripped from output
- [x] Agent files convert to rules format
- [x] Body content paths and tool references updated
- [x] Code blocks/inline code preserved without false replacements
- [x] All tests pass with `npx jest`

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking issue] Missing Jest test framework**
- **Found during:** Initial test setup
- **Issue:** Jest not installed, plan expected `npx jest` to work
- **Fix:** Installed Jest as dev dependency via npm
- **Files modified:** package.json, package-lock.json
- **Commit:** Included in first test commit

**2. [Rule 1 - Bug] Code block preservation logic incorrect**
- **Found during:** Task 1 GREEN phase - 2 tests failing
- **Issue:** Path replacements (lines 55-59) occurred BEFORE code block extraction (lines 68-82), causing paths inside code blocks to be replaced
- **Fix:** Reordered operations - extract code blocks FIRST (new line 51), then do replacements, then restore blocks
- **Files modified:** src/converters/path-resolver.js
- **Commit:** 9c06e9a (included in implementation commit after immediate fix)

## Implementation Notes

### Path Resolver Design

The updateContentForCursor function uses a three-phase approach:
1. **Extract** - Remove code blocks and inline code, replace with placeholders
2. **Transform** - Apply path and tool name replacements to remaining text
3. **Restore** - Put code blocks back unchanged

This ensures code examples remain accurate while body text gets updated.

### Rules Converter Design

Frontmatter parsing uses a simple state machine:
- Tracks current key/value pair
- Detects multiline indicators (`|`)
- Handles YAML arrays (lines starting with `-`)
- No external YAML parser dependency

The converter strips fields not valid in Cursor .mdc format:
- `name` - Cursor uses filename for command identity
- `tools`, `allowed-tools` - Not valid in .mdc frontmatter
- `color` - Not supported by Cursor

### Test Coverage

Tests cover critical edge cases:
- Empty/missing frontmatter
- Multiline descriptions
- Code blocks with paths that should NOT be replaced
- Tool name replacements in body text vs code blocks
- Word boundary awareness (.claudesmith should not match .claude)
- Multiple occurrences in same content

## Key Insights

1. **Code block preservation is critical** - Without proper extraction, examples break
2. **TDD caught the bug early** - Tests immediately showed code block issue
3. **No YAML parser needed** - Line-by-line parsing handles our controlled format
4. **Word boundaries matter** - Simple string replace would break false positives

## Integration Points

These modules are ready for integration:
- Install script can use convertCommandToRule for commands
- Install script can use convertAgentToRule for agents
- Path resolver can be used independently for any content transformation
- All modules follow Node.js CommonJS pattern matching existing codebase

## Self-Check: PASSED

**Created files verification:**
```bash
[ -f "/Users/fikani/Workspace/gsd-cursor/src/converters/path-resolver.js" ] && echo "FOUND" || echo "MISSING"
# FOUND

[ -f "/Users/fikani/Workspace/gsd-cursor/src/converters/rules-converter.js" ] && echo "FOUND" || echo "MISSING"
# FOUND
```

**Commits verification:**
```bash
git log --oneline | grep -E "(9c06e9a|575e814|04a4a06)"
# 04a4a06 feat(01-02): implement rules-converter module
# 575e814 test(01-02): add failing tests for rules-converter
# 9c06e9a feat(01-02): implement path-resolver module
```

**Tests verification:**
```bash
npx jest src/converters/__tests__/ --passWithNoTests
# Test Suites: 4 passed, 4 total
# Tests:       76 passed, 76 total
```

All claims verified. Plan execution complete.
