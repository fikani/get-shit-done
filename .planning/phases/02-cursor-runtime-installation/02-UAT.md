---
status: complete
phase: 02-cursor-runtime-installation
source: [02-01-SUMMARY.md, 02-02-SUMMARY.md, 02-03-SUMMARY.md]
started: 2026-02-09T18:30:00Z
updated: 2026-02-09T18:50:00Z
---

## Current Test

[testing complete]

## Tests

### 1. Install GSD to Cursor CLI with --cursor flag
expected: Run `npx get-shit-done --cursor --local` in a test directory. Installation completes successfully with confirmation message. The .cursor/ directory is created with hooks.json, rules/gsd/ containing .mdc files, and extensions/gsd/ containing core files.
result: pass

### 2. Verify .mdc rule file conversion
expected: Check .cursor/rules/gsd/ directory. All command files have .mdc extension (not .md). Open a .mdc file - content is converted from Claude Code format to Cursor format (tool names like Bash→Shell, Edit→Write).
result: issue
reported: "yes, but cursor dont see commands like this, it shoudl be in commands folder, does it belong to this phase?"
severity: major

### 3. Verify hooks.json merge with existing user hooks
expected: Create a .cursor/hooks.json with a custom sessionStart hook before installation. Run install. The hooks.json file contains both the original user hook AND the GSD gsd-check-update.js hook. User hooks are preserved, not replaced.
result: pass

### 4. Verify agents keep .md extension
expected: Check .cursor/rules/gsd/ directory. Agent files (from get-shit-done/agents/) have .md extension, not .mdc. Open an agent file - content is properly formatted for Cursor.
result: pass

### 5. Install to all 4 runtimes with --all flag
expected: Run `npx get-shit-done --all` (may need to be in test environments). Installation reports success for all 4 runtimes: Claude Code, OpenCode, Gemini, and Cursor CLI. Each runtime's directory is created with appropriate files.
result: pass

### 6. Uninstall GSD from Cursor CLI
expected: After installing to Cursor, run `npx get-shit-done --uninstall --cursor --local`. Uninstall completes successfully. The .cursor/rules/gsd/ and .cursor/extensions/gsd/ directories are removed. GSD hooks are removed from hooks.json, but any user hooks remain.
result: pass

### 7. Verify hooks.json cleanup preserves user hooks
expected: Create .cursor/hooks.json with user hooks and install GSD. Then uninstall. Check hooks.json - user's custom hooks are still present, only GSD hooks (gsd-check-update.js) are removed.
result: pass

### 8. Verify statusline is skipped for Cursor
expected: During or after installation to Cursor, no statusline-related files or configuration should exist. Specifically, no gsd-statusline.js file in hooks/ and no statusline references in configuration.
result: pass

### 9. Verify Cursor installation doesn't create settings.json
expected: After installing to Cursor with --local flag, check .cursor/ directory. There should be NO settings.json file (Cursor uses hooks.json instead). Only hooks.json should exist for hook configuration.
result: pass

### 10. Verify path resolution in hook commands
expected: Open .cursor/hooks.json and check the hook command paths. Hook commands reference the correct paths to get-shit-done scripts (e.g., get-shit-done/hooks/dist/gsd-check-update.js). Paths work from both project and user hook deployment contexts.
result: pass

### 11. Multi-runtime installation with one failure
expected: Simulate a scenario where one runtime fails (e.g., missing directory permissions). Run `npx get-shit-done --all`. Other runtimes should still install successfully (fail-open behavior). Installation reports partial success.
result: pass

### 12. Verify manifest tracks Cursor-specific directories
expected: After installing to Cursor, check .cursor/manifest.json. It should track extensions/gsd/ and rules/gsd/ (not get-shit-done/ and commands/gsd/ like other runtimes). Agents tracking should be consistent.
result: pass

## Summary

total: 12
passed: 11
issues: 1
pending: 0
skipped: 0

## Gaps

- truth: "Command files are placed in correct directory structure for Cursor CLI to discover them"
  status: failed
  reason: "User reported: yes, but cursor dont see commands like this, it shoudl be in commands folder, does it belong to this phase?"
  severity: major
  test: 2
  root_cause: "Commands installed to .cursor/rules/gsd/ as .mdc files, but Cursor discovers slash commands from .cursor/commands/ as .md files. Rules and commands are fundamentally different - commands are manually invoked via / prefix, rules are auto-applied background context."
  artifacts:
    - path: "bin/install.js"
      issue: "installCursorRules() uses wrong directory (rules/gsd instead of commands/gsd) and wrong format (.mdc instead of .md)"
    - path: "bin/install.js"
      issue: "uninstall() references rules/gsd for Cursor cleanup - should be commands/gsd"
    - path: "bin/install.js"
      issue: "writeManifest() tracks rules/gsd/ for Cursor - should track commands/gsd/"
  missing:
    - "Rename installCursorRules to installCursorCommands"
    - "Change destination to .cursor/commands/gsd/"
    - "Keep files as .md, remove .mdc conversion"
    - "Update uninstall to remove commands/gsd instead of rules/gsd"
    - "Update manifest to track commands/gsd instead of rules/gsd"
  debug_session: ".planning/debug/cursor-commands-not-discovered.md"
