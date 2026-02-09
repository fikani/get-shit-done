# Feature Research: Cursor CLI Integration

**Domain:** Developer CLI tooling for AI-assisted development
**Researched:** 2026-02-09
**Confidence:** HIGH

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Custom slash commands via `.cursor/commands/` | Cursor users already use `/` for commands; GSD commands must work identically to native commands | LOW | Markdown files in `.cursor/commands/gsd/*.md` format already established in Claude Code |
| Hook integration for state tracking | Cursor's hooks system (`sessionStart`, `sessionEnd`, `stop`) is standard for agent lifecycle management | MEDIUM | Hooks must track GSD state across context resets; `.cursor/hooks.json` configuration |
| MCP compatibility | Cursor CLI auto-loads `mcp.json`; users expect existing MCP servers to work | LOW | GSD doesn't provide MCP servers but must not conflict with user's MCP config |
| Rules system awareness | `.cursor/rules/` directory is standard for project context; GSD must coexist | LOW | Existing `AGENTS.md`/`CLAUDE.md` support translates directly; verify no conflicts |
| Interactive CLI support | Cursor CLI defaults to interactive mode with approval workflows | LOW | GSD orchestrators spawn subagents which work identically in Cursor |
| Non-interactive mode support | `agent -p` for automation/CI is core Cursor feature | MEDIUM | Ensure GSD commands work in headless mode; `--output-format json` compatibility |
| Session resumption | `agent resume` and conversation history are baseline expectations | LOW | Cursor handles this natively; GSD state files provide context |
| Git commit attribution | Cursor adds `Co-authored-by` trailers by default | LOW | Ensure GSD commits follow Cursor's attribution format |

### Differentiators (Competitive Advantage)

Features that set Cursor CLI integration apart. Not required, but valuable.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Native Cursor hook templates | Pre-built `.cursor/hooks.json` templates for GSD workflows (sessionStart injects PROJECT.md, stop triggers progress check) | MEDIUM | Cursor hooks more powerful than Claude Code (beforeMCPExecution, afterAgentThought, preCompact); leverage unique capabilities |
| Cursor-native progress statusline | Integrate with Cursor's CLI output format to show phase progress inline | HIGH | Cursor CLI has rich output formatting; `/about` shows environment details; could display "Phase 2/5" in session metadata |
| Team command distribution | Leverage Cursor Dashboard for enterprise distribution of GSD commands | MEDIUM | Enterprise-only feature but high value; centralized GSD updates without reinstall |
| Cursor Tab protection hooks | Use `beforeTabFileRead`/`afterTabFileEdit` to protect `.planning/` from Tab modifications | MEDIUM | Unique to Cursor; prevents autonomous Tab edits from breaking GSD state |
| Cloud Agent handoff integration | Support `& refactor auth` syntax for pushing long-running GSD tasks to Cloud Agents | HIGH | Cursor-exclusive feature; natural fit for `/gsd:execute-phase` |
| Cursor settings.json integration | Store GSD config in `cli-config.json` alongside Cursor settings | LOW | Users already configure Vim mode, permissions; natural home for GSD profiles |
| Enhanced approval prompts | Use Cursor's `permission: "ask"` with rich context (why this command, what it changes) | MEDIUM | Better DX than binary approve/reject; explain GSD orchestration decisions |
| `/sandbox` awareness | Detect Cursor's sandbox mode state and adjust GSD behavior | LOW | When sandbox off, GSD can be more aggressive; when on, explain network/file operations |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but create problems.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Cursor IDE integration | "Why not add GSD to the editor UI?" | Cursor IDE and CLI are separate products; IDE has different context model, chat interface, and tool availability. Integration would fragment experience. | Keep GSD CLI-native. Cursor's IDE users already have Agent modes (Cmd+K, Chat). CLI is the natural home for orchestrated workflows. |
| Custom MCP server for GSD | "Expose GSD as MCP tools so other agents can use it" | GSD is an orchestration framework, not a tool. Breaking orchestrators into MCP tools loses the cohesive workflow. MCP tools are atomic (read_file, search_code); GSD commands are multi-step processes. | Document GSD architecture so users understand the orchestration model. If specific utilities (like state readers) are valuable standalone, extract those as MCP tools separately. |
| Cursor Tab code generation | "Let Tab autocomplete generate GSD plans" | Tab is for inline completions (autocomplete, small edits). GSD plans are strategic documents requiring research and verification. Tab's context window is limited; can't hold PROJECT.md + REQUIREMENTS.md + research. | Use Agent mode (`agent` command) for GSD workflows. Tab and Agent serve different purposes. |
| Automatic Cursor settings sync | "Auto-update my Cursor settings when GSD installs" | Cursor's settings control core behaviors (Vim mode, permissions, network). Modifying user settings without explicit consent is hostile. Settings precedence (enterprise → team → project → user) means GSD can't reliably control behavior. | Provide optional templates users can merge. Document recommended settings (permissions, attribution) in installation guide. Never modify settings files directly. |
| Cursor-specific command syntax | "Use Cursor's native command format instead of GSD conventions" | GSD's `/gsd:` prefix is established across Claude Code, OpenCode, Gemini. Changing syntax for Cursor fragments the cross-platform experience. Users switching between tools need consistent muscle memory. | Keep `/gsd:` prefix. Cursor's `/` command system supports namespaced commands naturally. |

## Feature Dependencies

```
Basic CLI Support
    └──requires──> Custom Commands (.cursor/commands/*.md)
    └──requires──> MCP Compatibility (no conflicts)
    └──requires──> Rules System Awareness (coexistence)

Hook Integration
    └──requires──> Basic CLI Support
    └──enhances──> Session Management (state persistence)
    └──enhances──> Progress Tracking (lifecycle hooks)

Advanced Cursor Features
    └──requires──> Hook Integration
    └──requires──> Basic CLI Support
    ├──> Cloud Agent Handoff
    ├──> Team Command Distribution
    ├──> Cursor Tab Protection
    └──> Enhanced Approval Prompts

CI/CD Integration
    └──requires──> Non-interactive Mode Support
    └──requires──> Basic CLI Support
    └──conflicts──> Interactive Approval Prompts
```

### Dependency Notes

- **Basic CLI Support is foundational**: All Cursor-specific features build on command system compatibility
- **Hook Integration enhances state management**: Cursor's hooks provide richer lifecycle control than Claude Code; optional but high value
- **Cloud Agent Handoff requires async design**: Long-running tasks must be resumable; impacts executor architecture
- **CI/CD conflicts with interactive features**: Non-interactive mode must bypass all approval prompts; requires `--auto` flag support

## MVP Definition

### Launch With (v1.0)

Minimum viable Cursor integration — what's needed to validate adoption.

- [x] Custom slash commands in `.cursor/commands/gsd/` — **Essential for discoverability**
  - Convert existing Claude Code `.md` commands to Cursor format (already compatible)
  - Verify `/gsd:` commands appear in Cursor's autocomplete
  - Test command invocation with parameters (`/gsd:execute-phase 1`)

- [x] Basic hooks for state tracking — **Essential for reliability**
  - `sessionStart` hook to inject GSD context (PROJECT.md awareness)
  - `sessionEnd` hook to persist state changes
  - `stop` hook to trigger progress checks after agent completion
  - Hook installation via `npx get-shit-done-cc --cursor`

- [x] MCP and rules coexistence — **Essential for compatibility**
  - Verify GSD doesn't conflict with user's existing `mcp.json`
  - Test with `.cursor/rules/` and `AGENTS.md`/`CLAUDE.md` files
  - Ensure GSD rules don't override user's project rules

- [x] Installation parity — **Essential for adoption**
  - `npx get-shit-done-cc --cursor --global` installs to `~/.cursor/`
  - `npx get-shit-done-cc --cursor --local` installs to `.cursor/`
  - Installer detects Cursor and offers it as runtime option
  - Post-install verification: `/gsd:help` command works

### Add After Validation (v1.x)

Features to add once core integration proves stable.

- [ ] **Cursor Tab protection hooks** — Prevent Tab from modifying `.planning/` state files
  - Trigger: Users report Tab suggestions corrupting GSD state
  - Implementation: `beforeTabFileRead` denies `.planning/**` paths
  - Benefit: Protects state integrity without user intervention

- [ ] **Enhanced approval prompts** — Rich context in permission requests
  - Trigger: Users confused why GSD spawns subagents
  - Implementation: Hook `beforeShellExecution` to explain GSD orchestration steps
  - Benefit: Better understanding of multi-agent workflows

- [ ] **Cursor settings templates** — Optional config snippets for `.cursor/cli-config.json`
  - Trigger: Support requests about permissions and attribution
  - Implementation: Installer offers to append recommended settings
  - Benefit: Faster setup for new users

- [ ] **Non-interactive CI mode** — Full automation for GitHub Actions / CI pipelines
  - Trigger: Users want GSD in CI but manual approvals block
  - Implementation: `--auto` flag skips all prompts; requires explicit opt-in
  - Benefit: Enables automated testing and deployment workflows

### Future Consideration (v2.0+)

Features to defer until product-market fit is established.

- [ ] **Cloud Agent handoff** — Push long-running executions to Cursor's cloud
  - Why defer: Complex async architecture; unclear user demand
  - Revisit when: Users explicitly request background execution
  - Required: Resume state design, cloud storage integration

- [ ] **Team command distribution** — Centralized GSD updates via Cursor Dashboard
  - Why defer: Enterprise-only; small initial user base
  - Revisit when: 10+ enterprise teams using GSD on Cursor
  - Required: Cursor Team/Enterprise plan, dashboard API access

- [ ] **Native progress statusline** — Inline phase progress in CLI output
  - Why defer: Requires Cursor CLI API access (may not exist)
  - Revisit when: Cursor documents statusline/metadata API
  - Required: Cursor version detection, format compatibility

- [ ] **Cursor-specific analytics** — Track usage patterns unique to Cursor
  - Why defer: No differentiation need yet; analytics should be cross-platform
  - Revisit when: Cursor users show different behavior patterns than Claude Code users
  - Required: Privacy-preserving telemetry, opt-in consent

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Custom slash commands | HIGH | LOW | P1 |
| Basic hooks (session/stop) | HIGH | MEDIUM | P1 |
| MCP/rules coexistence | HIGH | LOW | P1 |
| Installation parity | HIGH | LOW | P1 |
| Cursor Tab protection | MEDIUM | MEDIUM | P2 |
| Enhanced approval prompts | MEDIUM | MEDIUM | P2 |
| Settings templates | MEDIUM | LOW | P2 |
| Non-interactive CI mode | HIGH | MEDIUM | P2 |
| Cloud Agent handoff | MEDIUM | HIGH | P3 |
| Team distribution | LOW | HIGH | P3 |
| Native statusline | LOW | HIGH | P3 |
| Cursor-specific analytics | LOW | MEDIUM | P3 |

**Priority key:**
- P1: Must have for launch (v1.0)
- P2: Should have, add when stable (v1.x)
- P3: Nice to have, future consideration (v2.0+)

## Competitor Feature Analysis

| Feature | Claude Code (GSD Origin) | Cursor CLI (Target) | Our Approach |
|---------|--------------------------|---------------------|--------------|
| Custom commands | `.claude/commands/*.md` with YAML frontmatter | `.cursor/commands/*.md` with YAML frontmatter | Direct port; format is compatible |
| Hooks | `.claude/hooks.json` with command/prompt hooks | `.cursor/hooks.json` with richer event set | Leverage Cursor's additional hooks (preCompact, afterAgentThought) |
| Rules system | `.claude/rules/` + `AGENTS.md`/`CLAUDE.md` | `.cursor/rules/` + `AGENTS.md`/`CLAUDE.md` | Identical; no changes needed |
| MCP support | `mcp.json` auto-loaded | `mcp.json` auto-loaded, same precedence | Verify no conflicts; document compatibility |
| Session persistence | Context resets on every command | Conversation history + `/resume` | Use Cursor's native resume; GSD state files supplement |
| Non-interactive mode | `claude --print` | `agent -p` + `--output-format` | Support both syntaxes; detect runtime |
| Permissions | `settings.json` permissions.allow/deny | `cli-config.json` permissions.allow/deny | Document both; installer detects config location |
| Cloud execution | Not available | `&` prefix for Cloud Agent handoff | Future integration; requires async architecture |
| Team distribution | Manual install or MDM | Cursor Dashboard (Enterprise) | Leverage when available; fallback to installer |

## Technical Implementation Notes

### Command Format Compatibility

Both Claude Code and Cursor use the same Markdown format with YAML frontmatter:

```markdown
---
name: gsd:command-name
description: Command description
allowed-tools:
  - Read
  - Bash
---
<objective>
Command prompt content
</objective>
```

**Implication:** Existing GSD commands port to Cursor without modification. Installation is primarily a file copy operation.

### Hook Event Mapping

Cursor provides hooks that Claude Code doesn't:

| Cursor Hook | Claude Code Equivalent | GSD Use Case |
|-------------|------------------------|--------------|
| `preCompact` | Not available | Log when context compression happens; useful for debugging orchestration |
| `afterAgentThought` | Not available | Track reasoning quality; future analytics feature |
| `beforeTabFileRead` | Not available | Protect `.planning/` from Tab modifications |
| `afterTabFileEdit` | Not available | Detect unexpected state changes from Tab |
| `beforeMCPExecution` | `PreToolUse` (generic) | Control which MCP servers GSD can use |

**Implication:** Cursor hooks offer richer control. Initial implementation uses Claude Code-compatible hooks (`sessionStart`, `sessionEnd`, `stop`); later versions can leverage Cursor-specific events.

### Third-Party Hooks Compatibility

Cursor supports loading hooks from `.claude/settings.json` (Third-party skills feature). GSD's existing Claude Code hooks can be loaded in Cursor without modification.

**Implication:** Users can run GSD with Claude Code hooks on Cursor during migration. Provides smooth upgrade path.

### Configuration Precedence

Both platforms follow similar precedence:

**Claude Code:** Global → Project → Project Local
**Cursor:** Enterprise → Team → Project → User

**Implication:** GSD's project-scoped configs (`.planning/config.json`) work identically. Global configs need different paths (`~/.claude/` vs `~/.cursor/`).

### Runtime Detection Strategy

GSD needs to detect which runtime it's running in to adapt behavior:

1. Check for Cursor-specific environment variables (`CURSOR_PROJECT_DIR`, `CURSOR_VERSION`)
2. Fall back to Claude Code detection (`CLAUDE_PROJECT_DIR`)
3. Infer from command being executed (Cursor CLI uses `agent` binary)

**Implication:** Detection logic in orchestrators and hooks. Low complexity, high reliability.

## Sources

**Cursor Documentation (HIGH confidence):**
- [Cursor CLI Overview](https://cursor.com/docs/cli/overview) — Interactive/non-interactive modes, agent modes, session management
- [Slash Commands Reference](https://cursor.com/docs/cli/reference/slash-commands) — Built-in commands, model switching, MCP management
- [Hooks System](https://cursor.com/docs/agent/hooks.md) — Hook events, configuration, execution model
- [Third-Party Hooks](https://cursor.com/docs/agent/third-party-hooks.md) — Claude Code compatibility layer
- [Custom Commands](https://cursor.com/docs/context/commands) — Command format, locations, team distribution
- [MCP Integration](https://cursor.com/docs/cli/mcp) — MCP command reference, auto-loading behavior
- [Configuration Reference](https://cursor.com/docs/cli/reference/configuration) — cli-config.json schema, permissions, attribution

**Cursor Changelog (MEDIUM confidence):**
- [Cursor CLI Jan 8, 2026](https://cursor.com/changelog/cli-jan-08-2026) — Recent `/rules`, `/commands`, `/mcp enable|disable` additions
- [Cursor Community Forum - CLI Announcement](https://forum.cursor.com/t/cursor-cli-jan-8-2026-new-commands-and-performance-improvement/148372) — Performance improvements, new commands

**Community Resources (LOW-MEDIUM confidence):**
- [Cursor Custom Commands Tutorial](https://dev.to/dev-tngsh/how-to-add-custom-command-shortcuts-in-cursor-1an) — Developer experience creating custom commands
- [GitHub: cursor-commands](https://github.com/hamzafer/cursor-commands) — Example custom command repository

---

*Feature research for: Cursor CLI Integration*
*Researched: 2026-02-09*
