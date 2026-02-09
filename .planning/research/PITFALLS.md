# Pitfalls Research: Cursor CLI Integration

**Domain:** Multi-Runtime CLI Tool Integration
**Researched:** 2026-02-09
**Confidence:** HIGH

## Critical Pitfalls

### Pitfall 1: Hook Format Conversion Assumptions

**What goes wrong:**
Converting Claude Code hooks to Cursor format appears straightforward but breaks due to subtle structural differences. Teams assume simple field renaming (PreToolUse → preToolUse) is sufficient, missing nested matcher structure differences, tool name mappings (Bash→Shell, Edit→Write), and different working directory contexts (project root vs ~/.cursor/).

**Why it happens:**
Documentation shows similar JSON structures creating false confidence. The Claude Code format uses a nested structure with `matcher` objects containing `hooks` arrays, while Cursor uses a flatter structure with `matcher` as a sibling to `command`. Teams copy-paste and rename without testing execution paths.

**How to avoid:**
- Create conversion tests that verify hook execution, not just JSON validity
- Test working directory assumptions (`.cursor/hooks/` vs `./hooks/`)
- Validate tool name mappings with actual tool invocations
- Check that matchers work as regex patterns in both systems
- Verify exit code behavior (exit 2 blocks in both, but fail-open vs fail-closed differs)

**Warning signs:**
- Hooks validate as JSON but don't execute
- Scripts can't find files despite correct relative paths
- Tool matchers don't trigger when expected
- Different behavior in project vs user hook locations
- Hooks work in Claude Code but fail silently in Cursor

**Phase to address:**
Phase 1 (Hook Format Converter) - Build automated converter with validation tests, not manual documentation

**References:**
- cursor-cli-docs/hooks.md (lines 46-106): Project vs user hook path differences
- cursor-cli-docs/third-party-hooks.md (lines 76-88): Hook step mapping table
- cursor-cli-docs/third-party-hooks.md (lines 166-179): Tool name mapping

---

### Pitfall 2: Fail-Open vs Fail-Closed Inconsistency

**What goes wrong:**
Security-critical hooks (beforeReadFile, beforeMCPExecution) use fail-closed behavior (block on hook failure), while others use fail-open (allow on hook failure). Teams implement security policies assuming consistent behavior, creating exploitable gaps when hooks timeout or crash.

**Why it happens:**
Most hook examples show success paths without documenting failure modes. Teams test happy path scenarios where hooks execute successfully. When production hooks timeout under load or crash from malformed input, the security model silently degrades.

**How to avoid:**
- Document which hooks are fail-closed (beforeReadFile, beforeMCPExecution)
- Test hook failure scenarios: timeout, crash, invalid JSON, exit code ≠ 0,2
- For security-critical operations, prefer fail-closed hooks
- Add monitoring for hook execution failures
- Implement circuit breakers for hooks that timeout frequently

**Warning signs:**
- Security policies work in testing but fail under load
- Sensitive files accessed despite beforeReadFile hook configuration
- MCP tools execute when hooks time out
- No alerts when hooks fail to execute
- Different behavior between Cursor native and Claude Code hooks

**Phase to address:**
Phase 2 (Hook Validation Framework) - Validate converted hooks test both success and failure paths

**References:**
- cursor-cli-docs/hooks.md (lines 898-899): beforeMCPExecution fail-closed behavior
- cursor-cli-docs/hooks.md (lines 982-983): beforeReadFile fail-closed behavior
- cursor-cli-docs/hooks.md (lines 130-134): Exit code behavior documentation

---

### Pitfall 3: Attribution Handling in Converted Hooks

**What goes wrong:**
Git commit hooks that handle Co-Authored-By attribution work differently between Claude Code and Cursor. Claude Code expects hooks to add attribution; Cursor has built-in attribution that hooks can disable. Converting hooks naively causes double attribution or lost attribution depending on configuration interaction.

**Why it happens:**
Attribution configuration exists at two levels: CLI config (attribution.attributeCommitsToAgent) and hook implementation. Teams converting hooks carry over Claude Code's explicit attribution logic without checking if Cursor already handles it natively.

**How to avoid:**
- Check Cursor's attribution.attributeCommitsToAgent config before conversion
- Remove explicit attribution logic from Claude Code hooks
- Test commit messages with hooks enabled/disabled
- Document when hooks should defer to native attribution
- Verify PR attribution (attribution.attributePRsToAgent) behaves consistently

**Warning signs:**
- Duplicate "Co-authored-by: Cursor" and "Co-authored-by: Claude Sonnet 4.5" lines
- Attribution missing despite hook execution
- Different attribution between commits and PRs
- Attribution appears in local commits but not pushed commits
- Hooks that modify commit messages break attribution

**Phase to address:**
Phase 1 (Hook Format Converter) - Strip attribution logic during conversion, let native handling work

**References:**
- cursor-cli-docs/reference/configuration.md (lines 31-32): Attribution configuration options
- Project context: Co-Authored-By handling mentioned as risk area

---

### Pitfall 4: Path Reference Resolution in Cross-Runtime Hooks

**What goes wrong:**
File paths in hook commands resolve differently based on hook source (project, user, enterprise). Claude Code hooks run from project root with relative paths, but when converted to Cursor user hooks, those same relative paths fail because execution context is ~/.cursor/. Scripts reference .claude/ directories that don't exist in Cursor's expected locations.

**Why it happens:**
Path resolution depends on hook location, not hook content. Teams focus on converting JSON structure and miss that command: "./hooks/format.sh" means different things in .claude/settings.json versus ~/.cursor/hooks.json versus .cursor/hooks.json.

**How to avoid:**
- Convert project hooks (.claude/settings.json) → (.cursor/hooks.json) keeping paths
- Convert user hooks (~/.claude/settings.json) → (~/.cursor/hooks.json) updating paths
- Use absolute paths for shared scripts accessed from multiple hook locations
- Test hooks from their deployment location, not development location
- Check CURSOR_PROJECT_DIR environment variable availability

**Warning signs:**
- Hooks execute but fail with "file not found" errors
- Scripts work when run manually but fail from hooks
- Different behavior between project and user hook locations
- Paths work in Claude Code but break in Cursor
- Scripts can't find config files or data files

**Phase to address:**
Phase 1 (Hook Format Converter) - Context-aware path rewriting based on target hook location

**References:**
- cursor-cli-docs/hooks.md (lines 46-106): Path resolution differences by location
- cursor-cli-docs/hooks.md (lines 580-588): Working directory by hook source
- cursor-cli-docs/hooks.md (lines 1263-1274): Environment variables for path resolution
- [Five Considerations When Building Cross-Platform Tools](https://semgrep.dev/blog/2025/five-considerations-when-building-cross-platform-tools-for-windows-and-macos/)

---

### Pitfall 5: Tool Discovery vs Static Mapping

**What goes wrong:**
Teams implement static tool name mappings (Bash→Shell, Edit→Write) but Cursor's tool set evolves. New tools added to Cursor (Delete, LS, Grep variants) have no Claude Code equivalent. Matchers that worked in Claude Code fail to match Cursor tools, or incorrectly match tools they shouldn't.

**Why it happens:**
Tool name mapping is treated as a one-time conversion problem rather than an ongoing compatibility concern. Documentation shows current mappings but doesn't explain what happens when tools don't have equivalents or when new tools appear.

**How to avoid:**
- Implement tool discovery rather than hardcoded mappings
- Map tool capabilities (file access, shell execution) not tool names
- Log when matchers don't match expected tools
- Version mapping tables and warn about unmapped tools
- Provide escape hatch for manual tool mapping overrides

**Warning signs:**
- Hooks don't fire for new Cursor tools (Delete, LS)
- Security policies have gaps for unmapped tools
- Different match behavior between systems
- Matchers that worked stop working after Cursor updates
- Need to update converter after each Cursor release

**Phase to address:**
Phase 1 (Hook Format Converter) - Capability-based mapping with fallbacks and warnings

**References:**
- cursor-cli-docs/third-party-hooks.md (lines 166-179): Tool name mapping table
- cursor-cli-docs/hooks.md (lines 641-676): Matcher configuration by hook type
- cursor-cli-docs/hooks.md (lines 755-783): preToolUse with tool_name field
- [Tool Discovery Plugin Security Risks](https://www.promptfoo.dev/docs/red-team/plugins/tool-discovery/)

---

### Pitfall 6: Command Discovery and Loading Lifecycle

**What goes wrong:**
Custom commands in .cursor/commands/ aren't discovered or loaded in the expected order. Cursor loads configuration from multiple sources (enterprise → team → project → user → Claude Code) with complex priority rules. Commands defined in Claude Code format may be loaded but not discoverable via /commands, or override more specific Cursor commands unexpectedly.

**Why it happens:**
Command and rule loading happens at multiple lifecycle points (startup, project open, settings change) with different precedence. Teams assume commands work like hooks (simple override) when they actually merge across sources with conflict resolution.

**How to avoid:**
- Document command loading lifecycle and precedence
- Test command discovery after adding commands at each level
- Verify /commands shows all expected commands
- Check command shadowing (lower priority commands hidden by higher)
- Monitor for commands that load but aren't executable

**Warning signs:**
- /commands doesn't list all defined commands
- Commands work in Claude Code but not visible in Cursor
- Command behavior changes based on which config loads first
- Commands defined in multiple places conflict
- Need to restart Cursor for command changes

**Phase to address:**
Phase 3 (Command Discovery) - Research command loading lifecycle and precedence rules

**References:**
- cursor-cli-docs/reference/slash-commands.md (line 27): /commands for editing
- cursor-cli-docs/third-party-hooks.md (lines 26-37): Priority order for configuration
- [Common CLI Integration Mistakes](https://clig.dev/)

---

### Pitfall 7: Rules Loading Context and Timing

**What goes wrong:**
Rules in .cursor/rules/ load at different times than hooks, creating race conditions. Rules that reference project structure may load before project indexing completes. Claude Code rules that expect certain context available have different context in Cursor (different available files, different model context).

**Why it happens:**
Rules affect prompt engineering and model context, not runtime execution like hooks. Loading order matters for rule composition and override. Teams port rules without understanding when/how Cursor's model sees them versus Claude Code's model.

**How to avoid:**
- Test rules with different project states (fresh open, after indexing)
- Verify rule content appears in model context when expected
- Check rule file size limits and context window effects
- Test rule precedence across multiple loading sources
- Monitor for rules that reference unavailable context

**Warning signs:**
- Rules work inconsistently across sessions
- Different behavior on first open vs subsequent opens
- Rules reference files that exist but aren't in context
- Rule precedence doesn't match documentation
- Need to manually trigger rule reload with /rules

**Phase to address:**
Phase 3 (Rules Loading Research) - Understand rules loading lifecycle and context availability

**References:**
- cursor-cli-docs/reference/slash-commands.md (line 26): /rules for editing
- cursor-cli-docs/third-party-hooks.md (lines 26-37): Configuration priority order
- [Communication Barriers in Agent Systems](https://www.ruh.ai/blogs/ai-agent-protocols-2026-complete-guide)

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Hardcoded tool name mappings | Fast initial conversion | Breaks when tools evolve, requires maintenance per release | Prototype/MVP only, replace by Phase 2 |
| Manual hook conversion docs | No code to maintain | Users make mistakes, inconsistent conversions | Never - automate from Phase 1 |
| Ignore working directory differences | Simpler mental model | Hooks fail in production with cryptic errors | Never - core reliability requirement |
| Copy hook structure without testing failure modes | Works in happy path | Security policies silently fail under load | Never - security-critical |
| Skip attribution logic analysis | Faster conversion | Double or missing attribution in commits | Never - breaks commit history |
| Regex-based path rewriting | Simple implementation | Fails on edge cases (spaces, special chars) | Only with comprehensive test coverage |
| Static configuration files without versioning | Simple deployment | No upgrade path when format evolves | Only for experimental features |
| Synchronous hook execution without timeouts | Simple implementation | Hung processes block user | Never - always enforce timeouts |

## Integration Gotchas

Common mistakes when connecting to external services.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Claude Code settings.json | Assume same JSON structure means same behavior | Parse structure, validate with test execution |
| Cursor CLI config | Edit JSON manually without validation | Use conversion tool with schema validation |
| Git hooks | Mix agent hooks with pre-commit framework | Keep separate or delegate to agent hooks entirely |
| MCP servers | Assume hooks work same as tool matchers | Understand beforeMCPExecution vs preToolUse differences |
| File watchers | Poll .claude/ and .cursor/ for changes | Use native file watching APIs, respect config precedence |
| Terminal integration | Hard-code paths to Cursor executable | Use PATH resolution or ask user |
| Cross-platform scripts | Use bash-specific features | Test on Windows (Git Bash, WSL, PowerShell) |
| Rule composition | Concatenate all rules into one file | Respect loading order and precedence |

## Performance Traps

Patterns that work at small scale but fail as usage grows.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Synchronous hook execution | Cursor hangs during operations | Async hooks with timeouts, fail-fast | >3 hooks per event, >1s per hook |
| Loading all Claude Code configs on startup | Slow startup time | Lazy load, cache parsed configs | >10 projects with settings.json |
| Regex matching on full tool input | High CPU on large file operations | Match on tool_name first, then selective input matching | Files >100KB, complex regex |
| Logging every hook execution to disk | Disk I/O bottleneck | Async logging with buffer, structured logging | >100 hooks/minute |
| Converting paths on every hook call | CPU overhead | Convert once at load time, cache results | >50 hooks configured |
| Full path normalization | Expensive on network paths | Normalize only when comparing, cache results | Network drives, remote workspaces |
| Deep JSON schema validation | Validation overhead | Validate on load, trust at runtime | >20 hooks per event |
| Scanning .claude/ recursively for all settings | Slow project open | Use fixed locations, avoid recursive search | Deep directory trees, network mounts |

## Security Mistakes

Domain-specific security issues beyond general web security.

| Mistake | Risk | Prevention |
|---------|------|------------|
| Trusting Claude Code hooks without review | Malicious code execution from project hooks | Sandbox project hooks, require user approval for new hooks |
| Not validating hook script executability | Hooks fail silently or execute with wrong interpreter | Check file permissions and shebang during conversion |
| Exposing hook input to untrusted scripts | Sensitive context (file contents, prompts) leaked | Document what data hooks receive, warn users |
| Fail-open for security hooks | Security policies bypassed on hook failure | Use fail-closed hooks for security-critical operations |
| No timeout on external hook scripts | Malicious hooks cause denial of service | Enforce timeouts, kill hung processes |
| Path traversal in converted hook paths | Hooks access files outside project | Validate paths are within expected boundaries |
| Executing hooks with full user permissions | Privilege escalation via malicious hooks | Consider sandboxing or permission reduction |
| No audit log for hook execution | No visibility into what hooks did | Log hook invocations with input/output/result |

## UX Pitfalls

Common user experience mistakes in this domain.

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Silent hook conversion failures | Users don't know conversion failed, unexpected behavior | Show conversion status, validate before save |
| Cryptic error messages from hooks | Users can't debug hook failures | Capture stderr, show user-friendly error with original |
| No preview of converted hooks | Users can't verify conversion correctness | Show side-by-side diff of original vs converted |
| Requiring manual path updates | Users must edit converted JSON | Auto-detect and update paths based on target location |
| No warning about unmapped tools | Security policies have silent gaps | Warn about tools that don't map, suggest alternatives |
| Asking users to choose fail-open vs fail-closed | Most users don't understand implications | Use safe defaults (fail-closed for security), advanced settings for override |
| No indication which hooks are active | Users don't know which system's hooks are running | Status indicator showing active hook sources |
| Breaking changes without migration path | Users' hooks stop working after updates | Version hooks, provide automated migration |

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **Hook Conversion:** JSON validates and parses — verify hooks actually execute and can find scripts
- [ ] **Path Updates:** Relative paths converted — verify from target deployment location, not dev machine
- [ ] **Tool Mapping:** Static mapping table exists — verify unmapped tools are logged and handled
- [ ] **Attribution Logic:** Converter processes Co-Authored-By — verify no double attribution, respects native config
- [ ] **Failure Modes:** Happy path tests pass — verify timeout, crash, invalid JSON, exit code 2 scenarios
- [ ] **Cross-Platform:** Works on developer's Mac — verify Windows paths, Git Bash vs PowerShell, WSL
- [ ] **Security Hooks:** Fail-closed hooks block on deny — verify they also block on hook failure
- [ ] **Working Directory:** Scripts execute — verify from user hooks (~/.cursor/), project hooks (.cursor/), enterprise hooks
- [ ] **Matcher Patterns:** Matchers trigger for expected tools — verify regex escaping, tool name variants
- [ ] **Configuration Precedence:** Hooks load in expected order — verify enterprise > team > project > user > Claude Code
- [ ] **Command Discovery:** Commands exist in config — verify /commands shows them, they execute when called
- [ ] **Rules Context:** Rules load without errors — verify content reaches model context at right time

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Broken hook paths | LOW | Use absolute paths or CURSOR_PROJECT_DIR env var to fix |
| Double attribution | LOW | Add post-processing hook to deduplicate Co-Authored-By lines |
| Fail-open security gap | MEDIUM | Re-convert with fail-closed enforcement, audit past operations |
| Tool mapping outdated | MEDIUM | Update mapping table, re-convert hooks, test new tools |
| Hooks not discovered | LOW | Move from .claude/ to .cursor/, update paths, restart Cursor |
| Shadowed commands | LOW | Rename commands to avoid conflicts, check precedence order |
| Hook timeouts | HIGH | Profile hook performance, optimize or disable slow hooks |
| Malicious hook executed | HIGH | Audit hook execution logs, review git history, restore from backup |
| Corrupted config | LOW | Cursor creates .bad backup, restore previous version |
| Cross-platform failure | MEDIUM | Test on target platform, use Node.js path module for portability |

## Pitfall-to-Phase Mapping

How roadmap phases should address these pitfalls.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Hook format conversion assumptions | Phase 1: Hook Format Converter | Test suite executes hooks and validates outputs |
| Fail-open vs fail-closed inconsistency | Phase 2: Hook Validation | Failure mode test suite covers timeout/crash/invalid scenarios |
| Attribution handling | Phase 1: Hook Format Converter | Commit message tests verify single attribution |
| Path reference resolution | Phase 1: Hook Format Converter | Execution tests from all deployment locations |
| Tool discovery vs static mapping | Phase 1: Hook Format Converter | Warning logs for unmapped tools, fallback tests |
| Command discovery | Phase 3: Research deep-dive | /commands shows all expected commands after conversion |
| Rules loading context | Phase 3: Research deep-dive | Rules content visible in model context when expected |
| Cross-platform paths | Phase 1: Hook Format Converter | Test suite runs on Windows, Mac, Linux |
| Security hook bypass | Phase 2: Hook Validation | Security policy tests include hook failure scenarios |
| Hook performance | Phase 2: Hook Validation | Load test with >50 hooks, >100 executions/minute |

## Phase-Specific Deep Dives

### Phase 1: Hook Format Converter

**Critical pitfalls to prevent:**
- Hook format conversion assumptions (Pitfall 1)
- Path reference resolution (Pitfall 4)
- Attribution handling (Pitfall 3)
- Tool discovery vs static mapping (Pitfall 5)

**Research needed:**
- Complete tool name mapping with capability fallbacks
- Path resolution rules for each hook source
- Attribution config interaction with hook logic
- Nested structure differences between Claude Code and Cursor formats

**Success criteria:**
- Converter handles all documented Claude Code hook types
- Test suite validates execution, not just JSON validity
- Path rewriting works from all deployment contexts
- Unmapped tools log warnings with suggested actions

### Phase 2: Hook Validation Framework

**Critical pitfalls to prevent:**
- Fail-open vs fail-closed inconsistency (Pitfall 2)
- Security mistakes (entire section)
- Performance traps (entire section)

**Research needed:**
- Which hooks are fail-closed vs fail-open
- Timeout and resource limits for hook execution
- Security boundaries for project hooks
- Performance profiling of hook execution paths

**Success criteria:**
- Failure mode test suite covers timeout, crash, invalid JSON
- Security hooks verified to use fail-closed behavior
- Performance tests validate >50 hooks don't degrade UX
- Audit logging for all hook executions

### Phase 3: Command & Rules Discovery

**Critical pitfalls to prevent:**
- Command discovery and loading lifecycle (Pitfall 6)
- Rules loading context and timing (Pitfall 7)

**Research needed:**
- Command loading order and precedence resolution
- When rules content reaches model context
- /commands and /rules interaction with conversion
- Configuration precedence: enterprise > team > project > user > Claude Code

**Success criteria:**
- Document command loading lifecycle with examples
- Verify rules are in model context when expected
- Test command/rule shadowing and precedence
- /commands and /rules show all expected items after conversion

## Sources

**Official Documentation (HIGH confidence):**
- [Cursor CLI Hooks Documentation](https://cursor.com/docs/agent/hooks.md) - Hook types, configuration, execution model
- [Cursor CLI Third-Party Hooks](https://cursor.com/docs/agent/third-party-hooks.md) - Claude Code compatibility, format mapping
- [Cursor CLI Configuration](https://cursor.com/docs/agent/reference/configuration.md) - Config precedence, attribution settings
- [Cursor CLI Slash Commands](https://cursor.com/docs/agent/reference/slash-commands.md) - /commands and /rules behavior

**Research Sources (MEDIUM confidence):**
- [Command Line Interface Guidelines](https://clig.dev/) - CLI design best practices
- [Five Considerations When Building Cross-Platform Tools](https://semgrep.dev/blog/2025/five-considerations-when-building-cross-platform-tools-for-windows-and-macos/) - Path resolution, cross-platform issues
- [AI Agent Protocols 2026: The Complete Guide](https://www.ruh.ai/blogs/ai-agent-protocols-2026-complete-guide) - Multi-agent communication standards
- [Why Your Multi-Agent System is Failing](https://towardsdatascience.com/why-your-multi-agent-system-is-failing-escaping-the-17x-error-trap-of-the-bag-of-agents/) - Multi-agent coordination pitfalls
- [Multi-Agent Adoption Report 2026](https://www.salesforce.com/news/stories/connectivity-report-announcement-2026/) - Enterprise integration challenges
- [Tool Discovery Plugin Security](https://www.promptfoo.dev/docs/red-team/plugins/tool-discovery/) - Security implications of tool discovery

**Git Hooks References (MEDIUM confidence):**
- [pre-commit Framework](https://pre-commit.com/) - Hook execution and configuration
- [Git Hooks Documentation](https://git-scm.com/docs/githooks) - Official git hooks reference
- [Automating Code Formatting with Git Hooks](https://medium.com/@sixpeteunder/automating-code-formatting-with-git-hooks-7ef2af1202d8) - Practical hook patterns

**Additional Context:**
- Local inspection of .claude/settings.json format in this repository
- cursor-cli-docs/ documentation files for Cursor CLI behavior
- Project context provided by orchestrator regarding risk areas

---
*Pitfalls research for: Cursor CLI Integration*
*Researched: 2026-02-09*
