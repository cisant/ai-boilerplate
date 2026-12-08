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
