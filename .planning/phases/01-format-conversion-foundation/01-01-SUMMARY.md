---
phase: 01-format-conversion-foundation
plan: 01
subsystem: Format Conversion
tags: [tdd, hooks, converters, testing]
dependency_graph:
  requires: []
  provides:
    - tool-mapper (mapToolName function, TOOL_MAPPINGS constant)
    - hooks-converter (convertHooks function)
  affects:
    - installer (Phase 2 will consume these converters)
    - rules-converter (Plan 02 will import TOOL_MAPPINGS)
tech_stack:
  added:
    - Jest test framework
    - Node.js module system (CommonJS)
  patterns:
    - TDD (Red-Green-Refactor)
    - Pure functions (return values instead of side effects)
    - Separation of concerns (tool mapping, path resolution, hooks conversion)
key_files:
  created:
    - src/converters/tool-mapper.js
    - src/converters/hooks-converter.js
    - src/converters/__tests__/tool-mapper.test.js
    - src/converters/__tests__/hooks-converter.test.js
  modified:
    - package.json (added Jest dependency)
    - package-lock.json (Jest installation)
decisions:
  - decision: "Use Jest instead of Node.js built-in test runner"
    rationale: "Plan explicitly specified Jest; provides better assertion library and test organization"
    alternatives: ["Node.js test runner", "Mocha", "Vitest"]
  - decision: "Return {result, warnings} instead of logging warnings"
    rationale: "Makes functions pure and testable; gives caller control over warning handling"
    alternatives: ["console.log warnings directly", "throw errors on warnings"]
  - decision: "Use existing path-resolver module for .claude/ to .cursor/ conversion"
    rationale: "Module was already implemented with robust word-boundary handling and code preservation"
    alternatives: ["Simple regex replacement in hooks-converter"]
metrics:
  duration: 255
  completed: 2026-02-09
  tasks_completed: 3
  tests_written: 43
  tests_passing: 43
  commits: 5
---

# Phase 1 Plan 01: Hooks Conversion Core Summary

**One-liner:** TDD implementation of tool name mapper and hooks converter with 43 passing tests for Claude Code to Cursor format transformation

## Implementation Summary

Built the foundational conversion modules for transforming Claude Code hooks into Cursor format, following strict TDD methodology. The implementation provides pure, testable functions that handle tool name mapping, event name conversion, structure flattening, and path updates.

### Core Components

**Tool Mapper (`tool-mapper.js`)**
- Maps Claude Code tool names to Cursor equivalents (Bash→Shell, Edit→Write)
- Pass-through for compatible tools (Read, Write, Task, Grep)
- Handles unsupported tools (Glob, WebFetch, WebSearch) with warnings
- Recognizes MCP tool pattern (mcp__*) without warnings
- Returns `{name, warning}` for caller control
- Exports TOOL_MAPPINGS constant for reuse in rules-converter

**Hooks Converter (`hooks-converter.js`)**
- Converts Claude Code hooks.json to Cursor format
- Adds `version: 1` field to output
- Converts event names from PascalCase to camelCase
- Flattens nested structure (array of entries with hooks arrays) to flat array
- Updates .claude/ paths to .cursor/ using path-resolver module
- Maps tool names in matcher fields using tool-mapper
- Preserves all hook properties (timeout, custom fields)
- Returns `{result, warnings}` for caller control

### Test Coverage

**17 tests for tool-mapper:**
- Direct mappings (2 tests)
- Pass-through tools (4 tests)
- Unsupported tools with warnings (3 tests)
- MCP tools (2 tests)
- Unknown tools (1 test)
- Edge cases (3 tests)
- TOOL_MAPPINGS export (2 tests)

**26 tests for hooks-converter:**
- Basic structure (2 tests)
- Event name conversion (7 tests)
- Structure flattening (3 tests)
- Path conversion (2 tests)
- Property preservation (2 tests)
- Matcher tool name conversion (3 tests)
- Multiple events (1 test)
- Edge cases (5 tests)
- Complete example (1 test)

**Total: 43 tests, 100% passing**

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking Issue] Added path-resolver dependency**
- **Found during:** Task 3 (hooks converter implementation)
- **Issue:** Hooks converter needs robust .claude/ to .cursor/ path conversion with word-boundary awareness to prevent false matches (e.g., don't replace .claudesmith)
- **Fix:** Used existing path-resolver module that was already implemented with proper regex handling and code block preservation
- **Files modified:** src/converters/hooks-converter.js (imported updatePaths function)
- **Commit:** 4ad8fa4

## Self-Check: PASSED

### Created Files Verification

```bash
✓ FOUND: src/converters/tool-mapper.js
✓ FOUND: src/converters/hooks-converter.js
✓ FOUND: src/converters/__tests__/tool-mapper.test.js
✓ FOUND: src/converters/__tests__/hooks-converter.test.js
```

### Commits Verification

```bash
✓ FOUND: 60af41d (chore: Jest infrastructure)
✓ FOUND: ae359c7 (test: tool-mapper RED)
✓ FOUND: c6ac773 (feat: tool-mapper GREEN)
✓ FOUND: 9c06e9a (test: hooks-converter RED)
✓ FOUND: 4ad8fa4 (feat: hooks-converter GREEN)
```

### Test Suite Verification

```bash
npx jest src/converters/__tests__/tool-mapper.test.js src/converters/__tests__/hooks-converter.test.js
✓ 43 tests passing
✓ 2 test suites passing
✓ 0 failures
```

## Success Criteria Met

- ✅ Tool mapper returns correct mapping for all 10+ Claude Code tool names
- ✅ Hooks converter transforms nested structure to flat array
- ✅ Event names correctly convert PascalCase to camelCase
- ✅ .claude/ paths become .cursor/ in command strings
- ✅ Warnings collected as return values (no console.log side effects in library code)
- ✅ All tests pass with `npx jest`

## Next Steps

**For Plan 01-02 (Rules Converter):**
- Import TOOL_MAPPINGS from tool-mapper
- Use path-resolver for command/agent content transformation
- Follow same TDD pattern (RED-GREEN-REFACTOR)

**For Phase 2 (Installer):**
- Import convertHooks from hooks-converter
- Implement install command that reads Claude Code settings.json
- Write converted hooks.json to .cursor/ directory
- Handle warnings appropriately (log during installation)
