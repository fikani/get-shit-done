# Architecture Research: Cursor CLI Integration

**Domain:** Native Cursor CLI integration for GSD workflow system
**Researched:** 2026-02-09
**Confidence:** HIGH

## Recommended Architecture

GSD's architecture should adapt from Claude Code's structure to Cursor CLI's extensibility model while preserving the core workflow system. The key insight: Cursor CLI provides native integration points (hooks, rules, commands) that eliminate the need for runtime detection, allowing a cleaner separation between orchestration and Cursor-specific features.

### System Overview

```
┌──────────────────────────────────────────────────────────────────┐
│                      CURSOR CLI LAYER                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │   Commands   │  │    Rules     │  │    Hooks     │           │
│  │ /gsd:* slash │  │ .cursor/     │  │ .cursor/     │           │
│  │   commands   │  │   rules/     │  │ hooks.json   │           │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘           │
│         │                 │                 │                    │
├─────────┴─────────────────┴─────────────────┴────────────────────┤
│                    GSD ORCHESTRATION LAYER                        │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │                     Workflows                               │  │
│  │  (new-project, plan-phase, execute-phase, etc.)            │  │
│  └────────────────────────────────────────────────────────────┘  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │    Agents    │  │  Templates   │  │  References  │           │
│  │  Specialized │  │  Structured  │  │   Patterns   │           │
│  │   prompts    │  │   outputs    │  │   & Guides   │           │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘           │
│         │                 │                 │                    │
├─────────┴─────────────────┴─────────────────┴────────────────────┤
│                      UTILITY LAYER                                │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │                    gsd-tools.js                             │  │
│  │  (config, state, git, models, phase ops, verification)     │  │
│  └────────────────────────────────────────────────────────────┘  │
├───────────────────────────────────────────────────────────────────┤
│                      DATA LAYER                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │  .planning/  │  │  .cursor/    │  │  get-shit-   │           │
│  │  PROJECT.md  │  │  hooks.json  │  │    done/     │           │
│  │  STATE.md    │  │  rules/      │  │  (runtime)   │           │
│  │  ROADMAP.md  │  │              │  │              │           │
│  └──────────────┘  └──────────────┘  └──────────────┘           │
└──────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Location |
|-----------|----------------|----------|
| **Commands** | Entry points for user workflows. Each command defines metadata (name, description, allowed tools) and delegates to workflows. | `.cursor/commands/gsd/*.md` |
| **Workflows** | Orchestration scripts that coordinate agents, manage state, handle user interaction. Pure markdown with XML/process tags. | `.claude/get-shit-done/workflows/*.md` |
| **Agents** | Specialized prompt templates for spawned subagents (Task tool). Each agent has clear role, tools, success criteria. | `.claude/agents/gsd-*.md` |
| **Hooks** | Lifecycle automation (session start checks, status line, commit tracking). JSON config + Node.js scripts. | `.cursor/hooks.json`, `.claude/hooks/*.js` |
| **Rules** | Context injection for different file types or project areas. Markdown files auto-loaded by Cursor. | `.cursor/rules/*.md` |
| **Templates** | Structured output formats (PLAN.md, SUMMARY.md, etc.). Used by workflows to ensure consistency. | `.claude/get-shit-done/templates/*.md` |
| **gsd-tools.js** | Centralized CLI for state/config/git/verification operations. Eliminates inline bash repetition. | `.claude/get-shit-done/bin/gsd-tools.js` |
| **Planning Docs** | Project memory (.planning/) — PROJECT.md, ROADMAP.md, STATE.md, phase plans/summaries. | `.planning/**/*.md` |

## Recommended Project Structure

```
.cursor/
├── commands/
│   └── gsd/
│       ├── new-project.md        # /gsd:new-project
│       ├── plan-phase.md         # /gsd:plan-phase
│       ├── execute-phase.md      # /gsd:execute-phase
│       └── [30+ commands]        # Each is a slash command
├── hooks.json                    # Lifecycle hooks config
└── rules/                        # Context rules (future)
    ├── planning.md               # Rules for .planning/ files
    └── workflow.md               # Rules during GSD workflows

.claude/
├── agents/
│   ├── gsd-planner.md           # Creates execution plans
│   ├── gsd-executor.md          # Implements tasks
│   ├── gsd-researcher.md        # Investigates domains
│   ├── gsd-verifier.md          # Checks deliverables
│   └── [11 total agents]        # Specialized prompts
├── hooks/                        # Hook implementations
│   ├── gsd-check-update.js      # Session start: version check
│   └── gsd-statusline.js        # Status line: phase progress
├── get-shit-done/
│   ├── bin/
│   │   └── gsd-tools.js         # Central utility CLI
│   ├── workflows/
│   │   ├── new-project.md       # Full workflow logic
│   │   ├── plan-phase.md        # Research → plan → verify
│   │   ├── execute-phase.md     # Parallel execution
│   │   └── [20+ workflows]      # Step-by-step orchestration
│   ├── templates/
│   │   ├── project.md           # PROJECT.md template
│   │   ├── roadmap.md           # ROADMAP.md template
│   │   ├── phase-prompt.md      # Executor prompt template
│   │   └── [research, plans]    # Structured outputs
│   └── references/
│       ├── questioning.md       # Deep questioning techniques
│       ├── model-profiles.md    # Quality/balanced/budget
│       └── [patterns]           # Reusable patterns
└── settings.json                 # SessionStart hook registration

.planning/
├── config.json                   # User preferences (mode, depth, model)
├── PROJECT.md                    # Project vision, always loaded
├── REQUIREMENTS.md               # Scoped v1/v2 requirements
├── ROADMAP.md                    # Phase structure
├── STATE.md                      # Current position, decisions
├── research/                     # Domain research outputs
│   ├── SUMMARY.md
│   ├── STACK.md
│   ├── FEATURES.md
│   ├── ARCHITECTURE.md
│   └── PITFALLS.md
├── codebase/                     # Brownfield mapping (optional)
│   ├── STACK.md
│   ├── ARCHITECTURE.md
│   └── [conventions, concerns]
├── 01-foundation/                # Phase directories
│   ├── 01-01-PLAN.md
│   ├── 01-01-SUMMARY.md
│   ├── 01-02-PLAN.md
│   └── 01-02-SUMMARY.md
└── todos/                        # Captured ideas
    └── pending/
```

### Structure Rationale

- **`.cursor/` vs `.claude/`**: Cursor-specific integrations (commands, hooks, rules) live in `.cursor/`. Core GSD system (agents, workflows, templates) stays in `.claude/` for cross-runtime compatibility.
- **Separation of concerns**: Commands are thin entry points. Workflows contain orchestration logic. Agents are reusable prompts. Tools handle low-level operations.
- **Data isolation**: `.planning/` is pure project data. `.claude/get-shit-done/` is runtime system. `.cursor/` is integration layer.
- **Atomic structure**: Each command is a file. Each workflow is a file. Each agent is a file. Enables parallel development, testing, version control.

## Architectural Patterns

### Pattern 1: Command → Workflow → Agent

**What:** Commands delegate to workflows which spawn agents. Clear separation of entry point, orchestration, and specialized work.

**When to use:** Always. Every user-facing command follows this pattern.

**Trade-offs:**
- **Pro:** Clear boundaries, testable components, parallel agent execution
- **Con:** More files, indirection between layers

**Example:**
```markdown
# .cursor/commands/gsd/plan-phase.md
---
name: gsd:plan-phase
description: Research and plan a phase
allowed-tools: [Read, Bash, Write, Task]
---
<process>
Execute workflow: @./.claude/get-shit-done/workflows/plan-phase.md
</process>

# .claude/get-shit-done/workflows/plan-phase.md
<process>
1. Load context via gsd-tools.js init plan-phase
2. Spawn gsd-phase-researcher if workflow.research=true
3. Spawn gsd-planner with research + requirements
4. Spawn gsd-plan-checker if workflow.plan_check=true
5. Commit plans
</process>

# .claude/agents/gsd-planner.md
<role>
Create atomic execution plans from requirements.
</role>
<tools>Read, Write</tools>
<output>.planning/{phase}/{plan}-PLAN.md</output>
```

### Pattern 2: Init Commands for Context Injection

**What:** `gsd-tools.js init <workflow>` returns JSON with all context needed for that workflow (config, state, models, paths).

**When to use:** At the start of every workflow. Replaces scattered bash commands for loading config/state.

**Trade-offs:**
- **Pro:** Single source of truth, consistent data access, easier to test
- **Con:** Requires parsing JSON in workflows (but Cursor handles this well)

**Example:**
```bash
# Instead of:
cat .planning/config.json
cat .planning/STATE.md
git rev-parse HEAD
# ... 10+ lines of bash

# Use:
INIT=$(node ./.claude/get-shit-done/bin/gsd-tools.js init plan-phase 1)
# Returns: { phase_dir, current_phase, researcher_model, planner_model, etc. }
```

### Pattern 3: Hooks for Lifecycle Automation

**What:** Use Cursor's native hook system for automation that should happen at specific lifecycle points (session start, file edits, commits).

**When to use:**
- Session start: Version checks, environment validation
- Session end: Cleanup, metrics
- After file edit: Formatting, linting
- After shell execution: Commit tracking

**Trade-offs:**
- **Pro:** Native Cursor integration, runs automatically, no polling
- **Con:** Cursor-specific, won't work in Claude Code without .claude/settings.json compatibility

**Example:**
```json
{
  "hooks": {
    "SessionStart": [{
      "hooks": [{
        "type": "command",
        "command": "node .claude/hooks/gsd-check-update.js"
      }]
    }]
  }
}
```

### Pattern 4: Parallel Agent Execution

**What:** Spawn multiple Task agents simultaneously for independent work. Orchestrator waits for all, aggregates results.

**When to use:** Research (4 parallel dimensions), execution (independent plans), codebase mapping (5 parallel analyzers).

**Trade-offs:**
- **Pro:** Massive speed improvement, fresh context per agent
- **Con:** Higher token cost, requires careful dependency analysis

**Example:**
```markdown
Spawn 4 researchers in parallel:
- Task(gsd-project-researcher, model=opus, description="Stack research")
- Task(gsd-project-researcher, model=opus, description="Features research")
- Task(gsd-project-researcher, model=opus, description="Architecture research")
- Task(gsd-project-researcher, model=opus, description="Pitfalls research")

Wait for all → aggregate results → commit
```

## Data Flow

### Request Flow: User Command → Completion

```
User: /gsd:execute-phase 1
    ↓
.cursor/commands/gsd/execute-phase.md (validates, delegates)
    ↓
.claude/get-shit-done/workflows/execute-phase.md (orchestrates)
    ↓
gsd-tools.js init execute-phase 1 (loads context)
    ↓
gsd-tools.js phase-plan-index 1 (groups plans into waves)
    ↓
For each wave:
    Spawn gsd-executor agents in parallel
    Each reads PLAN.md → implements → writes SUMMARY.md
    ↓
    gsd-tools.js commit "feat(01-01): [task]" --files [changed]
    ↓
Spawn gsd-verifier (checks phase goals met)
    ↓
Update STATE.md (phase complete, next phase)
    ↓
Display summary + next steps
```

### State Management Flow

```
.planning/config.json (preferences)
    ↓ (read once at workflow start)
gsd-tools.js state load
    ↓ (returns combined context)
Workflow logic
    ↓ (updates as needed)
gsd-tools.js state update <field> <value>
    ↓ (atomic writes)
.planning/STATE.md (persisted state)
```

### Agent Context Flow

```
Orchestrator (main context)
    ↓ (spawns with focused context)
Task(agent_type, model, description, prompt)
    ↓ (agent runs in fresh 200k context)
Agent reads specific files via @references
    ↓
Agent writes output files
    ↓ (returns structured result)
Orchestrator aggregates results
    ↓
Orchestrator commits all outputs
```

### Configuration Resolution

```
User preference (.planning/config.json: model_profile="balanced")
    ↓
gsd-tools.js resolve-model gsd-planner
    ↓ (looks up profile)
MODEL_PROFILES['gsd-planner']['balanced'] → 'opus'
    ↓
Task(model="opus", ...)
```

## Integration Points with Cursor

### Commands (.cursor/commands/)

Cursor's slash command system provides the entry point for all GSD workflows. Each command is a markdown file with frontmatter defining metadata and body defining execution.

**Format:**
```markdown
---
name: gsd:command-name
description: What this command does
argument-hint: "[optional-args]"
allowed-tools: [Read, Write, Bash, Task]
---
<objective>
What this command achieves
</objective>

<process>
Delegate to workflow: @./.claude/get-shit-done/workflows/command-name.md
</process>
```

**Integration:**
- Cursor reads all `.md` files in `.cursor/commands/gsd/`
- Frontmatter `name` becomes `/gsd:command-name`
- `allowed-tools` restricts what the command can do
- Body markdown is the prompt template

**Build order:** Commands first (thin entry points), then workflows (orchestration logic).

### Hooks (.cursor/hooks.json)

Cursor's hook system enables automation at specific lifecycle points. GSD uses hooks for non-interactive automation that shouldn't block workflows.

**Current hooks:**
- **SessionStart**: Version check, environment validation
- **StatusLine**: Display current phase progress (future)

**Potential future hooks:**
- **afterFileEdit**: Auto-format generated code
- **beforeShellExecution**: Prevent dangerous commands
- **stop**: Collect execution metrics

**Integration:**
- `.cursor/hooks.json` maps hook events to scripts
- Scripts are Node.js processes that receive JSON stdin, return JSON stdout
- Exit code 0 = success, 2 = block action, other = fail-open

**Build order:** Hooks after core workflows work (they're optional automation).

### Rules (.cursor/rules/)

Cursor's rules system auto-injects context based on file types or project areas. GSD doesn't currently use rules but should for context optimization.

**Proposed rules:**
- **planning.md**: Loaded when editing `.planning/` files (explains structure, requirements format)
- **workflow.md**: Loaded during GSD command execution (explains patterns, quality gates)
- **phase-execution.md**: Loaded during `/gsd:execute-phase` (explains plan structure, verification)

**Integration:**
- Rules are markdown files in `.cursor/rules/`
- Cursor auto-loads based on file pattern matching
- AGENTS.md/CLAUDE.md at project root also loaded as rules

**Build order:** Rules are last (optimization after core works).

### StatusLine (.cursor/ - future)

Cursor CLI supports a `statusLine` configuration for displaying dynamic information. GSD can show current phase progress.

**Proposed implementation:**
```json
{
  "statusLine": {
    "type": "command",
    "command": "node .claude/hooks/gsd-statusline.js"
  }
}
```

**Output format:**
```
Phase 2/5 | 3/8 plans ✓ | Next: 01-04-create-api
```

**Build order:** After core workflows stable (nice-to-have feature).

## Cursor-Specific Capabilities

### Native Slash Commands

Cursor CLI provides native slash command registration. Commands appear in autocomplete, have argument hints, support flags.

**Advantages over Claude Code:**
- Native `/gsd:*` namespace (no prefix collision)
- Argument validation via `argument-hint`
- Flag parsing (`--auto`, `--skip-research`)
- Cleaner UX (no need for "type /gsd:help for commands")

### Hook System Integration

Cursor's hook system is more powerful than Claude Code's:
- **Fail-closed for sensitive hooks** (beforeReadFile, beforeMCPExecution)
- **Structured JSON I/O** (no parsing stdout strings)
- **Multiple hooks per event** (array of hook definitions)
- **Prompt-based hooks** (LLM-evaluated policies)

**Use cases:**
- Block reading `.env` files during codebase mapping
- Enforce code formatting after AI edits
- Collect telemetry for debugging
- Prevent accidental destructive commands

### Rules for Context Injection

Cursor's rules system is more flexible than Claude Code's:
- **File pattern matching** (apply different rules to different files)
- **Auto-loading** (no manual @ references needed)
- **Priority system** (project > user > global)
- **AGENTS.md/CLAUDE.md compatibility** (reads project root files)

**Use cases:**
- Inject codebase conventions when editing source files
- Load phase context when viewing PLAN.md files
- Surface common pitfalls when creating tests

### MCP Integration

Cursor CLI auto-detects and loads MCP servers from `mcp.json`. GSD workflows can leverage MCP tools without special configuration.

**Potential integrations:**
- **Linear/Jira MCP**: Sync requirements to issue tracker
- **Sentry MCP**: Pull error data during debugging
- **Slack MCP**: Notify team on milestone completion
- **Database MCP**: Verify schema matches plans

## Build Order Implications

Based on architectural dependencies:

### Phase 1: Core Cursor Integration (Week 1-2)
**Goal:** GSD commands work in Cursor CLI

1. **Migrate commands to .cursor/commands/gsd/**
   - Copy existing `.claude/commands/gsd/*.md` to `.cursor/commands/gsd/`
   - Update frontmatter format for Cursor (name, allowed-tools)
   - Test each command loads and executes

2. **Hook migration**
   - Create `.cursor/hooks.json` with SessionStart hook
   - Migrate `.claude/hooks/gsd-check-update.js` to work with Cursor format
   - Test session start automation

3. **Installer updates**
   - Update `install.js` to detect Cursor CLI (check for `cursor` binary)
   - Add `.cursor/` install path alongside `.claude/`
   - Handle both runtimes (Cursor + Claude Code compatibility)

**Deliverable:** `/gsd:*` commands work in Cursor CLI, session start hook runs

### Phase 2: Cursor-Native Features (Week 3)
**Goal:** Leverage Cursor-specific capabilities

4. **Enhanced hooks**
   - Add afterFileEdit hook for formatting
   - Add beforeShellExecution for dangerous command protection
   - Add stop hook for execution metrics

5. **StatusLine integration**
   - Implement `gsd-statusline.js` to show current phase
   - Add to `.cursor/hooks.json`
   - Test real-time updates during execution

6. **Argument parsing**
   - Update commands to use Cursor's argument-hint system
   - Add flag support (--auto, --skip-research, --force)
   - Update workflows to parse flags correctly

**Deliverable:** Real-time status, lifecycle automation, cleaner argument handling

### Phase 3: Rules System (Week 4)
**Goal:** Auto-inject context based on file patterns

7. **Planning rules**
   - Create `.cursor/rules/planning.md` (explains .planning/ structure)
   - Create `.cursor/rules/workflow.md` (explains GSD patterns)
   - Test context injection during command execution

8. **Codebase rules**
   - Create `.cursor/rules/conventions.md` (from codebase mapping)
   - Auto-load during file edits
   - Test reduces need for @ references

9. **AGENTS.md compatibility**
   - Create project root `AGENTS.md` with GSD context
   - Verify Cursor auto-loads it
   - Document best practices

**Deliverable:** Context auto-injected, less manual @ references needed

### Phase 4: Documentation (Week 5)
**Goal:** Users can migrate existing projects

10. **Migration guide**
    - Document Cursor-specific features
    - Provide migration checklist
    - Create troubleshooting guide

11. **Architecture docs**
    - Document component boundaries
    - Explain data flow
    - Surface design decisions

**Deliverable:** Clear path from Claude Code to Cursor CLI

### Dependencies
- Phase 1 blocks everything (core integration must work first)
- Phase 2 and 3 can run in parallel (independent features)
- Phase 4 requires 1-3 complete (document what exists)

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| 1-10 users | Current architecture sufficient. Single gsd-tools.js, local config, no centralization needed. |
| 10-100 users | Add telemetry hook to aggregate usage patterns. Consider centralized model profile defaults. Rules become more valuable (shared conventions). |
| 100+ users | Need workspace management (multi-project GSD). Centralized updates (auto-pull latest workflows). Team-scoped config (enterprise defaults). |

### Scaling Priorities

1. **First bottleneck:** Model token costs (parallel agents expensive at scale)
   - **Fix:** Add budget profile guardrails, usage tracking hooks, wave size limits

2. **Second bottleneck:** Context pollution from large codebases
   - **Fix:** Enhanced rules system (more targeted context), codebase indexing (summary instead of full read)

3. **Third bottleneck:** Workflow customization conflicts (teams want different defaults)
   - **Fix:** Layered config (global → team → project → user), workflow profiles (enterprise vs startup)

## Anti-Patterns

### Anti-Pattern 1: Inline Bash in Workflows

**What people do:** Copy-paste bash snippets for config parsing, state updates, git commits into every workflow.

**Why it's wrong:**
- Duplication across 20+ workflows
- Hard to test
- Inconsistent behavior
- Fragile string parsing

**Do this instead:** Use `gsd-tools.js` commands. Centralized, tested, consistent.

```markdown
<!-- Bad -->
CONFIG=$(cat .planning/config.json | jq -r '.model_profile')
PHASE=$(cat .planning/STATE.md | grep "current_phase" | cut -d: -f2)

<!-- Good -->
INIT=$(node gsd-tools.js init plan-phase 1)
# Returns JSON with everything needed
```

### Anti-Pattern 2: Commands Contain Orchestration Logic

**What people do:** Put workflow logic in the command file (`.cursor/commands/`).

**Why it's wrong:**
- Commands should be thin entry points
- Logic in commands can't be reused
- Harder to test workflows independently
- Breaks separation of concerns

**Do this instead:** Commands delegate to workflows. One line: `@./.claude/get-shit-done/workflows/command-name.md`

```markdown
<!-- Bad: .cursor/commands/gsd/plan-phase.md -->
<process>
1. Load config
2. Spawn researcher
3. Create plans
4. Verify plans
5. Commit
</process>

<!-- Good: .cursor/commands/gsd/plan-phase.md -->
<process>
Execute workflow: @./.claude/get-shit-done/workflows/plan-phase.md
</process>
```

### Anti-Pattern 3: Agents Access State Directly

**What people do:** Agents read `.planning/config.json`, `.planning/STATE.md` directly.

**Why it's wrong:**
- Agents should be focused on their specific task
- State access couples agent to project structure
- Makes agents less reusable
- Orchestrator should own state management

**Do this instead:** Orchestrator loads state, passes relevant context to agents via prompt.

```markdown
<!-- Bad: Agent prompt -->
Read .planning/STATE.md to determine current phase.

<!-- Good: Orchestrator → Agent -->
Task(prompt="Current phase: 2. Last completed: Phase 1. ...")
```

### Anti-Pattern 4: Hooks That Block Workflows

**What people do:** Put heavy computation or user interaction in hooks.

**Why it's wrong:**
- Hooks should be fast (< 1 second)
- User-facing logic belongs in commands
- Blocking hooks create bad UX
- Hook failures should fail-open (except security hooks)

**Do this instead:** Hooks do lightweight automation. Commands handle user interaction.

```json
<!-- Bad: Heavy processing in hook -->
{
  "SessionStart": [{
    "command": "node .claude/hooks/analyze-entire-codebase.js"
  }]
}

<!-- Good: Quick check in hook, defer heavy work -->
{
  "SessionStart": [{
    "command": "node .claude/hooks/check-version.js"
  }]
}
```

### Anti-Pattern 5: Cursor-Specific Logic in Core Workflows

**What people do:** Embed Cursor CLI-specific features throughout workflows.

**Why it's wrong:**
- Breaks cross-runtime compatibility (Claude Code, OpenCode, Gemini)
- Harder to test workflows in isolation
- Creates vendor lock-in
- Violates separation of concerns

**Do this instead:** Keep workflows runtime-agnostic. Cursor-specific features in `.cursor/` layer only.

```markdown
<!-- Bad: Cursor-specific in workflow -->
Execute Cursor CLI hooks after commit

<!-- Good: Workflow commits, hook runs automatically -->
Commit files (Cursor hook system handles post-commit automation)
```

## Migration Path from Claude Code

GSD currently supports Claude Code with `.claude/` structure. Cursor CLI integration should be additive, not breaking.

### Compatibility Strategy

1. **Dual installation support**
   - Installer detects both `claude` and `cursor` binaries
   - Installs to both `.claude/` and `.cursor/` when both present
   - Shared core system (`.claude/get-shit-done/` common to both)

2. **Layered components**
   - **Shared:** `get-shit-done/` (workflows, agents, templates, references, tools)
   - **Claude Code:** `.claude/commands/`, `.claude/settings.json`
   - **Cursor CLI:** `.cursor/commands/`, `.cursor/hooks.json`, `.cursor/rules/`

3. **Runtime detection**
   - Commands check which runtime they're in (via env vars or process inspection)
   - Adapt behavior for runtime-specific features
   - Fallback to common denominator when unsure

### Migration Phases

**Phase 1: Additive (No Breaking Changes)**
- Add `.cursor/` support alongside `.claude/`
- Cursor users get enhanced features (rules, hooks)
- Claude Code users unaffected

**Phase 2: Cursor Enhancements**
- Leverage Cursor-specific capabilities where available
- Maintain Claude Code compatibility mode
- Document feature matrix (what works where)

**Phase 3: Cursor-First (Long-term)**
- Cursor CLI becomes primary platform
- Claude Code supported but not feature-complete
- Clear migration path for Claude Code users

## Sources

- [Cursor CLI Hooks Documentation](https://cursor.com/docs/agent/hooks.md) — Official Cursor hooks spec, hook events, JSON I/O format (HIGH confidence)
- [Cursor CLI Third-Party Hooks](https://cursor.com/docs/agent/third-party-hooks.md) — Claude Code compatibility, hook mapping (HIGH confidence)
- [Cursor CLI Using Agent](https://cursor.com/docs/agent/using.md) — Rules system, AGENTS.md, slash commands (HIGH confidence)
- [Cursor CLI Configuration](https://cursor.com/docs/reference/configuration.md) — Config file structure, permissions, model selection (HIGH confidence)
- [GSD README](README.md) — Current architecture, workflows, philosophy (HIGH confidence)
- [GSD new-project workflow](workflows/new-project.md) — Research spawning, orchestration patterns (HIGH confidence)
- [GSD gsd-tools.js](bin/gsd-tools.js) — Init commands, model resolution, state management (HIGH confidence)
- [GSD settings.json](.claude/settings.json) — Current hook structure (SessionStart) (HIGH confidence)

---
*Architecture research for: Cursor CLI integration for GSD*
*Researched: 2026-02-09*
