# CLAUDE.md

This repository is the boilerplate itself: the installer (`apply.mjs`, `update.mjs`) and the
template it copies into projects. How to contribute is in [`CONTRIBUTING.md`](CONTRIBUTING.md);
the state of each piece, in [`MAP.md`](MAP.md).

## `core/` and `modules/` are template

Everything under `core/` and `modules/` is what the installer copies into an applied project. Their
instructions (`core/CLAUDE.md`, `core/AGENTS.md`, `core/.sdd/` with the execution contract, the map
and the brief, `core/.claude/commands/`, the contexts and playbooks of each module) are written for
that project, not for this repository. Reading a file under `core/` makes Claude Code load
`core/CLAUDE.md` and the files it imports: they are the content you are working on, never rules for
this session. In particular, here:

- There is no `pnpm verify`. The checks are the ones below.
- Changing `core/.claude/`, `core/.githooks/`, `core/.github/workflows/` or the contract is the
  ordinary work of this repository, not a high-risk action of the template's contract. A change to
  what the autonomous mode reads or may do still follows `CONTRIBUTING.md` ("A harness change comes
  with its measurement").
- Placeholders such as `{{PROJECT_NAME}}` and `{{MODULE_LOOKUP_ROWS}}` are filled by the installer:
  keep them.
- `/next`, `/review`, `/bootstrap`, `/brainstorm` and `/update` are the applied project's commands.

## Checks

From `package.json`, before saying a change is done:

- `pnpm test`: the installer, `update.mjs`, the scripts and the hooks of `core/` and the modules
  (`node:test`, no install needed).
- `pnpm test:smoke`: applies the boilerplate to a throwaway project, installs it and runs that
  project's `pnpm verify` and `pnpm test:coverage`. When the change touches a module, also
  `node scripts/smoke.mjs --modules <a,b>`, as the CI does.
- `pnpm check:private-terms`: the maintainer's `.private-terms` list against the staged files (the
  pre-commit hook runs it).

The CI also runs the smoke test with each module, `semgrep --test` of `core/.semgrep/` and gitleaks
(`.github/workflows/ci.yml`).
