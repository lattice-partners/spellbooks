# Spellbook RFC: v0 Decisions and Build Sequence

## Purpose
This RFC locks the default architecture and delivery sequence for the first public `npx spellbook` release.

## Current Stage
- Product is pre-launch with 0 users.
- Priority is shipping a stable public package and validating install/run flow before any growth work.

## Locked Decisions

### Source Management
- Use Git submodules as the default remote source mechanism.
- Pin each remote to an exact commit in `.spellbook.lock.json`.
- Store human intent (labels, optional branch hints) in `.spellbook.json`.

### Binding Strategy
- Default to symlink-based binding for IDE/agent targets.
- Provide explicit `--copy` fallback for environments where symlinks are unsupported.
- Keep `add` and `bind` separate commands; `add` returns CTA suggestions to run `bind`.

### State Model
- Skill states are: `pure`, `modified`, `ejected`.
- Modified skills are tracked with patch files in `.spellbook/patches/*.patch`.
- Ejected skills live in `handmade/` and are no longer synced from upstream.

### Conflict Handling
- `sync` replays patches after upstream updates.
- Patch apply conflicts must fail non-interactively with a deterministic error code and actionable output.
- Status output must clearly identify which skill and patch failed.

### Layout + Conventions
- Keep all planning and guide docs under `resources/`.
- Keep future plans under `resources/plans/`.
- Keep project-level agent guidance in `AGENTS.md`.

## Build Sequence
1. CLI scaffold and command wiring (`incur`, TS build/test setup).
2. Manifest + lockfile schema and persistence.
3. MVP commands (`init`, `add`, `bind`, `status`).
4. Patch workflow (`freeze`, `sync`, `reset`, `eject`).
5. Spellbooks (`cast`) with starter definitions.
6. Test matrix for schema, git, bindings, and conflict behavior.
7. Architecture + compressed agent guidance docs.
8. Publish readiness: package metadata, README quickstart, and deterministic release checklist.
9. Public release: publish to npm and verify clean install via `npx spellbook` in a fresh repo.
10. Post-publish hardening: triage first-run friction and improve onboarding clarity.

## Out of Scope for v0
- Hosted spellbook registry.
- Remote spellbook publishing protocol.
- End-to-end compatibility certification framework beyond smoke tests.
- User growth/adoption strategy beyond basic publish + onboarding docs.
