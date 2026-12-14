# Contributing

Thanks for helping. This boilerplate is opinionated on purpose: every rule exists because a real
project needed it. Read [`README.md`](README.md) and [`MAP.md`](MAP.md) first.

## Language

- Code, identifiers, commit messages and community files (this one, `SECURITY.md`): English.
- The files copied into projects (`core/.sdd/`, `core/AGENTS.md`, `core/.claude/`): Brazilian
  Portuguese. That is a deliberate choice, explained in the README.

## Instruction before mechanism

The kit remembers what matters even when the dev or the agent forgets, through the three layers of
the README's criterion: a tool for what the agent has no way to know, a question at the right
moment for what it knows but forgets, a lock for what cannot be undone.

A new mechanism (code, a package, a check, a hook, a CI job, an installer option) goes in only when
the mistake it stops is silent, irreversible or destroys data, and an instruction does not hold it.
Otherwise the contribution is the instruction: a line in a context, a question in a template or
command at a point the loop passes through anyway (defining the issue, the plan, before saying it
is done, the review). The pull request that adds a mechanism says which of the three kinds of
mistake it stops and why an instruction is not enough.

- **A pattern a project may or may not want becomes an option**, a module the adopter picks, never
  something the core imposes.
- **The core imposes no framework.** The kit is TypeScript on a pnpm and turbo monorepo with
  Vitest; Next, Nest or Prisma are sections of an area module (web, database, LLM).
- **Removal is for what has no value under any choice.** Anything a project might still want
  becomes an option instead.

## What a good contribution looks like

- **A rule comes with its proof.** A new lint rule of the kit's own (a selector, a rule of a local
  plugin) ships with a failing fixture and a passing one in the `lint-fixtures/` of its package. A
  rule of ESLint or of a third-party plugin turned on needs none: its plugin tests it. A new hook
  behavior ships with a test case in `core/.claude/hooks/guard.test.mjs`. A new Semgrep rule ships
  with annotated test code in `scripts/fixtures/semgrep/code.ts`, which only this repository's CI
  runs.
- **A harness change comes with its measurement.** A change to what the autonomous mode reads or
  may do (`core/AGENTS.md`, `core/.sdd/EXECUTION-CONTRACT.md`, `core/.claude/`) reruns the issue
  set of [`VALIDATION.md`](VALIDATION.md) and puts the comparison with the baseline in the pull
  request. A worse result is reverted.
- **Nothing is loosened silently.** Removing or weakening a control (a hook case, a lint rule, a
  CI job, a `deny` entry) needs the reason in the pull request and a `CHANGELOG.md` entry.
- **No project-specific content.** Domain names, brands, people and absolute paths stay out.
  Use the placeholders `{{PROJECT_NAME}}`, `{{NPM_SCOPE}}` and `{{OWNER}}`.
- **Docs follow the code.** If a file moves or a script changes, update every markdown link to
  it in the same pull request; the applied project's `pnpm check:doc-refs` (run by the smoke
  test) fails otherwise.

## Workflow

1. Open an issue describing the problem before a large change.
2. Branch from `main`, commit with [Conventional Commits](https://www.conventionalcommits.org/).
3. Run `pnpm test` (installer, hooks and scripts, no install needed) and `pnpm test:smoke`, which
   applies the boilerplate to a throwaway project, installs it and runs that project's own checks.
4. Open a pull request using the template. `main` is protected: the pull request merges only with
   `ci-ok` green on a branch up to date with `main`, and by squash or rebase (linear history).
   Nobody pushes to `main`, admins included.

## Releasing

1. In a pull request: move the `[Unreleased]` entries of `CHANGELOG.md` under the new version with
   today's date, update the comparison links at the bottom, set `version` in `package.json` (the
   installer writes it to `.boilerplate.json`), and pin the new tag in the quickstart of both
   READMEs.
2. Once it merges, tag the merge commit and push the tag:
   `git tag v<version> <commit>` then `git push origin v<version>`.

A tag is never moved or deleted after it is pushed: projects pin it.

## Private terms check

Before each commit, `scripts/check-private-terms.mjs` scans the staged files for terms listed in
`.private-terms` (one per line, outside Git). Maintainers keep their own list there: names of
past projects, internal hosts, anything that must never be published. The same hook then runs
`core/scripts/check-unicode.mjs`, which refuses invisible and bidirectional characters anywhere in
the repository. Enable the hook once per clone with `git config core.hooksPath .githooks`.
