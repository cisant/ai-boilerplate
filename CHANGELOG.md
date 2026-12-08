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
