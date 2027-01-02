# Map of the boilerplate

State of each piece. **Implemented** means it ships today and the smoke test proves it in a freshly
applied project. **Planned** is the roadmap.

## Installer and tooling of this repository

| Path | What it does | Status |
|---|---|---|
| `apply.mjs`, `apply.rules.mjs`, `apply.constants.mjs` | Copies `core/` and modules (leaving out what the git of the boilerplate's own clone ignores), fills placeholders, adds each module's rows (`module.json` `rows`) to the core tables, its lint blocks (`module.json` `lint`) to `eslint.config.mjs`, its gates (`module.json` `gates`) to `.github/CODEOWNERS`, the one list of the gates, and its CI guards and jobs (`module.json` `ci`) to `.github/workflows/ci.yml` and the `needs` of `ci-ok`; refuses a `module.json` with `licenseExceptions`, since an exception is the project's; never overwrites (groups each existing file by what changed since it was applied, and prints the rows, lint lines, gate lines or CI lines a file that already existed did not get), writes `.boilerplate.json` with a hash per applied file, the parameters (`--owner`, `--name`, `--scope`, `--date`), the modules declined (`--declined`, as `declinedModules`) and the boilerplate commit when applied from a clean clone; `--update` reuses the recorded parameters, modules and declined modules and also overwrites the files only the template changed | Implemented |
| `apply.test.mjs` | Installer tests (`node:test`) | Implemented |
| `CLAUDE.md` | Claude Code instructions for this repository: `core/` and `modules/` are template, whose instructions apply to the applied project, and the checks that apply here. The installer copies `core/`, not the root, so no project gets it | Implemented |
| `update.mjs`, `update.rules.mjs`, `update.constants.mjs`, `update.test.mjs` | The merge half of `/update`: `plan` renders the template as the project applied it (from the recorded commit, or the one whose output has the recorded hashes) and as it is now, and merges three ways each file both sides changed (on a presumed base, the file in the base commit, when the manifest has no hash for it), and lists under its module a recorded file that moved to a module the project does not have, with its new path when git saw it renamed since the base; `accept` copies an approved merge into the project and records it | Implemented |
| `scripts/smoke.mjs` | Applies to a throwaway project (core alone, or with `--modules`), installs, runs `pnpm verify` and `pnpm test:coverage`; the real modules prove the installer's fields: with a module that brings lint (`web`, `code-style`), it also expects its lint block to fail a planted violation, and with `playwright`, which brings a CI job and no package, expects its guard to stay off for a package's Playwright config and turn on for an app's, and `pnpm verify` green without Chromium; each module gate is checked in `CODEOWNERS`; with `code-style`, expects the `commit-msg` hook to refuse a message out of format and `pnpm test:tooling` to refuse a package without the coverage floor, and without it, expects the core to let a style violation and that message through | Implemented |
| `scripts/boilerplate-copy.mjs` | A copy of what npm packs, which the smoke test applies and to which a test of the installer adds a module of its own | Implemented |
| `scripts/check-private-terms.mjs` | Pre-commit check against the maintainer's `.private-terms` list | Implemented |
| `VALIDATION.md`, `eval/next/`, `scripts/next-eval.mjs` | Measures `/next` before and after a harness change: the fixed issue set, the run in a throwaway repository, the metrics table. Baseline recorded in `VALIDATION.md` | Implemented |
| `.githooks/pre-commit` | Private terms, then `core/scripts/check-unicode.mjs` over the whole repository (also a step of the `test` job) | Implemented |
| `.github/renovate.json` | Updates this repository and the pins `core/` and `modules/` ship, the actions of the modules' CI jobs in `modules/*/ci/` included (7-day release age, no automerge) | Implemented |
| `.github/workflows/ci.yml` | `test` (the installer, the scripts and the hooks and scripts of `core/`, `audit`, `code-style` and `database`), `smoke` (core alone, with each installable module, `seo` on top of `web`, which it needs, and with `web,playwright`), `semgrep rules` (`semgrep --test` of `core/.semgrep/` against `scripts/fixtures/semgrep/code.ts`, which no project gets), `gitleaks`, aggregated in `ci-ok` | Implemented |

## Repository settings

Set on GitHub, not in a file: `main` protected (pull request, `ci-ok` on an up-to-date branch, linear
history, no force push or deletion, admins included); secret scanning with push protection;
Dependabot alerts and security updates. Releases are tags (`v<version>`), never moved.

## `core/` (applied to every project)

| Area | Paths in the project | Status |
|---|---|---|
| Agent instructions | `AGENTS.md` (single source), `CLAUDE.md` (loader) | Implemented |
| Process (spec-driven) | `.sdd/`: execution and review contracts, map, brief, ADRs, threat models, demand templates, `knowledge/` | Implemented |
| Code standards | `.sdd/knowledge/contexts/code.md`; its correctness and security rules enforced by `packages/eslint-config`, with a fixture per rule of its own (the restricted API groups and `noInlineConfig`); a rule of ESLint or typescript-eslint has none, since its plugin tests it. The style rules, the `commit-msg` hook and the coverage floor are the `code-style` module's, and `code.md` marks each one | Implemented |
| Security requirements | `.sdd/knowledge/contexts/security.md`, the core read on every code task (input, authorization, secrets and cryptography, LGPD, supply chain, gates, agents), and the contexts read by trigger: `authentication.md` (authentication, session, rate limiting), `outbound-http.md` (the `*.http.ts` contract), `uploads.md`, `automated-decisions.md` (LGPD art. 20); PR checklist, `.semgrep/` rules (scanned in the project's CI, tested in this repository's) | Implemented |
| Engineering contexts read by trigger | `.sdd/knowledge/contexts/scalability.md`, `resilience.md`, `observability.md`, `release.md`, each with a checklist | Implemented |
| LGPD formal documents | `.sdd/lgpd/`: record of processing (art. 37), impact assessment template and its triggers (art. 38), data protection officer contact (art. 41), privacy notice naming every third party that receives personal data (art. 9) | Implemented |
| Operations | `SECURITY.md` (private vulnerability reporting to `{{OWNER}}`, supported versions); playbooks for incident response, blameless postmortem and the periodic restore test, which updates the backup lines of the NFR | Implemented |
| Design and targets | `.sdd/features/template/DESIGN.md` (when a design doc is mandatory, and its template), `.sdd/NON-FUNCTIONAL-REQUIREMENTS.md` (targets as numbers) | Implemented |
| TypeScript | `packages/tsconfig/base.json` (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) | Implemented |
| Formatting | Prettier (`.prettierrc.json`), checked in `pnpm verify` and CI | Implemented |
| Claude Code | `.claude/settings.json` (MCP servers and `WebFetch` documentation hosts only by explicit list; reads and the writes `/next` needs run without a prompt), `hooks/guard.mjs` (asks only for the form of `git fetch` and `gh api` that writes or runs a program, `guard-reads.rules.mjs`, and, in a session of `next-loop.mjs`, for issue comments and any `gh api`; asks for every `pnpm install` but the exact `pnpm install --frozen-lockfile`, `guard-install.rules.mjs`; also asks before a `gh pr merge` unless `next-check.mjs merge` passed for the SHA the merge is locked to, and blocks the Prisma CLI's destructive commands by any runner), `hooks/node-env.mjs` (SessionStart: puts the installed Node that fits `.nvmrc` and `engines` first in the session's `PATH`, or says what to install), `hooks/boilerplate-update.mjs` (SessionStart: compares the `commit` of `.boilerplate.json` with `main` and, when the core or a module of the project changed, has the agent tell the dev), `scripts/next-check.mjs` (reads of the protection, the brief's approvers, the agent's account, the issue approval, which account holds an issue that two took, the approvers' comments, the opt-in for merging without branch protection and the PR check before every merge, which refuses a red AI review), `scripts/collapse-prints.mjs` (marks the screenshots of a PR as "Viewed", so they arrive collapsed), `/next` (one issue per session), `/review`, `/bootstrap`, `/brainstorm` (from an idea to the brief, the stack ADR and draft issues, the base one first), `/update` (brings the boilerplate's changes since it was applied: `apply.mjs --update` and the three-way merge of `update.mjs`, each merge approved by the dev) | Implemented |
| Git hooks | `.githooks/pre-push` (main), activated by `prepare` | Implemented |
| CI | `.github/workflows/ci.yml` with bootstrap guards and `ci-ok`, where a module adds its jobs behind a guard; `ai-review.yml` off by default, which waits for `ci-ok` on the same commit (`.github/scripts/wait-for-ci.mjs`) | Implemented |
| End-to-end tests | `pnpm test:e2e` (turbo, in `pnpm verify`): runs the `test:e2e` script of each app or package that has one (an app with Playwright, `playwright` module); nothing to run in the core alone | Implemented |
| Supply chain | Exact versions, `minimumReleaseAge` 7 days, `allowBuilds`, `pnpm audit`, license allowlist (`.github/license-policy.json`, `scripts/check-licenses.mjs`), SBOM artifact per CI run, Trivy on images, Renovate without automerge, Actions by SHA | Implemented |
| Docs integrity | `scripts/check-doc-refs.mjs`: no markdown link to a missing file | Implemented |
| Hidden Unicode | `scripts/check-unicode.mjs`: no zero-width, tag or bidirectional character in a text file (`pnpm verify`, CI) | Implemented |

## Modules

See [`modules/README.md`](modules/README.md). `llm`, `web`, `market-check`, `playwright`,
`code-style`, `database`, `seo` and `audit` are installable and the smoke job applies each on top of the core
(`playwright` also with `web`, `seo` only with it, since it needs `web`); `code-style` ships the
kit's style standard the core no longer imposes:
`packages/style-lint`, the `commit-msg` hook and the coverage floor check, run by `pnpm test:tooling`;
`web` ships its accessibility, design system and web security contexts (any framework, with a
Next.js section) and `packages/web-lint`, the lint of the apps under `apps/` (`jsx-a11y-x` and its
own rules on raw HTML and secret names behind a public prefix in every app, the Next plugin only in
the apps that depend on `next`), and `packages/security-headers`, the CSP with a nonce per request
and the security headers for wherever the app builds its responses; `playwright` ships
`contexts/playwright.md`, how an app turns Playwright on and how `/next` runs the `VALIDATION.md`
script with it (screenshot in `prints/`, axe on the WCAG 2.2 AA tags in the same page), and a
`playwright` CI job in `ci-ok`, on only when an app has `apps/*/playwright.config.*`; no package and
no dependency of its own; `seo` (a public site, any framework, with a Next.js section) ships
`contexts/seo.md`, the `lancamento-de-site.md` playbook, the Core Web Vitals row of the NFR and
`DECISIONS/robos-de-ia-template.md`, the template of the ADR on AI crawlers, with no package, check or
CI job; `database` (any relational database, with a Prisma section) ships
`contexts/database.md` and the `migracao.md` and `operacao-de-dados.md` playbooks, listed in the
core's playbook index through `MODULE_PLAYBOOK_ROWS`, and `scripts/destructive-migrations.test.mjs`,
a gate run by `pnpm test:tooling` that fails a destructive migration without an ADR (#123); `audit`
ships the `/auditar` skill, the `auditor-padroes` agent and its read-only Bash hook
(`hooks/readonly-bash.mjs`, with its tests), which `/next` and the assisted mode run once before the
pull request on an issue labeled `audit:required` (contract §3.2 and §6). The core carries only the
conditional lines (#226).

## Known gaps

- The Claude Code hooks are tested by feeding them the documented hook input, and the registered
  command strings are run through `sh` (path fallback, blocking when the script cannot run). That
  Claude Code itself loads them from `.claude/settings.json` is only exercised inside a real
  session.
- The autonomous loop ran end to end on 2026-12-10 in a throwaway project applied from this
  repository (`cisant/ai-boilerplate-sandbox`, `main` protected with `ci-ok`), with project
  settings only and no prompt: a plain issue squash-merged behind `ci-ok`, an ambiguous one
  `status:blocked` with its question, a `gate:human` one in `status:awaiting-approval` with its pull
  request open, then `NEXT: STOP` on the empty queue (#14). Still manual: accepting the workspace
  trust dialog once per clone, and commands outside the `allow` list (a project's own new scripts,
  `node --test`) are refused, so the agent falls back to `pnpm verify`.
