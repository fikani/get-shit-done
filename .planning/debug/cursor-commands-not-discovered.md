---
status: diagnosed
trigger: "Cursor CLI not discovering GSD commands installed to .cursor/rules/gsd/"
created: 2026-02-09T00:00:00Z
updated: 2026-02-09T00:00:00Z
---

## Current Focus

hypothesis: Commands installed as .mdc rules in .cursor/rules/gsd/ instead of .cursor/commands/gsd/ as .md files
test: Compared Cursor docs command discovery path vs actual install path
expecting: Cursor scans .cursor/commands/ for slash commands, not .cursor/rules/
next_action: Return diagnosis - root cause confirmed

## Symptoms

expected: GSD commands discoverable via / prefix in Cursor CLI chat input
actual: Cursor does not see any GSD commands
errors: None (silent - commands simply don't appear)
reproduction: Install with --cursor, open Cursor, type / - no gsd commands listed
started: Always broken - commands were never placed in correct directory

## Eliminated

(none needed - root cause identified on first hypothesis)

## Evidence

- timestamp: 2026-02-09
  checked: install.js installCursorRules function (line 1526-1576)
  found: Commands are installed to .cursor/rules/gsd/ as .mdc files
  implication: This is the rules directory, not the commands directory

- timestamp: 2026-02-09
  checked: Cursor official documentation (cursor.com/docs/context/commands)
  found: Cursor Commands are Markdown files in .cursor/commands/ directory, discovered when typing / in chat
  implication: GSD commands must be in .cursor/commands/ to be discovered as slash commands

- timestamp: 2026-02-09
  checked: Cursor docs - commands vs rules distinction
  found: Commands (.cursor/commands/*.md) are manual on-demand slash commands. Rules (.cursor/rules/*.mdc) are auto-applied background context. They serve completely different purposes.
  implication: GSD commands were placed in rules/ which makes them background context, not invocable slash commands

- timestamp: 2026-02-09
  checked: rules-converter.js conversion logic
  found: Converter strips frontmatter fields (name, tools, color, allowed-tools) and adds alwaysApply:false + description. Converts to .mdc format.
  implication: The .mdc conversion was designed for rules, not commands. Commands should stay as .md files.

- timestamp: 2026-02-09
  checked: Cursor command file format requirements
  found: Commands are plain .md Markdown files (not .mdc). No special frontmatter required - just descriptive markdown content.
  implication: The .mdc conversion is wrong for commands. Commands need to be .md files in commands/ directory.

## Resolution

root_cause: GSD commands are installed to `.cursor/rules/gsd/` as `.mdc` files, but Cursor discovers slash commands from `.cursor/commands/` as `.md` files. Rules and commands are fundamentally different Cursor concepts - rules provide automatic background context, while commands are manually invoked via the `/` prefix.
fix: Change installCursorRules to install commands to `.cursor/commands/gsd/` as `.md` files instead of `.cursor/rules/gsd/` as `.mdc` files
verification: (pending fix)
files_changed: []
