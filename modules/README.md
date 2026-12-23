# Modules

Optional packs applied on top of `core/` with `--modules`. A module brings the context of one area
(web, database, LLM): what to remember there, read by trigger. A framework is a section of the
area's module, never a module of its own, so a project that picks another framework still gets
the area.

A package, a check or a CI job in a module follows the same rule as in the core
([`CONTRIBUTING.md`](../CONTRIBUTING.md), "Instruction before mechanism"): it goes in only when the
mistake it stops is silent, irreversible or destroys data and an instruction does not hold it.
Otherwise the module brings the instruction in its context.

Each module is a folder with:

- `files/`: copied into the project like `core/` (placeholders filled, nothing overwritten). A
  module is installable once this folder exists.
- `module.json` (optional), with these fields:
  - `rows`: the rows the module adds to tables of `core` files, by placeholder.
    `MODULE_CONTEXT_ROWS` goes to the trigger table of `.sdd/knowledge/README.md`,
    `MODULE_PACKAGE_ROWS` to "Apps e pacotes" and `MODULE_LOOKUP_ROWS` to "Onde procurar" in
    `.sdd/MAP.md`, `MODULE_LIMIT_ROWS` to "Limites",
    `MODULE_COST_ROWS` to "Custo" and `MODULE_RETENTION_ROWS` to "Retenção" in
    `.sdd/NON-FUNCTIONAL-REQUIREMENTS.md`, `MODULE_PLAYBOOK_ROWS` to the "Índice" of
    `.sdd/knowledge/playbooks/README.md`, so a playbook the module brings is found by its trigger.
  - `lint`: the module's blocks in the root `eslint.config.mjs`. `imports` are import lines,
    written after the `codeStandards` import; import the module's own files by relative path
    (`./packages/<name>/index.mjs`), so the root `package.json` needs no new dependency and the
    package brings its own. `blocks` are expressions that give an array of config objects, as
    `codeStandards()` does; each becomes `config.push(...<block>);` after it. A block adds rules
    and never sets one the core sets: a later block replaces the core's setting of that rule for
    the files it matches, which would loosen it. A rule of the module's own goes in a local plugin
    under its own name, as `web` does, never in `no-restricted-syntax`, which `code-style`
    sets per kind of file and a second module would replace. Name the
    package so its folder does not start with the name of another package's folder: Vitest takes
    `packages/eslint-config-web` for part of `packages/eslint-config`, whose coverage then counts
    the module's files.
  - `ci`: the module's jobs in the project's `.github/workflows/ci.yml`. `detect` maps each guard
    to the shell test that turns it on (`{ "e2e": "git ls-files 'apps/*/playwright.config.*' | grep -q ." }`):
    the installer adds it to the outputs of the `detect` job, as `true` or `false`. `jobs` maps each
    job name to a YAML file of the module, outside `files/` (`ci/<job>.yml`), with the job's body:
    the installer writes it after the core jobs and adds the name to the `needs` of `ci-ok`. The job
    reads its guard (`needs: detect` and `if: needs.detect.outputs.<guard> == 'true'`), pins its
    actions by SHA as the core does (Renovate updates `modules/*/ci/`), and runs only project
    scripts that `pnpm verify` also runs, as a core test checks: the browser and end-to-end tests
    go in a package's `test:e2e` script, which `pnpm verify` and `pnpm test:e2e` run.
  - `gates`: the paths the module adds as gates, such as `["packages/web-lint/"]`: a file or
    folder in the project whose change alters what the agent does or what CI and lint block, like
    the module's lint package. Each gets a line in `.github/CODEOWNERS`, the one list of the gates,
    which the contract §3.2, `REVIEW-CONTRACT.md` and `security.md` §6 point to: a change to it
    needs the owner's review and takes `gate:human`, so `/next` never merges it alone. A path is
    relative to the project root, without a leading `/`; end a folder with `/`.

  There is no field for license exceptions: an exception belongs to the project that installs the
  dependency, in its `.github/license-policy.json` (`security.md` §5), and the installer refuses a
  `module.json` with `licenseExceptions`. A module whose package brings a license outside the
  policy needs the exception in the core's policy, by package name, as `axe-core` is for `web`.

  When the file already existed (the module joins a project applied before), the installer prints
  the rows, the lint lines, the gate lines or the CI lines to add by hand. No placeholder is left
  in a project, with or without modules.
- `README.md`: what it adds, which `core` files it extends and how.

A module only adds. It brings its own `.sdd/knowledge/contexts/<area>.md`, lint blocks, CI jobs
behind a bootstrap guard and rows for the core tables, and it never loosens a `core` rule; the
core's list of allowed licenses does not change. The boilerplate's CI runs the smoke test with each
installable module, which also proves the `lint` and `ci` fields.

| Module | Status | Adds |
|---|---|---|
| [`web`](web/README.md) | Implemented | Web apps, any framework, with a Next.js section: accessibility, design system and web security contexts, `packages/web-lint` (`jsx-a11y-x`, raw HTML and secret names behind a public prefix on `apps/**`, the Next plugin only in the apps that depend on `next`), and `packages/security-headers` (CSP with a nonce per request, HSTS, `nosniff`, `Referrer-Policy`, framing protection) for wherever the app builds its responses |
| [`playwright`](playwright/README.md) | Implemented | Playwright as the project's browser, in service of the real validation of `/next`, opted into with `--modules web,playwright`: a context on how an app turns it on and how `/next` turns the `VALIDATION.md` script into the demand's test, with the screenshot of each interface case and axe on the WCAG 2.2 AA tags in the same page. No package and no dependency of its own; a `playwright` CI job, in the `needs` of `ci-ok`, only when an app has `apps/*/playwright.config.*` |
| [`seo`](seo/README.md) | Implemented | A public site that has to be found, by search engines and by AI assistants that cite sources, opted into with `--modules web,seo` (it needs `web`). A context for any framework, with a Next.js section: crawling and indexing, page content, structured data and sharing, rendering, AI answers, and the `VALIDATION.md` rows of a public page; a launch playbook with the checks only production shows; the Core Web Vitals targets in the NFR; and the template of the ADR on AI crawlers. No package, check or CI job |
| [`database`](database/README.md) | Implemented | Any relational database, with a Prisma section. A database context and playbooks for migrations and data operations written for any ORM: forward-only migrations, expand and contract, what is destructive and what it requires, database roles, data operations with a dry run and counts before and after, personal data at rest. The Prisma section holds only what is Prisma's: the stable version, `migrate dev --create-only`, a rename that becomes a `DROP`, what the CLI refuses an agent. `scripts/destructive-migrations.test.mjs`, a gate run by `pnpm test:tooling`, reads the SQL of the migrations and fails a destructive one without an ADR (#123); it checks Prisma's migrations folder and takes another folder without a rewrite. No package, query lint or Testcontainers (#120). The Prisma raw SQL Semgrep rules and the Prisma CLI guard (#121) stay in the core, since those names match nothing else |
| [`market-check`](market-check/README.md) | Implemented | The `/market-check` skill: checks the brief's idea against the market after `/brainstorm`, report with a source on every claim and a fixed score table in `docs/research/market-check/` |
| [`llm`](llm/README.md) | Implemented | Context following the OWASP Top 10 for LLM applications, with the prompt injection script a model feature's eval follows (`llm.md` §6), LLM threat model template. No package |
| [`audit`](audit/README.md) | Implemented | `/auditar`: a standards and security audit before the pull request, only on the issues labeled `audit:required`. A skill, an agent that points to the core's rules and review lenses, and the hook that makes the agent's Bash read-only. It runs in a subagent of the session that wrote the code, so it is not an independent review and never replaces `/review` |
| [`code-style`](code-style/README.md) | Implemented | The kit's style standard, for a project that takes it over its own: `packages/style-lint` (control flow, `prefer-const`, `import type`, file layout, error messages as constants, Zod with `satisfies`, dates, money and text), the `commit-msg` hook (Conventional Commits and `Refs:`) and the 80% coverage floor in every package (`scripts/check-coverage.mjs`, run by `pnpm test:tooling`). The core keeps only correctness and security; `/bootstrap inicial` asks when the module is missing |
