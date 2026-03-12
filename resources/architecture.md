# Spellbook CLI Architecture

## Overview
`spellbook-cli` is a TypeScript CLI built with `incur` for deterministic, cross-agent skill orchestration.

Primary goals:
- Pin upstream skill sources to exact commits.
- Keep active-skill intent separate from resolved lock state.
- Support reproducible binding into Cursor, Claude Code, and Codex.
- Preserve local edits through a patch-based workflow.

## Data Model

### `.spellbook.json` (intent)
- `remotes`: remote alias -> URL (+ optional branch hint).
- `activeSkills`: selected skills and source paths.
- `handmade`: locally-owned skills.
- `spellbook`: currently cast spellbook.

### `.spellbook.lock.json` (resolved)
- `remotes`: alias -> `{ url, commit, path }`.
- `skills`: skill -> `{ source, state, patchPath? }`.
- `state` enum: `pure | modified | ejected`.

## Runtime Components
- `src/cli.ts`: command graph and command registration.
- `src/lib/manifest.ts`: schema-backed load/save and canonical paths.
- `src/lib/git.ts`: git wrappers for submodule, commit, and restore operations.
- `src/lib/bindings.ts`: tool binding (symlink/copy + Claude markdown wiring).
- `src/lib/patches.ts`: capture/apply patch mechanics.
- `src/lib/spellbooks.ts`: spellbook definition loading and validation.
- `src/lib/skills.ts`: active skill lookup and source resolution.

## Command Lifecycle

### `init`
Creates directories and baseline manifest/lock files.

### `add <url>`
Adds remote via submodule in `imported/<alias>`, resolves/pins commit in lockfile.

### `bind <tool>`
Installs active skills into:
- Cursor: `.cursor/skills`
- Codex: `${CODEX_HOME:-~/.codex}/skills`
- Claude: `CLAUDE.md` skill references

### `status`
Reports skill states (`pure/modified/ejected`) and known remotes.

### `freeze/reset/eject/sync`
- `freeze`: capture local diff -> `.spellbook/patches/<skill>.patch`.
- `reset`: discard local edits + remove patch metadata.
- `eject`: copy skill to `handmade/` and switch state to `ejected`.
- `sync`: update remotes, refresh locked commits, replay modified patches, report conflicts.

### `cast <spellbook>`
Loads `spellbooks/<name>.json`, updates active skill set, and seeds lock state.

Spellbook skill entries use:
- `remote`: alias key from lockfile remotes (for example `vercel-core`)
- `skillPath`: path inside that remote repo (for example `skills/react-best-practices`)

`cast` composes these into manifest sources as `<remote>/<skillPath>`.

## Testing Strategy
- `tests/manifest.test.ts`: schema and persistence invariants.
- `tests/bindings.test.ts`: symlink/copy behavior in isolated directories.
- `tests/git.test.ts`: git wrapper execution and error surfacing.

## Known v0 Constraints
- `add` assumes git repository context.
- `sync` conflict handling is non-interactive and returns a conflict error envelope.
- `bind claude` appends skills blocks; further normalization can be added in v1.
