# Technology Stack

**Analysis Date:** 2026-02-09

## Languages

**Primary:**
- JavaScript (Node.js) - Used for installer, hooks, and build scripts.

**Secondary:**
- Markdown - Used for command definitions, workflows, templates, and documentation.

## Runtime

**Environment:**
- Node.js >= 16.7.0

**Package Manager:**
- npm
- Lockfile: `package-lock.json` present

## Frameworks

**Core:**
- Meta-prompting and context engineering system for AI agents (Claude Code, Gemini CLI).

**Testing:**
- Node.js built-in test runner (`node --test`).

**Build/Dev:**
- esbuild ^0.24.0 - Used for building hooks.

## Key Dependencies

**Critical:**
- None listed in `dependencies` (relies on Node.js built-ins and AI CLI environment).

**Dev Infrastructure:**
- esbuild - Hook bundling.

## Configuration

**Environment:**
- Environment-specific hooks (`hooks/`).
- Shell integration scripts.

**Build:**
- `scripts/build-hooks.js` - esbuild configuration.

## Platform Requirements

**Development:**
- macOS/Linux/Windows (Node.js compatible).

**Production:**
- Installed via npm/npx.
- Integrated into AI CLI environments (Claude Code, Gemini CLI).

---

*Stack analysis: 2026-02-09*
