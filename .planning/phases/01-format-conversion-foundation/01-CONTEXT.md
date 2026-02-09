# Phase 1: Format Conversion Foundation - Context

**Gathered:** 2026-02-09
**Status:** Ready for planning

<domain>
## Phase Boundary

Convert Claude Code configuration formats (settings.json, hooks, rules) into Cursor CLI equivalents (hooks.json, .mdc rules files) with correct structure transformation, tool name mapping, and path resolution. This phase creates the conversion functions that the installer will use.

</domain>

<decisions>
## Implementation Decisions

### Overall Philosophy
- **Maintain Claude Code experience**: Conversion should feel exactly like installing to Claude Code — same user experience, same reliability
- **Parity goal**: Users should not notice they're using a different CLI runtime

### Error Handling
- **Unmapped tools**: Warn but include unconverted tool name in output — let Cursor handle it
  - Show warning during conversion: "Warning: Tool 'X' may not be supported in Cursor"
  - Don't fail conversion, don't skip silently
  - Example: Web search tool → include in output + recommend MCP server installation

### MCP Integration Strategy
- **Web search handling**: Use MCP server instead of built-in tool
  - Configuration: `"ddg-search": {"command": "npx", "args": ["-y", "@oevortex/ddg_search@latest"]}`
  - Installer should configure this automatically when detecting web search usage

### Validation Depth
- **Structure validation only**: Check JSON schema and required fields
  - Fast conversion without execution overhead
  - Trust that correctly structured hooks will work
  - Don't run converted hooks in test environment during conversion

### Installation Output
- **Match Claude Code style**: Use existing GSD installer output patterns
  - Progress indicators for conversion steps
  - Completion messages that match current installer
  - Same verbosity level as Claude Code installation

### Claude's Discretion
- Attribution handling details (Co-Authored-By format in Cursor)
- Specific error message wording
- Internal conversion algorithm optimizations
- Test suite structure and coverage approach

</decisions>

<specifics>
## Specific Ideas

**Critical research area identified:**
- **AskUserQuestion behavior difference**: In Cursor, AskUserQuestion works differently than Claude Code (usually works in plan mode)
  - May need to use prompts instead of direct questions
  - Research required: How does Cursor handle interactive questioning?
  - Goal: Maintain GSD's interactive workflow experience despite runtime differences

**MCP server example:**
```json
"ddg-search": {
  "command": "npx",
  "args": ["-y", "@oevortex/ddg_search@latest"]
}
```

</specifics>

<research_areas>
## Research Areas for Phase 1

These Cursor-specific behaviors must be researched before planning implementation:

### 1. Interactive Questioning Mechanism
- How does Cursor handle interactive prompts and questions?
- Does AskUserQuestion work in Cursor, or is there an alternative?
- If plan mode is required for questions, how do we adapt GSD workflows?
- Goal: Find pattern that maintains conversational UX in Cursor

### 2. Hook Execution Context
- What is the working directory when hooks execute?
- What environment variables are available to hooks?
- How are exit codes and errors from hooks handled?
- Are there differences between project-level and user-level hook execution?

### 3. Command/Rule Loading Lifecycle
- When does Cursor load commands from .cursor/ directory?
- Do commands appear in autocomplete immediately, or after reload?
- How does Cursor discover .mdc rule files?
- What's the precedence order for overlapping commands?

### 4. MCP Integration
- How do MCP servers in mcp.json interact with commands?
- Can hooks invoke MCP tools?
- What's the lifecycle of MCP server startup relative to command execution?
- Are there conflicts between MCP server tools and built-in tools?

</research_areas>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

All conversion logic, validation, and Cursor-specific research belongs in Phase 1.

</deferred>

---

*Phase: 01-format-conversion-foundation*
*Context gathered: 2026-02-09*
