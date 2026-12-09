# Changelog

All notable changes are listed here. Versions follow [Semantic Versioning](https://semver.org/):
a change that makes an already applied project fail its checks after re-applying is a major
version.

## [Unreleased]

### Added

- `core`: process (`.sdd/`), agent instructions (`AGENTS.md`, `CLAUDE.md`), Claude Code setup
  (permissions, guard hook, auditor, `/next`, `/review`, `/bootstrap`, `/auditar`), git hooks,
  CI with security jobs and bootstrap guards, shared TypeScript and ESLint configs with tested
  rules, Prettier, Renovate.
- `apply.mjs`: installer that copies `core` into a target project, fills the placeholders and
  never overwrites existing files.
- `core`: contexts read by trigger for scalability, resilience, observability, and release and
  rollback; LGPD rules in `security.md` §4 (classification, retention, data subject rights, third
  parties) with a personal data inventory in `MAP.md`; testing rules in `code.md` §9 (pyramid, mock
  lifecycle, contract tests).
- `core`: design doc template with the triggers that make it mandatory
  (`.sdd/features/template/DESIGN.md`, kept visible in the pull request diff) and
  `.sdd/NON-FUNCTIONAL-REQUIREMENTS.md`. `/bootstrap inicial` interviews the developer for what the
  repository cannot answer and never fills a target with a guess.

### Changed

- Published as `ai-boilerplate`: the READMEs install with `npx github:cisant/ai-boilerplate` and the
  package is named `ai-boilerplate`.

### Security

- Hook registrations resolve the script from the git root (in a worktree session
  `CLAUDE_PROJECT_DIR` points to the main checkout) and end in `|| exit 2`, so a script that cannot
  run blocks the call instead of letting it through.
- The auditor's Bash allowlist shrinks to `git status`, `diff`, `show`, `log`, `ls-files`, `pnpm lint`
  and `pnpm typecheck`, one literal command at a time. It refuses line breaks, unquoted shell
  operators, globs and braces, zsh `=cmd`, `~`, paths outside the repository, `.env` files and the
  git options `--output`, `--ext-diff` and `--no-index`. Reading and searching go through Read, Grep
  and Glob.
- The files that steer the agent and the lint (`AGENTS.md`, `CLAUDE.md`, `.sdd/knowledge/`,
  `eslint.config.mjs`) join `.github/CODEOWNERS`, the `gate:human` list of the contract, `security.md`
  §6 and the review contract's deeper review list. A test fails when a gate named in the contract is
  missing from `CODEOWNERS`.
- `core`: `pnpm check:unicode` (`scripts/check-unicode.mjs`, run by `pnpm verify` and CI) fails on
  zero-width, tag, supplementary variation selector and bidirectional control characters in any
  text file, the ones that hide instructions from a reviewer but not from the agent ("Trojan
  Source"). The zero-width joiner inside an emoji sequence passes; other legitimate uses go in
  `ALLOWED_PATHS` with the reason. `security.md` §7 names the risk. This repository runs the same
  check in its pre-commit and CI.
