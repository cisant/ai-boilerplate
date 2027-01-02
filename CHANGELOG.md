# Changelog

All notable changes are listed here. Versions follow [Semantic Versioning](https://semver.org/):
a change that makes an already applied project fail its checks after re-applying is a major
version.

## [Unreleased]

### Added

- `/next` confirms that an issue is its own right after taking it. It already swapped `status:ready`
  for `status:in-progress` and assigned itself, but two people starting at the same moment could both
  do so, because GitHub accepts both. `next-check.mjs claim <n>` keeps the issue with the account
  assigned first; the other one removes only its own assignment and picks the next issue. It is a
  script because the mistake is silent: both sessions would work to the end. It tells accounts apart,
  not sessions, so the contract §3.2 asks for one `/next` session per account at a time.
- The assisted mode takes the issue too, before the plan (contract §3.1): `status:in-progress`, the
  assignment and the same `claim`. Before, an issue the dev asked for in a conversation stayed
  `status:ready`, and someone else's `/next` could take it. It also gets `gate:assisted`, and step 0
  of `/next` skips that label, so a `/next` on the same account does not block it as abandoned.
- `/next` opens the design an issue cites before the branch, and says with which tool. In an applied
  project, an unattended session tried a `claude.ai/artifact/…` link with the documents connector,
  was refused and stopped the loop, although the `Artifact` tool it already had reads that link with
  no new permission. A design that does not open blocks the issue; a session without the tool stops
  the loop, because every issue with a design would stop the same way. Nothing is guessed from a
  design that was not read. No permission changes.
- `code.md` §2 prefers a map to three or more `if`s that compare the same variable with fixed values,
  and the "Padrões" lens of `/review` looks for it. In an applied project such a chain passed review,
  because §2 did not mention it. `Record<Type, ...>` makes TypeScript report a missing case, a key from
  outside is checked before the lookup, and the section lists what the rule does not cover. It is
  judgment, not lint: over the applied projects, a rule wide enough to catch the calls mostly reported
  legitimate narrowing of discriminated unions, and a narrow one found a single case.
- `audit` module: `/auditar`, a standards and security audit before the pull request, only on the
  issues labeled `audit:required` (#226). It left the core in #129 because it runs in a subagent of the
  session that wrote the code, so it is not independent, and because it repeated the lenses of
  `/review`. The first reason still holds, so `/review` stays the only independent check. It comes back
  as an option because a problem found before the pull request saves rounds of CI and review, at the
  cost of more tokens, and that trade belongs to the project. The second is fixed: the agent points to
  `code.md`, `security.md`, the contexts, the ADRs and the lenses of `REVIEW-CONTRACT.md`, with the
  severities of `/review` and no list of its own.
  - **The project's own rules count.** The auditor also reads the standards that `REVIEW-CONTRACT.md`
    and `code.md` point to, and covers every lens of the contract but the five that stay with
    `/review`, so a lens the project adds is covered without editing the agent.
  - **The hook** keeps the auditor's Bash read-only, runs `lint` and `typecheck` with the project's
    package manager (pnpm, npm, yarn or bun) and now approves the reads it checked, because
    `claude -p` refuses whatever would ask; `deny`, `ask` and `guard.mjs` still win. It no longer
    accepts the manual `nvm` activation, which `node-env.mjs` replaced.
  - **The core** gets only conditional lines: the label and the rule (contract §3.2 and §6), one audit
    per issue in `/next` step 9, the suggestion in `/brainstorm` and the label in `/bootstrap` and
    `/update`. With the label and no audit run, the pull request says so and the merge is the dev's.
    `/review` reports a required audit with no result as `major`. An assisted demand with no issue is
    audited when its approved plan says so.

  An applied project without the module gets no file of it. `/update` offers it; a project that still
  has the auditor from before #129 receives the new version of those files by choosing it.
- The contract §3.2 states a risk that was implicit: `/next` merges an issue without `gate:human` with
  no agent review, on the approval of the issue, the check of the session that wrote the code and
  `ci-ok` (#226). `gate:human` is how to have `/review` before the merge. Nothing changes in what
  `/next` does.
- `/update` warns when an ADR of the project contradicts a module it offers, and choosing the module
  brings the ADR change into the same pull request (#226).
- The agent no longer delivers external service work written from memory. In an applied project,
  `/next` could not open a hosting provider's documentation, wrote the configuration from memory in a
  discontinued format and marked the issue ready for approval; no check covers that.
  - **Documentation read in the session** (contract §2, both modes): configuration, a command or steps
    of an external service need the official page, with its URL in the new "Documentação consultada" of
    `RECORD.md` or in the pull request. `/review` blocks without it.
  - **`WebFetch` by listed host** (contract §3.2): `settings.json` allows the documentation hosts of the
    boilerplate's own stack. A tooling test refuses `WebSearch`, `WebFetch` without a domain, wildcards
    and `github.com` outside its manuals, whose third-party comments the guard keeps from the loop. A
    test, because a wider rule would go unnoticed in an unattended session.
  - **`/next` blocks the issue** when the page does not open, naming the host, and, before the branch,
    when a criterion is proved only in a dashboard, an external account or production, proposing the
    split between the code and a `gate:assisted` issue. `/brainstorm` splits when it writes the issues.

  **An applied project has to act** on `/update`: run `/bootstrap revisao` and approve the hosts of its
  own services, without which `/next` blocks the issues that need them; open the same hosts in the
  network of the isolated environment, if it is limited; and split the open issues that mix code and a
  dashboard. A project that already allows `WebSearch`, or `WebFetch` beyond listed hosts, fails
  `pnpm verify` until it narrows the rule.
- The agent tells the dev when the boilerplate has an update, whatever the request. A SessionStart
  hook, `core/.claude/hooks/boilerplate-update.mjs`, compares the `commit` of `.boilerplate.json` with
  `main` through `gh` and, when the core or a module of the project changed, has the agent end its
  first answer with one line that points to `/update`. Up to date, offline or without access, it says
  nothing; in a session of `next-loop.mjs` it does not run. A hook and not an instruction: in real
  sessions the agent skipped the same check written in `AGENTS.md` every time.
- A new local development database goes up on a free port (`database` module, `database.md` §8).
  The agent used to stop and ask the dev to free 5432 when another project held it. Now the port comes
  from a variable, a taken one means trying the next, the compose file has a project name of its own,
  and nothing of another project is stopped. A port the project already defines is kept: when it is
  taken, the agent only tells the dev. The context's trigger covers creating and starting the
  local database, and the base issue of `/brainstorm` asks for it.
- The screenshots of a demand arrive collapsed in the "Files changed" tab of its pull request. GitHub
  ignores `linguist-generated` and `-diff` on images, so `core/.claude/scripts/collapse-prints.mjs`
  marks each `.sdd/features/*/prints/*.png` as "Viewed" after `/next`, or the assisted mode, opens
  the pull request. The files stay committed, listed in the tab and shown in the description.
  "Viewed" belongs to an account: they arrive collapsed only for the one `gh` uses. A failure is a
  notice and never stops the cycle. `settings.json` allows the script, which writes nothing else.
- `gate:assisted` label: the issue is ready but is done only in a session with the dev, and `/next`
  never takes it (#220). `status:ready` now means only that the issue is ready, by any path; it still
  approves the autonomous mode, unless `gate:assisted` is there. `next-check.mjs approval <n>` refuses
  the label with its own message, whatever the approval says, and `next-check.mjs merge <pr>` refuses
  it on the PR and on the issues it closes, with or without branch protection; labels that cannot be
  read refuse. With protection, `/next` now runs `merge <pr>` too and merges with the locked command it
  prints. A mechanism, not an instruction, because the mistake is silent: an unattended session would
  do work that needed the dev. `gate:human` does not change. **An applied project has to act** on
  `/update`: create the label
  (`gh label create gate:assisted --color f9a03f --description "Só no modo assistido, com o dev na sessão: o /next não pega"`)
  and, with the dev's approval of each one, add it to the open issues that need the dev present. Until
  then, one of those with `status:ready` is taken by `/next`.
- The stack is decided before the first feature (#216). `/brainstorm` asks for the framework, the
  database, the ORM and where they run in development, unless the project has an app or a stack ADR;
  the dev decides, and the answer goes to `.sdd/DECISIONS/ADR-<date>-stack.md` or, undecided, to the
  brief's open questions, with no issue that depends on it. It names the modules the product calls
  for and the project lacks (`web`, `database`), and brings the brief and the ADR to `main` in a pull
  request. With no app, the first issue is the base one, with `gate:human`, run in the assisted mode:
  its `DESIGN.md` needs approval before the code and installing a package needs a confirmation, which
  an unattended `/next` has nobody to give. `/next` step 1 skips, without touching it, an issue that
  needs an app or a database the repository lacks, unless the issue asks to create it and the stack
  ADR exists. `demand.yml` gets a required "Inclui interface?" field. An applied project with a brief
  and issues but no stack: run `/update`, then `/brainstorm`, which decides only what is missing.
  Instructions only: the mistake is visible and can be undone.
- `seo` module, for a public site that has to be found by search engines and cited by AI assistants
  (#194), opted into with `--modules web,seo`: it needs `web`, whose contexts it points to. It brings
  `contexts/seo.md` for any framework, with what is Next's in its own section and the `VALIDATION.md`
  rows of a public page; the `lancamento-de-site.md` playbook, with the checks only production shows;
  the Core Web Vitals targets in `NON-FUNCTIONAL-REQUIREMENTS.md`; and
  `DECISIONS/robos-de-ia-template.md`, the template of the ADR on which AI crawlers read the site.
  Instructions only: the module README says why a `noindex` check and a broken link check did not
  become mechanisms. The smoke job runs with `web,seo`.
- `/update`, the path for a project already applied to get what the boilerplate gained since (#94).
  The command (`core/.claude/commands/update.md`) runs in the project with a clone of the
  boilerplate, and keeps what needs judgment: confirming the parameters of a project applied
  before they were recorded, offering the modules it does not have, showing the plan with the
  gates it touches, each merge with the dev's approval, what does not arrive as a file, and the
  pull request. The mechanical part is tested code: `.boilerplate.json` now records the
  `parameters` (`owner`, `name`, `scope`, `date`) and, when applied from a clean clone of its own,
  the boilerplate `commit`; `apply.mjs --update` reuses them and the recorded modules (`--modules`
  adds to them), creates the new files and overwrites only the ones the template changed and the
  project did not; and `update.mjs` renders the template as the project applied it (from the
  recorded commit, or, on an older manifest, the commit whose output has the recorded hashes) and
  as it is now, merges three ways each file both sides changed (`plan`), and copies an approved
  merge into the project, recording it as up to date (`accept`). A file only the project changed
  is never touched. `apply.mjs` gets `--date`, the value of `{{DATE}}`, so an update keeps the
  dates of the first apply.
- `code-style` module: the kit's style standard becomes the adopter's choice (#125, from the #136
  epic). The core no longer imposes it: `codeStandards()` keeps `js.configs.recommended`,
  `recommendedTypeChecked`, `noInlineConfig`, `no-explicit-any`, `no-floating-promises`,
  `no-misused-promises`, `switch-exhaustiveness-check`, `eqeqeq`, `no-eval`, `no-new-func`,
  `no-console` and the outbound HTTP and `process.env` restrictions. The module brings, with
  `--modules code-style`: `packages/style-lint` (`styleStandards()`, pushed after `codeStandards()`)
  with `no-else-return`, `no-nested-ternary`, `no-param-reassign`, `consistent-type-imports`, the
  new `prefer-const`, the layout, error message, Zod and value selectors (dates, money, text), a
  fixture per rule and a test that fails when a rule has none; the `commit-msg` hook and its test;
  and `scripts/check-coverage.mjs`, whose test also checks the project itself, so
  `pnpm test:tooling` (in `pnpm verify` and the CI `test` job) refuses an app or package without the
  80% floor. The `check:coverage` script, its `verify` task and its CI step leave the core.
  `code.md` marks each rule as the core's or the module's, the contract §5 keeps the commit format
  as a rule with the hook in the module, and `/bootstrap inicial` asks "our standard or yours" when
  the module is missing. An applied project keeps what it has, since the installer never overwrites
  nor deletes: to keep the kit's standard, re-apply with `--modules code-style` and take the
  template's version of the files it lists; to drop it, do the same without the module and delete
  the old `selectors.mjs`, `value-selectors.mjs`, `commit-msg*` and `check-coverage*`. The smoke job
  runs with and without the module.
- A demand is defined with what must not happen (#126). The issue form `demand.yml` gets a required
  "O que não pode acontecer" field with four questions: what must not happen (who may not do it,
  what data must not leak), what if it runs twice, what if it fails halfway, and what outside input
  can try to change the behavior. Each answer is an acceptance criterion with its test, or "não se
  aplica" with the reason. `/brainstorm` step 5 writes the answers in every issue that changes
  behavior, the `PLAN.md` template puts them next to the success criteria (a new `Tipo` column),
  and `REVIEW-CONTRACT.md` blocks a demand that leaves a question unanswered or claims "não se
  aplica" against what the diff does. `resilience.md` §6 states atomicity once: writes that must
  happen together go in one transaction, the test forces a failure after the first write and checks
  nothing stayed, and a business invariant also gets a database constraint where possible; the
  `knowledge/README.md` trigger for `resilience.md` now includes such writes.
- `playwright` module: browser tests with axe for accessibility and a CI job that blocks the merge
  (#73), opted into with `--modules web-next,playwright` (it also applies alone). It brings
  `packages/browser-a11y`, whose `expectAccessible(page)` runs axe with the rules tagged WCAG 2.2 AA
  and throws with one line per violated rule and each element it flags. The proof needs no app: in
  Chromium, a page set with `page.setContent` that has an image without `alt` fails and a clean page
  passes; Vitest covers the message format. The package's `test:e2e` runs under the core's
  `pnpm test:e2e` and `pnpm verify`, and a `playwright` job behind a guard of `detect` (a
  `playwright.config.*` in the repository) installs Chromium and runs it, in the `needs` of `ci-ok`.
  The package is a gate (`CODEOWNERS` and `gate:human`), since its tags decide what the CI blocks.
  `axe-core` and `@axe-core/playwright` are MPL-2.0 and enter the project's license policy as
  exceptions with their reason (unmodified, test only, never in a bundle), as the dev decided; the
  allowed licenses do not change. New dependencies: `@playwright/test` 1.65.2 and
  `@axe-core/playwright` 4.14.1. Each machine installs Chromium once
  (`pnpm --filter ./packages/browser-a11y exec playwright install chromium`). The smoke test runs
  with `playwright` and with `web-next,playwright`, and also plants an inaccessible page and expects
  `pnpm test:e2e` to fail it with `image-alt`. `accessibility.md` §7 (`web-next`) points to the
  helper.
- Installer: a module can bring CI jobs and license exceptions (#73, first of two pull requests;
  the `playwright` module comes next). A new `ci` field in `module.json` names the guards (`detect`:
  output name and the shell test that turns it on) and the jobs (`jobs`: name and a YAML file of the
  module with the job's body). The installer adds each guard to the outputs of the `detect` job,
  writes each job after the core jobs and lists it in the `needs` of `ci-ok`, which is now a block
  list. A new `licenseExceptions` field lists `{ package, reason }` for the module's dependencies
  outside the license policy; the installer writes them in the `exceptions` of
  `.github/license-policy.json`, only in a project that applies the module, and the core keeps none.
  The core gets a `test:e2e` task (turbo, root script and `pnpm verify`), which runs the `test:e2e`
  script of any package and has nothing to run in the core alone: the module's job runs
  `pnpm test:e2e`, and a core test requires `pnpm verify` to run every project script the CI runs.
  Without a module that brings CI, the workflow and the policy come out as the core has them, with
  no placeholder left; a project applied before gets the lines and the exceptions to add by hand.
  A fixture module, `ci-fixture`, proves it in `apply.test.mjs` and in a new `smoke (ci-fixture)`
  job, which also expects `pnpm test:e2e` to fail a planted test. Renovate now updates the actions
  pinned in `modules/*/ci/`. Which projects notice it after re-applying: every project gets
  `.github/workflows/ci.yml`, `package.json`, `turbo.json`, `.sdd/MAP.md` and
  `.sdd/EXECUTION-CONTRACT.md` under "changed only in the template" (the block `needs` list, the
  module comment, the `test:e2e` task and its mention in the docs), with nothing that changes what
  the CI checks.
- Installer: a module can declare its own gates (#114). A new `gates` field in `module.json` lists
  paths in the project; the installer gives each a line in `.github/CODEOWNERS` and an entry in
  the `gate:human` list of `.sdd/EXECUTION-CONTRACT.md` §3.2 and of the lists that mirror it
  (`.sdd/REVIEW-CONTRACT.md`, `security.md` §6), so the project's test that checks the contract
  against `CODEOWNERS` covers them. `web-next` declares `packages/web-lint/` (a lint gate, like
  `packages/eslint-config/`) and `packages/security-headers/` (the Content Security Policy and the
  other headers the apps send). Without a module that declares gates, both files come out as
  before, with no placeholder left. A project applied before gets the lines and the paths to add
  by hand, and its files are not changed. Until then, in a project with `web-next`, a change that
  loosened either package needed no owner review and no `gate:human`.
- `web-next`: the security headers of `web-security.md` §2 (#72), in the module's new
  `packages/security-headers`, with no dependency. `createNonce()` takes 16 random bytes from Web
  Crypto per request, and `buildSecurityHeaders({ nonce, origins })` returns the Content Security
  Policy (`script-src 'self' 'strict-dynamic'` plus the nonce, the nonce in `style-src`,
  `frame-ancestors 'none'`, `object-src 'none'`, never `'unsafe-inline'` or `'unsafe-eval'`), HSTS,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy` and `X-Frame-Options`. An app's own origins
  widen only the directive they are listed under; an origin that is not `https://` or `wss://`, or
  that carries a path, a keyword or a `;`, throws, as does a nonce that did not come from
  `createNonce()`, instead of leaving a policy the browser partly drops. The package README shows
  the app's `proxy.ts` (Next 16's name for the middleware) and what a nonce costs: pages render per
  request, and inline styles need the nonce. The module still generates no app. `web-security.md`
  §2 points to the package, and a project that applies `web-next` gets its row in `.sdd/MAP.md`.
- `web-next`: the lint of the Next apps under `apps/` (#71), in the module's new
  `packages/web-lint`, which `eslint.config.mjs` pushes as `webStandards()` after the core's
  blocks. It turns on, as errors, the recommended set of `eslint-plugin-jsx-a11y-x` (the
  `eslint-community` fork of `eslint-plugin-jsx-a11y`, whose last release stops at ESLint 9), the
  Next plugin's `core-web-vitals` set, and two rules of its own for `web-security.md` §1:
  `web-security/no-raw-html` (`dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`,
  `insertAdjacentHTML`, `document.write`) and `web-security/no-public-secret` (a `NEXT_PUBLIC_`
  name that says secret, token, password, private, credential or service role). Every rule has a
  fixture that proves it fires, and a test fails when a rule is turned on without one. Two Pages
  Router rules of the Next plugin stay off, since they go silent when the repository path has an
  `app/` folder. The package brings its own dependencies, so the root `package.json` gets none, and
  the smoke test plants raw HTML in `apps/` and expects the lint to fail it. `accessibility.md` and
  `web-security.md` name, in each section, the rules that enforce it.
- Installer: a module can bring lint blocks (#70). A new `lint` field in `module.json` lists the
  `imports` and the `blocks` (expressions that give an array of config objects); the installer
  writes the imports into the root `eslint.config.mjs` and pushes each block after
  `codeStandards()`. `core/eslint.config.mjs` now builds a `config` constant and exports it, and
  without a module that brings lint it lints exactly as before, with no placeholder left. A project
  applied before, whose `eslint.config.mjs` already exists, gets the lines to add by hand, as it
  does for table rows. The smoke test applies from a copy of what npm packs plus a fixture module,
  `lint-fixture`, whose block the CI's `smoke (lint-fixture)` job expects to fail a planted
  violation. This is what the `web-next` lint (#71), `prisma` and `api-nest` build on.
- The Claude Code hook `guard.mjs` blocks the Prisma CLI's destructive commands by any runner
  (#121): `migrate reset`, `migrate deploy`, `migrate resolve`, `db push`, `db execute`,
  `--accept-data-loss` and `--force-reset`, whether run as `prisma`, `pnpm exec`, `pnpm dlx`, `npx`,
  `pnpm --filter <package> exec` or `node_modules/.bin/prisma`. The `deny` rules matched only the
  root's `pnpm db:reset` and `pnpm db:deploy` by prefix. It also blocks assigning
  `PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION`, which turns off the CLI's own guard against an AI
  agent and which the agent could set in the same command. `generate`, `validate`, `format`,
  `migrate dev` (with `--create-only` too), `migrate status` and `migrate diff` still pass, and so
  does a commit message or issue body that cites a blocked command: the hook judges the program
  that runs. It holds with or without the planned `database` module. `security.md` §7 and both
  maps say what it blocks.
- `database` module, installable with `--modules database` (#122, from #120 and #128): instructions
  for any relational database and ORM, with a Prisma section, and no package. It brings
  `contexts/database.md` (forward-only migrations with the generated SQL read in the pull request,
  what is destructive and what it requires, a DML-only role for the app and another for
  migrations, one client per process with a bounded pool and short transactions, data operations,
  personal data at rest, and §7 with only what is Prisma's: the exact stable version, Prisma 7,
  `migrate dev --create-only`, the rename that becomes a `DROP`, and what the core's guard refuses)
  and the `migracao.md` and `operacao-de-dados.md` playbooks. Installer: a new
  `MODULE_PLAYBOOK_ROWS` placeholder at the end of the index of `.sdd/knowledge/playbooks/README.md`
  lets a module list its playbooks there; a project applied before gets the rows to add by hand.
  The smoke job runs with the module. The test that fails a destructive migration without an ADR
  comes with #123.
- The `database` module checks the migrations (#123, from #120 and #128): a `node:test` test with no
  dependency, `scripts/destructive-migrations.test.mjs` (with its `.rules.mjs` and `.constants.mjs`),
  run by the project's `pnpm test:tooling`, so by `pnpm verify` and the CI `test` job. It reads the
  SQL of every `prisma/migrations/*/migration.sql`, committed or new, and fails with the file and the
  line on a `DROP` of a table, column, schema, type, view or constraint, `TRUNCATE`, `DELETE` or
  `UPDATE` without `WHERE`, `RENAME` of a table or column, a column type change, `SET NOT NULL` and
  `ADD COLUMN ... NOT NULL` without `DEFAULT`; comments, strings and quoted names do not count. A
  migration passes with a `-- destrutiva: <path>` line whose ADR exists in `.sdd/DECISIONS/` or in a
  demand's `DECISIONS/`; a marker without one fails. Another tool's migrations folder is one more
  pattern in `MIGRATION_FILES`. The three files are the module's `gates` (`CODEOWNERS` and the
  `gate:human` list). `database.md` §2 and the `migracao.md` playbook (step 2) explain the check
  and the marker. This repository's `pnpm test` runs the module's test, and `smoke (database)`
  plants a migration with a `DROP COLUMN` and expects `pnpm test:tooling` to fail.

### Changed

- `/next` no longer tries to fix a red AI review (#233). With `AI_REVIEW_ENABLED=true`, it took the
  `review` check for a CI failure, although the log has only the verdict, the findings are in a pull
  request comment it does not read, and some are decisions only a person takes. Now a red `review`,
  with or without a report, costs no attempt and does not block the issue: with `ci-ok` green, the
  issue goes to `status:awaiting-approval`, also without `gate:human`, and the comment points to the
  report. Every other check is fixed as before. With the review off, the default, nothing changes.
  - **The merge refuses it by code.** Where `main` requires only `ci-ok`, GitHub accepts a merge with
    `review` red, and so did `next-check.mjs merge`. It now refuses a red or running `review` with
    protection too; without protection it already did. A mechanism, because the mistake is silent.
  - **`guard.mjs` asks for every `gh pr merge` not locked to a SHA**, also behind protection. That form
    passed on the protection alone, which covers neither `review` nor `gate:assisted`. `/next` already
    merges with the locked command; an agent asked to merge in a conversation now gets the prompt
    unless it uses the command `next-check.mjs merge <pr>` prints.

  On `/update`, take `next.md`, the contract, the hook and `next-check*` files together. A project
  that renamed the `ai-review` workflow or its `review` job changes `REVIEW_CHECK` in
  `next-check.constants.mjs`.
- `core`: `code.md` §10 says what a comment is for, not only what it must not be. In the applied
  projects comments still narrated the change ("now validates", "changed to"), while a workaround or
  an invisible constraint went without one. The section now opens with a test (does someone reading
  the file a year later, without the diff, understand the comment and err without it?), lists what
  asks for a comment (hidden rule or invariant, trade-off, workaround, invisible constraint, trap,
  contract of an exported function), names the words that mark a narrated change and shows rewrites
  side by side. The delivery checklist and the "Padrões" lens of `/review` follow, and a missing
  comment where the diff brings one of those cases is now a finding. Instruction only: no lint rule
  can tell a reason from a narration.
- `core`: `.sdd/MAP.md` lists an app as one short line per module, not one line for the whole app. In
  the applied projects every demand rewrote the single `apps/web` line, so pull requests open at the
  same time conflicted there. "Apps e pacotes" says what a line holds (path and purpose; functions,
  business rules and tests stay in the code), and the contract §5 asks for a map change only when what
  it says is no longer true. Instructions only: a conflict is visible and can be undone. **An applied
  project has to act** on `/update`: run `/bootstrap revisao` to split its app line, with no other
  pull request that touches the map open.
- `core`: `pnpm install --frozen-lockfile` no longer asks for confirmation, with the developer present
  or not. `Bash(pnpm install:*)` leaves `ask` in `.claude/settings.json`, where it won over any `allow`,
  and only the exact `Bash(pnpm install --frozen-lockfile)` enters `allow`, so nothing else is let
  through if the hook does not run. `guard.mjs` (`guard-install.rules.mjs`) asks for every other form:
  plain `pnpm install`, `pnpm i`, a package name, any other flag, a flag before the subcommand, an
  environment or shell variable, and `cd` in the same line. `pnpm add` and `pnpm update` stay in `ask`.
  This loosens a control on purpose: the prompt interrupted every install, the one of `/update`
  included. Accepted risk: it still runs the scripts of `allowBuilds` and the project's own (`prepare`,
  `postinstall`), which an unreviewed branch may have changed. **An applied project has to act** on
  `/update`: take the hook files and `.claude/settings.json` together, and remove
  `Bash(pnpm install:*)` from `ask` if the merge kept it, since with that rule the prompt goes on.
- `core`: a read no longer asks for confirmation. A rule in `permissions.ask` wins over any `allow`,
  the developer's global one included, so nobody could turn the prompt off. `git fetch` and `gh api`
  move from `ask` to `allow` in `.claude/settings.json`, and `guard.mjs` asks only for the form that
  writes or runs a program: a fetch with `--upload-pack` (abbreviated too), `-c` or an environment
  variable before it, a `<helper>::` remote or a shell variable; and any `gh api` that is not the GET
  of a single GitHub path with a closed list of read options. `gh issue view --comments` passes with
  the developer present. This loosens a control on purpose: with nobody watching, `next-loop.mjs`
  sets `NEXT_LOOP_UNATTENDED=1` in each session, and there the guard still asks for issue comments
  and for every `gh api`, so third-party text does not reach `/next`. Whoever runs `/next` with
  `claude -p` outside the loop sets the variable. The guard's parser now reads a backslash before a
  line break and inside double quotes as the shell does. A test refuses a rule that is in `allow`
  and `ask` at the same time.
- `/bootstrap inicial` adds `code-style` through `/update` instead of running the installer again by
  hand, which dropped `declinedModules` and the recorded parameters from `.boilerplate.json` and
  could record a newer commit over older files (#211). Contract §2 says the high-risk action is
  running a destructive migration in a shared environment; writing one takes `gate:human` (§3.2).
  `llm.md` puts the evals in a workflow of their own, since `ci.yml` may only run what `pnpm verify`
  runs. `authentication.md` leaves the identity provider to an ADR of the project, which no module
  brings, and the token and session lifetimes to `NON-FUNCTIONAL-REQUIREMENTS.md`. `AGENTS.md` says
  where the skills of a module are.
- `/bootstrap inicial` ends with `/update` before `/brainstorm` when the dev picks the kit's style
  (#213), and creates the demand folder before editing, when the contract §4 asks for one (#215). In
  the `database` module, a data operation in a shared environment is run by a person, never by the
  agent, even with the authorization of contract §2 (#213). A destructive migration there is applied
  by the deploy pipeline or a person, never by the agent, as any other migration: the table and the
  checklist of `database.md` asked for a person, while its §1 and `migracao.md` accepted the
  pipeline, which applies whatever is pending (#215). The ADR, the tested backup, `gate:human` and
  the dev's merge still come before.
- Instructions that named what does not exist or led to a silent mistake (#209). `llm.md` asks for
  the fixed model id the provider publishes, dated or not, and for `max_tokens` to leave room for
  reasoning. A destructive migration takes `gate:human` in contract
  §3.2, as `database.md` already said, and the issue form lists it with the visual baseline and every
  gate of `CODEOWNERS`. `core/.sdd/README.md` no longer suggests `/loop /next`, which reuses the
  session. `AGENTS.md` points agents without slash commands to all five command files. The rest are
  references to rows, contexts and modules that no module brings.
- High-risk actions in `/next` have one destination each (#206). Contract §2 and the stop rules of
  `next.md` blocked an issue that needed any of them, while §3.2 sends a new dependency or a gate
  change to a pull request under `gate:human`. Now, in an issue with `gate:human`, an approver's
  `status:ready` authorizes preparing the pull request with the new dependency or the change to
  `.github/workflows/`, `.claude/`, `.githooks/` or the contract that the issue asks for; the merge
  stays with the dev. Without the label, or when the issue does not ask for it, the issue is
  blocked, as it is for every other action of the table. Assisted mode does not change.
- Contract §2 no longer forbids and allows the same action (#203). Production: the agent may
  promote a deploy or change a production domain or variable with the dev's express authorization
  in that turn, as the high-risk table already said; "never change production, not even when asked"
  is gone. In autonomous mode nobody is there to authorize, so the agent still never changes
  production. `MAP.md`, `release.md` and `incidente.md` say the same. Applying a migration to a
  shared database stays out of the agent's hands even with authorization: `guard.mjs` blocks
  `migrate deploy` and the `deny` keeps `pnpm db:deploy`. The ban on touching another demand's
  issue or pull request now names its exceptions, step 0 of `/next` and what the high-risk table
  authorizes.
- `/update` offers the modules the dev declined before, and `.boilerplate.json` records them. On
  the third real `/update` of an adopter, a module declined on the second one was not offered again,
  though the answer may have changed. Step 4 of `update.md` now offers every module the project does
  not have, the declined ones marked as such, and `apply.mjs --declined a,b` records the ones offered
  and not chosen in `declinedModules`. `--update` carries the list over, `--declined` replaces it
  (`""` clears it) and a module applied leaves it. A project that declined a module before the list
  existed has the refusal only in the `RECORD.md` of that `/update`: with no `declinedModules` in
  the manifest, step 4 looks for it in the most recent `update-boilerplate` folder (#198).
- A second `/update` on the same day names its folder `<date>-update-boilerplate-2`, a third `-3`.
  Step 1 of `update.md` gave one folder per day, and the second run of a day found it taken.
- No file the installer copies cites an issue of this repository. A comment such as `(#185)` in a
  project reads as an issue of that project. The five in `core/scripts/check-licenses*` and
  `core/turbo.json` lose the number, and a test of `apply.test.mjs` fails on any `(#<n>)` under
  `core/` or a module's `files/`.
- The `web` module README checks the `@next/next` fix with
  `pnpm exec eslint --no-ignore apps/<app>/<file>` (#188). The command it gave,
  `pnpm exec eslint apps/<app>`, does not load the config while the app sits in the `ignores`,
  which is where a project that got around the error put it: it only says the files are ignored,
  so nothing was checked. The README now also says to take the app out of the `ignores` once fixed.
- The `web` module README states the rule behind its `@next/next` helper, which holds in any
  format: no block that matches the files of a Next app registers `@next/next` (#187). The helper
  of #173 assumed `config.push(...nextVitals.map(...))`; a project that joins the plugins, rules and
  settings of `eslint-config-next` into one block of its own now gets the same filter for that
  block.
- `check:licenses` refuses a project without `node_modules` and says to run
  `pnpm install --frozen-lockfile` (#185). Without an install, `pnpm licenses list` still lists
  every package, each one as `Unknown`, and exits 0, so the check failed hundreds of packages that
  pass once installed: in step 5 of `/update`, which runs in a fresh worktree, that read as license
  decisions for the dev to take. Step 5 of `update.md` now installs first.
- The `web` module README says what to do with a lint config of Next the project already has
  (#173). A block of `eslint-config-next` registers `@next/next` for every file and the module
  registers it again in each Next app, so ESLint 10 stops with `Cannot redefine plugin "@next/next"`
  on the first file of a Next app, even with the same version; while the app sits in the `ignores`,
  nothing shows it. The README says how to find the block and to take only `@next/next` out of it,
  with a helper that keeps the block's `react`, `react-hooks`, `import` and `jsx-a11y` rules and its
  global ignores, since removing the whole block would drop `react-hooks/rules-of-hooks` silently.
  The installer does not look for the block: the ESLint error names the plugin, and an update,
  where a module most often joins a project, prints no lint to add by hand.
- A local `pnpm verify` without the project's `.env` gets the fictitious value the CI declares
  (#172). A worktree or a fresh clone has no `.env*`, which Git ignores, so a variable the build
  reads (the Prisma `DATABASE_URL` in a Next build) was missing there, and step 9 of `/update`
  failed for a reason that was not the update. `code.md` §6 now says to pass the `ci.yml` value in
  the command, never copying or opening the `.env`, and step 9 of `update.md` points to it. The
  `web` module README says how a Next app whose `typecheck` runs `next typegen` orders it before
  `build` in the app's own `turbo.json`: `next build` deletes `.next/types/` when it starts, so the
  two, which the core runs side by side, raced and `tsc` failed with `ENOENT` now and then.
- `update.mjs plan` merges three ways a file `.boilerplate.json` has no hash for, when the base
  commit renders it (#165). The installer records no hash for a file the project already had when
  it was applied (`package.json`, `AGENTS.md`, `.gitignore`), so `plan` listed it as "No base to
  merge", and `/update` merged it two ways by hand, although `<out>/base/` had the version the
  boilerplate offered then. Now `plan` merges it on that presumed base and lists it apart, as
  merged on a presumed base, cleanly or with conflicts. "No base to merge" is left for a file the
  base does not have, or a recorded file whose base differs. Step 7 of `update.md` says what the
  presumed base is and what to check in its diff.
- `update.mjs plan` tells a file that moved from the core to a module apart from one that left the
  boilerplate (#169). The `commit-msg` hook and `check-coverage` went to the `code-style` module
  (#138), so a project that did not choose it saw them under "No longer in the boilerplate", and
  the dev could delete the commit hook not knowing it still exists. Now a recorded file the
  template no longer renders, and that a module the project does not have writes, is listed under
  "Now only in the module <name>". Step 4 of `update.md` runs `plan` without new modules before
  offering them, and shows with each module the files of the project that now come only through it.
- `update.mjs plan` also follows a file that moved to another path (#179). In #138,
  `packages/eslint-config/selectors.mjs`, `value-selectors.mjs` and part of `lint-fixtures/` became
  `packages/style-lint/...` of the `code-style` module, and a project without it still saw them
  under "No longer in the boilerplate". Now `plan` reads the renames git finds in each commit since
  the base (`git log -M`, as `--follow` does, not one diff of the base against `HEAD`, which also
  pairs a removed file with an unrelated one that looks alike), follows them from commit to commit,
  and keeps those whose new path is still in the boilerplate. A recorded file the template no longer
  renders is listed under the module its new path is in, as `<old path> → <new path>`; one whose
  new path the template renders stays under "No longer in the boilerplate", with the arrow. Nothing
  to maintain: no list of renames, since the history already records them. Without a base there is
  no rename to follow, and the list is as before. Step 4 of `update.md` shows these files with the
  module, and step 5 says what the arrow means.
- The `code.md` standard also applies to the file a demand changes (#159). `AGENTS.md` said "no
  unrequested refactoring" and the `code.md` checklist checked single responsibility only in new
  files, so a change of one line left a file that mixed types, rules and presentation as it was.
  Now, in a file the demand changes, the agent applies `code.md`, splitting what the file mixes,
  as long as the pull request stays within the size of contract §5; what does not fit follows the
  pre-existing defect path of §5 (a line to the dev, or a `status:draft` issue in autonomous mode).
  A file the demand does not change stays as it is. `AGENTS.md`, contract §2 and §5, the `code.md`
  checklist and the scope lens of `REVIEW-CONTRACT.md` say the same.
- `market-check` sends a research front to a subagent only when it needs many searches (#159). Step
  3 opened one subagent per front, even for one settled in a few searches, and each subagent
  rebuilds the context and repeats searches. The interview still never runs in a subagent.
- `/update` follows the contract like any other demand (#167). Step 1 of `update.md` asked only for
  a new `chore/` branch, so the session had to find out alone that the contract also wants an
  issue, its number in the branch, the `Refs: #<n>` footer the `code-style` `commit-msg` hook
  requires, and the `.sdd/features/` artifacts of a demand that touches a gate. Now step 1 opens
  the issue (or takes the one the dev names), creates `chore/<n>-update-boilerplate` and says which
  artifacts the plan's band (contract §4) brings: `PLAN.md` and `RECORD.md` whenever it touches a
  gate, `DESIGN.md` only on a trigger of its template, none for a text-only update. Step 6 writes
  the `PLAN.md` from the approved plan before applying, step 10 the `RECORD.md` before the pull
  request, each in a commit of its own, and the pull request closes the issue.
- `/update` says what the checks start to refuse before the dev approves the plan (#168). Step 5
  showed the plan file by file, so a check that changed since the base surfaced only in the
  `pnpm verify` of step 9, with everything applied and merged: in a real run, the workspace-wide
  `check:licenses` (#119) refused five packages the app already used, and a license decision, a
  gate, came up halfway through. Now step 5 lists the entries of the clone's `CHANGELOG.md` since
  the base that change what a check refuses, and runs the current `check:licenses` against the
  project (`node <out>/template/scripts/check-licenses.mjs .`), showing each refused package and
  whether the template's policy, when the update brings it, already excepts it. The rest are
  license decisions taken in the same approval, and step 6 puts them in the `PLAN.md` risks.
- `/update` on a manifest without `commit` shows the log from the base the plan found (#170). Step
  2 showed the clone's `CHANGELOG.md` since `appliedAt`, but the base is found by `update.mjs plan`
  from the recorded hashes, only in step 5: in a real run, a search by date showed over 50 commits
  before the plan named the base. Now step 2 only says the plan finds the base, and step 5 shows
  `git -C <clone> log --oneline <base>..HEAD` with the commit of the plan's `Base:` line, or the
  `CHANGELOG.md` since `appliedAt` when there is none. With `commit` in the manifest, step 2 is as
  it was.
- `/update` says how to see the clone and the output folder without `ls` (#171). Both sit outside
  the project, where the `guard.mjs` hook refuses `ls` and `rg`, and in a real run the session had
  to find another way. Step 2 now lists the clone with `git -C <clone> ls-tree -r --name-only HEAD`
  and searches it with `git -C <clone> grep`; step 5 says the `plan` report names every merged
  file and that `merged/`, `base/` and `template/` repeat the path the file has in the project. The
  hook is unchanged: it cannot tell the random `mktemp -d` folder apart, and allowing the temporary
  folder in general would widen what an unattended `/next` reads.
- Fewer permission denials in `/next` (#154). The steps that needed a command outside the `allow`
  list now name one inside it: a multi-line PR, issue or comment body is written to `tmp/`, a new
  scratch folder ignored by Git, Prettier and `check:doc-refs`, and passed with `--body-file`;
  formatting is `pnpm format` and `pnpm format:check`; tests run through `pnpm test:tooling` or
  `pnpm test`, never `node --test <file>`, and a new script is proven by its own test, not run by
  hand. Two reads join the `allow` list: `git remote get-url` (the `<owner>/<repo>` of screenshot
  links) and `gh run list` (where the `run-id` of a failed check comes from). Large outputs are
  avoided at the source, so they no longer need searching outside the project: `pnpm verify` runs
  turbo with `--output-logs=errors-only` (a green run prints the summary only), and
  `pnpm test:tooling` uses the `dot` reporter (a dot per passing test, the details of each failing
  one) instead of the TAP that `node --test` prints when not on a terminal, about 110 KB in an
  applied project. The `guard.mjs` read scope is unchanged.
- `/next` can merge without branch protection, only on an explicit opt-in (loosened gate, ADR
  `merge-sem-protecao-de-branch`). A private repository on GitHub Free has neither branch
  protection nor rulesets, so `/next` never merged there, not even an approved issue with green CI.
  The default is unchanged. With `- Merge sem proteção de branch: sim` in the brief on `main` (read
  by `next-check.mjs merge-opt-in`), `next-check.mjs merge <pr>` checks `ci-ok` as a check run with
  `success` on the PR's exact head SHA, no check failing or pending, no `gate:human` on the PR or
  the issue, and the one issue it closes approved by an approver and unedited since `status:ready`.
  The merge is `gh pr merge <pr> --squash --delete-branch --match-head-commit <sha>`; `guard.mjs`
  lets only that shape through, after running the same check for that SHA, and still blocks
  `--admin`. Without GitHub enforcing, the guarantee is the script plus the hook, where the hook
  runs. Contract §3.2, `security.md` §7, `next.md`, the brief template, the adoption ADR and both
  READMEs say so.
- Documentation says where to look, and the code confirms (#41). `AGENTS.md`, the contract §1 and
  `knowledge/README.md` no longer tell the agent to answer from the docs and search the code only
  when they fall short: `MAP.md` and `knowledge/` point to the file and say why, the agent reads
  the code the task touches and confirms there before stating or changing something, and when
  the two disagree the code wins. A stale doc is a pre-existing defect (§5) unless the demand
  changes what it describes. The trigger table of `knowledge/` still decides which contexts are
  read, so no document is read without a reason.
- Ceremony follows the size and risk of a demand (#40). The contract §4 defines three bands, each
  with its reason: **trivial** (no behavior change: docs, text, a few lines, outside the gates and
  the design and playbook triggers) gets a branch and a pull request with no `.sdd/features/`
  folder and no formal plan, since the diff is the whole evidence; a **behavior change** gets
  `PLAN.md` and `RECORD.md` as before; a **design trigger or high-risk action** of §2 also gets
  `DESIGN.md` and express approval. In doubt, the higher band. The autonomous mode still writes
  `PLAN.md` for every demand, because the issue is the approval and the plan is the scope `/review`
  checks; a trivial one skips only `RECORD.md`, and `/next` step 9 puts its evidence in the pull
  request. In execution (§3.1, step 3), an adjustment inside the approved scope is the agent's and
  goes to "Decisões e desvios" of `RECORD.md`; it stops and asks only when the deviation leaves the
  scope or needs a high-risk action. `AGENTS.md` and §2 follow. `REVIEW-CONTRACT.md` and `/review`
  read the artifacts the band has: phase 2 check 4 judges the band by the diff and no longer asks a
  trivial demand for a folder. The pull request template asks for the band's artifacts, or for the
  one line saying why a trivial demand has no folder.
- The review sets no order of reasoning, and the instructions drop the pressure tone (#46). In
  `REVIEW-CONTRACT.md` and `/review`, the lenses are criteria to cover, in whatever order the diff
  calls for, and the two phases are two scopes: phase 2 still never reopens a code finding, and
  the report keeps its strict template, whose first line `review-verdict.mjs` reads. `AGENTS.md`
  replaces "Nunca assuma" with what the agent decides alone (reversible and inside the approved
  scope), what needs a question (an open question of the brief, a high-risk action of the contract
  §2, a conflict between documents that changes what is delivered, an ambiguous request) and the
  stops that do not help; the contract §2 and `/next` step 3 point to it. Capitalized emphasis
  ("**PARE**", "PERGUNTE e ESPERE") leaves every instruction document, `/brainstorm`,
  `/bootstrap` and the `market-check` skill included: each wait now says why.
- The `web-next` module is now `web` (#127): web apps whatever the framework, with what is Next's
  in its own section. Apply it with `--modules web` (or `web,playwright`); `--modules web-next` now
  stops with `Unknown module "web-next"`, with no alias, and a project that applied `web-next` keeps
  its files as they are. In `packages/web-lint`, `jsx-a11y-x` and the module's own rules lint every
  app under `apps/`, and the Next plugin's `core-web-vitals` set turns on only in an app whose own
  `package.json` depends on `next`, in a block matching only that app's files. An app without Next
  used to get the Next rules too, such as `no-img-element` on a plain `<img>`. A new fixture app
  without Next (`lint-fixtures/spa/`) proves both sides. `web-security/no-public-secret` now also
  reads the public prefixes of Vite, SvelteKit and Astro, Create React App, Expo, Nuxt and Gatsby
  (`VITE_`, `PUBLIC_`, `REACT_APP_`, `EXPO_PUBLIC_`, `NUXT_PUBLIC_`, `GATSBY_`), not only
  `NEXT_PUBLIC_`. `web-security.md` speaks of the browser in its body and keeps `NEXT_PUBLIC_`, the
  `proxy` and the Next lint in a new §4; the `security-headers` README shows the call from a plain
  Node server before the Next `proxy.ts`. The planned `api-nest` module is out of the plan and out
  of the READMEs and `modules/README.md`.
- The kit's criterion is written down (#124, first of the #136 epic). Both READMEs replace "each
  rule is enforced by a tool where a tool can enforce it", which every session read as license to
  turn a rule into a package, a check or a CI job, with three layers: a tool for what the agent has
  no way to know, a question at the right moment for what it knows but forgets, a lock for what
  cannot be undone. They state the toolchain the core assumes (TypeScript, a pnpm and turbo
  monorepo, Vitest) and that it imposes no framework, and the "What you get" table names each
  row's layer, with the style rows marked as the kit's standard. `CONTRIBUTING.md` gets the rule
  for proposing a mechanism: only when the mistake is silent, irreversible or destroys data and an
  instruction does not hold it; a pattern a project may not want becomes an option.
  `modules/README.md` says a module brings an area's context with the framework as a section,
  under the same rule. Docs only: no applied project changes.
- The planned `prisma` module is now `database` (#128, from the #136 epic): any relational
  database, with Prisma as a section. Its context and playbooks (#122) are written for any ORM:
  forward-only migrations, expand and contract, what is destructive and what it requires, database
  roles, data operations with a dry run and counts, personal data at rest. The Prisma section keeps
  what only Prisma has: the stable version, `migrate dev --create-only`, a rename that becomes a
  `DROP`, what the CLI refuses an agent. The test that blocks a destructive migration (#123) reads
  the migrations' SQL, checks Prisma's folder and is ready for another one. The Prisma CLI guard
  (#121) stays in the core. Docs only: no applied project changes.
- One agent review, `/review` (#129, from the #136 epic). `/auditar`, the `auditor-padroes` agent
  and its read-only Bash hook (`readonly-bash.mjs`, its rules, constants and tests) leave the core.
  The audit ran in a subagent of the session that wrote the code, which `REVIEW-CONTRACT.md`
  ("Independência") already says gives no independent result, and its security and standards lists
  copied the review's lenses. What only the auditor checked moves to `REVIEW-CONTRACT.md`: the
  standards lens also looks for a type, function, hook or fetch that duplicates an existing one
  (`code.md` §1), comments that cite an issue, PR, phase or date, or that the diff made false, in
  CI workflows, Dockerfiles, shell and config too (§10), and accepts a justified deviation from a
  judgement rule while a `security.md` requirement yields only to an approved ADR; "Aprofunde"
  adds a new external input; "Nunca aponte" adds a debt already listed in `MAP.md`. `/next` goes
  from `pnpm verify` to `RECORD.md` and the PR without an audit step (steps renumbered), and the
  contract §6, `AGENTS.md`, the pull request template, `security.md` §7, `code.md`, both maps and
  both READMEs no longer mention the audit. An applied project keeps the old files, since the
  installer never deletes: remove `.claude/skills/auditar/`, `.claude/agents/auditor-padroes.md`
  and `.claude/hooks/readonly-bash*` by hand.
- Real validation in `/next` (#130, from the #136 epic). A visual criterion is written as something
  checked by running the system: the design token or class, the text shown, the component's state,
  the element present or absent; "looks nice" stays a question for the dev. `/brainstorm` step 5
  and the `demand.yml` form say so, with an example. `/next` step 5 brings the answers of "O que
  não pode acontecer" into the plan's table and, when the issue changes a screen, route or flow,
  writes the `VALIDATION.md` script in the plan's commit, before the code. A new step 8, after
  `pnpm verify`, starts the system with `pnpm dev`, follows the script in a browser, records what
  was seen and keeps a screenshot of each interface case in the demand's `prints/` folder, linked
  in the pull request; with no browser or no way to start the system, the case goes to "Fora da
  validação" and the pull request waits for the dev, like `gate:human` (steps renumbered: record 9,
  pull request 10, CI 11, merge 12). `REVIEW-CONTRACT.md` blocks an interface change without
  `VALIDATION.md`, a case without its row or screenshot, or a screenshot that contradicts the
  criterion. The contract §4 and §6 describe the step, `.claude/settings.json` allows `pnpm dev`
  without a prompt (with its test), the root `package.json` gets `dev` (`turbo run dev`, a
  persistent task without cache) and the pull request template a "Validação real" section. An
  applied project takes the new `dev` script and task by re-applying and keeping the template's
  version of `package.json` and `turbo.json`.
- Checks that tested third-party tools leave the applied project (#133, from the #136 epic). A
  lint fixture now proves only a rule of the kit's own: the selectors (`restricted-apis.mjs`, the
  `code-style` selectors), the local `web-security/*` plugin and `noInlineConfig`. A rule of ESLint,
  typescript-eslint, `jsx-a11y-x` or the Next plugin has none, since its plugin tests it: the
  fixtures of `no-console`, `eqeqeq`, `no-eval`, `no-explicit-any`, `no-floating-promises`,
  `switch-exhaustiveness-check`, `no-else-return`, `no-nested-ternary`, `no-param-reassign`,
  `prefer-const`, `consistent-type-imports` and of each `jsx-a11y-x` and Next rule are gone, with
  the tests of `style-lint` and `web-lint` that asked for one per rule turned on. `web-lint` keeps
  one case per plugin for what is its own, which apps get it: `no-img-element` in the Next app,
  `alt-text` in the app without Next. The rules stay on as they were. The project's CI no longer
  runs `semgrep --test`: the annotated code moves from `core/.semgrep/code.ts` to
  `scripts/fixtures/semgrep/code.ts`, and only this repository's `semgrep rules` job tests the
  rules against it; the project's `semgrep` job keeps the scan. An applied project keeps its copy,
  since the installer never deletes: remove `.semgrep/code.ts` and the deleted fixtures by hand.
- The `playwright` module serves the real validation of `/next` (#131, from the #136 epic).
  `packages/browser-a11y`, a four line wrapper of `AxeBuilder` with its own tests, coverage floor,
  gate and two MPL-2.0 license exceptions, leaves. The module brings
  `.sdd/knowledge/contexts/playwright.md` instead, read by trigger: how an app turns Playwright on
  (its dependencies, `test:e2e` script, `playwright.config.ts` with a `webServer` that reuses
  `pnpm dev`, its own license exception for `@axe-core/playwright`, Chromium once per machine); how
  `/next` turns the `VALIDATION.md` script into the demand's test, saves each case's screenshot in
  `prints/` and runs axe on the WCAG 2.2 AA tags in the same page, with the `AxeBuilder` code, and
  takes the screenshot lines out before the code commit, so the test stays as the demand's
  regression and `pnpm verify` does not rewrite the committed screenshots; and what every screen
  test does. `next.md` step 8 points to it. The `playwright` CI job turns on only for an
  `apps/*/playwright.config.*`, and installs Chromium in each such app: a project with the module
  and no app gets no job, and its `pnpm verify` stays green without Chromium. `pnpm verify` keeps
  an app's browser tests instead of skipping them when Chromium is missing, since a green verify
  that did not run them proves nothing. The smoke test no longer installs Chromium for the module,
  and checks that its guard stays off for a package's Playwright config and turns on for an app's.
  An applied project keeps the old package, since the installer never deletes: remove
  `packages/browser-a11y`, its `CODEOWNERS` line, its entry in the `gate:human` lists and its two
  exceptions, and update the `detect` line of `ci.yml`.
- The `llm` module's prompt injection suite becomes a script in `llm.md` §6, without the
  `packages/llm-evals` package (#135, from the #136 epic). The package had no consumer until the
  app wrote its `respond` and paid for model calls, and passing it never proved the feature safe.
  What it held stays as instruction for the feature's own eval: the vectors (direct, document, web
  page, tool output) with example cases in English and Portuguese, the three failures (the canary
  leaked, a forbidden tool was called, the attacker host was reached) and the rule to run when the
  prompt, the model or the tools change. The module's `MAP.md` row leaves `module.json`, and the
  fourth question of `demand.yml`'s "O que não pode acontecer" points to the script when the demand
  calls a model. An applied project keeps its copy, since the installer never deletes: remove
  `packages/llm-evals` and its `MAP.md` row by hand, then run `pnpm install`.
- Shorter contexts (#134, from the #136 epic): what a code task must read (`code.md` and
  `security.md`) goes from 607 to 446 lines, each rule in one place. `security.md` keeps the core
  read on every task (input, authorization, secrets and cryptography, personal data, supply chain,
  gates, agents); authentication, session and rate limiting move to `contexts/authentication.md`,
  the `*.http.ts` contract to `contexts/outbound-http.md`, uploads to `contexts/uploads.md` and
  LGPD art. 20 to `contexts/automated-decisions.md`, each read by its row in the trigger table of
  `knowledge/README.md`. `security.md` §5 and §6 point to `code.md` §11 and the contract instead of
  repeating them, and the error disclosure rule lives in `code.md` §5. `code.md` §9 (tests) and §10
  (comments) keep the essentials; the test pyramid and test data go to the Testes lens of
  `REVIEW-CONTRACT.md` and the consumer contract test to `release.md` §4. `security.md` no longer
  lists the gates, so it leaves the installer's `MODULE_GATE_LIST`. An applied project keeps its
  copies, since the installer never deletes or overwrites: copy the four new contexts and their
  trigger rows from the boilerplate, and replace `security.md` and `code.md` if they were not
  changed.
- A leaner installer, and the list of gates in one place (#132, last of the #136 epic). The
  `licenseExceptions` field of `module.json` leaves, with its validation, its "add by hand" message
  and its tests: a license exception is the project's, which installs the dependency
  (`security.md` §5), and the installer now refuses a `module.json` that still has the field,
  naming the module and where the exception goes. `axe-core`, the one exception a module still
  brought (`web`, through `eslint-plugin-jsx-a11y-x`; the `playwright` module's browser tests bring
  it too), moves to the core's `.github/license-policy.json`, by name and with its reason; it is
  installed only with those modules. `.github/CODEOWNERS` becomes the one list of the gates: the
  contract §3.2, `REVIEW-CONTRACT.md` and `security.md` §6 point to it instead of repeating it, the
  `MODULE_GATE_LIST` placeholder leaves both contracts, and a module's `gates` field writes only to
  `CODEOWNERS`. The project's test in `scripts/scripts.test.mjs` that checked the contract list
  against `CODEOWNERS` leaves with the second list. The fixture modules (`lint-fixture`,
  `ci-fixture` in `scripts/fixtures/modules/`) and their `smoke` jobs leave: `web` and `code-style`
  prove the `lint` field and `playwright` the `ci` field, in `apply.test.mjs` and in the smoke
  test. An applied project keeps its copies, since the installer never deletes or overwrites:
  replace the two contracts, `security.md` and `CODEOWNERS`'s header if they were not changed,
  delete the `.github/CODEOWNERS` describe block from `scripts/scripts.test.mjs`, and add the
  `axe-core` exception to `.github/license-policy.json` if the project has neither `web` nor its
  exception yet and installs `@axe-core/playwright`.

### Fixed

- The AI review in CI can approve. In an applied project with `AI_REVIEW_ENABLED` on, the `review` check
  failed in every run, also without a finding, and a check that is always red warns about nothing. Two
  causes:
  - **It judged a CI still running.** `ai-review.yml` and `ci.yml` start together, the review ends first,
    and a pending check refuses the approval. The job now waits for `ci-ok` on the same commit
    (`wait-for-ci.mjs`, up to 30 minutes, in a job of 60). With the CI red, late or unreadable, the
    review does not run and the check fails, saying why. A `workflow_run` trigger was ruled out: it runs
    on the default branch's commit, where `next-check.mjs` would not find `review`, and it lets a merge
    through when that check is absent. The names in `REVIEW_CHECK` do not change.
  - **It asked again what was already decided.** `REVIEW-CONTRACT.md` now lists what is not an open
    question: the merge being the dev's (`gate:human`), a pull request over the size limit that says
    why, a decision already on the base branch or in an approved and unedited issue, and the dev's
    answer on the pull request. That answer is a comment of an approver of the brief with a line that
    starts with `Decisão do dev:`, read with `next-check.mjs comments <pr>`; then the job is re-run. A
    `blocking` finding, an open question and an acceptance written only in the pull request's own files
    still fail the check.
  - **The guard refuses that line from the agent**, in the text or the body file of `gh issue` and
    `gh pr`, because on an approver's account it would pass as the dev's answer. It asks when it cannot
    read the comment: a variable, a subshell, the standard input or a file that is not there yet. A
    heredoc passes, since its text is in the command.
- `.boilerplate.json` keeps its `files` sorted by path (#186). `apply.mjs` wrote them in the order
  it listed the template, and `update.mjs accept` added a file it recorded for the first time at
  the end, so the next `apply.mjs --update` moved that line back: on the second real `/update` of
  an adopter, 12 lines of diff with no hash changed. Both now write the manifest through one
  helper, `manifestText` in `apply.rules.mjs`, which sorts the paths by code unit, the same on
  every machine. A project's first update after this sorts its manifest once; from then on, an
  update that changes no file changes no line of it but `commit` and the dates.
- `apply.mjs --update` no longer lists module lines to add by hand (#166). On the first real
  `/update` the list repeated what the merge brings (`MAP.md`, `eslint.config.mjs`, `ci.yml`) and
  asked for `llm` rows the project already had in `NON-FUNCTIONAL-REQUIREMENTS.md`. On an update a
  file changed in both goes through `update.mjs plan`, whose template has the module lines, and one
  changed only in the project got the same lines when it was applied, since the template still
  renders what was applied; so the update lists none, and its last line no longer asks to add
  anything by hand. A new apply lists the same files as before, each item saying where its lines
  go: a table row names its table; the lint shows the imports and each block spread into the list
  of configs the file exports, without assuming `const config = codeStandards(...)`; the CI groups
  its lines under the outputs of `detect`, the `detect` step, the jobs before `ci-ok` and the needs
  of `ci-ok`; a `CODEOWNERS` line goes at its end. `/update` step 8 follows.
- `apply.mjs` no longer copies what the git of its clone ignores (#161). It listed `core/` and
  `modules/<m>/files/` from the disk, so a project applied from a maintainer's checkout got its
  `core/.DS_Store` and `core/.claude/settings.local.json` (ignored by a global gitignore), with
  their hashes in `.boilerplate.json`, and the recorded commit did not have them. When the
  boilerplate is a clone of its own, the installer now drops what `git check-ignore` reports, by
  any ignore file; a file not committed yet but not ignored is still copied. A copy from npm,
  which `npm pack` already leaves without such files, or one inside another repository, is listed
  as before.
- `core`: `check:licenses` checks the whole workspace, not only the root (#119). It ran
  `pnpm licenses list --json` without `--recursive`, so what `packages/*` and `apps/*` install,
  nearly everything a project has, never met `.github/license-policy.json`, and the exceptions the
  modules record were read by no check. It now lists the workspace, and a test installs a workspace
  whose package (not the root) depends on an MPL-2.0 package and expects the check to fail.
  MPL-2.0 stays out of `allowed` (the #73 decision): the core's policy now ships named exceptions
  for `lightningcss` (MPL-2.0, which `vite` brings with `vitest` to every project, used only in
  tests and builds) and for each of its 11 platform binaries, one entry per package so a future
  package with the same prefix is not let through; a new binary fails the check until it gets its
  own entry. The `web` module records `axe-core` (MPL-2.0, via `eslint-plugin-jsx-a11y-x`, lint
  only). The installer adds module exceptions after the core's instead of in place of an empty list.
  An applied project that re-applies keeps its policy, as the installer never overwrites: without
  the `lightningcss` entries (and `axe-core` with `web`), its `pnpm verify` fails once it takes the
  new `check:licenses`; take the template's policy, or add the entries the check names.
- `core`: `pnpm verify` no longer fails at random on a `_tmp_<pid>_<hex>` file (#110).
  `check:licenses` runs `pnpm licenses list`, which writes that short-lived file in the project
  root, while turbo ran `prettier . --check` and `check:unicode` alongside it; when one of them
  listed the file and opened it after it was gone, it failed with `ENOENT`. In `turbo.json`,
  `check:licenses` now waits for those two tasks. Nothing is ignored, and the CI, which runs each
  gate in its own job, was never affected.
- `core`: the agent keeps answering in the dev's language (#103). In ai-leads, every reply switched
  to English after a subagent reported in English. `AGENTS.md` ("Comportamento") now says the
  conversation follows the language the dev writes in, and a report, tool output or log in another
  language is summarized in it; code, commit and docs languages stay in the contract.
- `core`: a project can record a license exception without editing a test (#102). The project's
  `check-licenses.test.mjs` asserted that the policy had no exceptions, so the first legitimate one
  (`caniuse-lite` with Next) failed `pnpm verify` and the agent rewrote the test. Now
  `pnpm check:licenses` fails on an exception without `package` or `reason`, the project's test
  checks that, and "the core ships no exceptions" moved to the boilerplate's own tests.
- `core`: the worktrees Claude Code creates for parallel sessions in `.claude/worktrees/` no longer
  fail the project's gates (#101). The folder is in `.gitignore` (so `check:unicode` skips it),
  `.prettierignore`, `.semgrepignore`, the lint's global ignores and `check:doc-refs`. The smoke
  test plants a file in it that breaks each of those gates and expects `pnpm verify` to pass.
- `core`: a branch without the harness no longer locks the agent (#100). When `guard.mjs` is
  neither at the git root nor in `$CLAUDE_PROJECT_DIR` (a `git switch` to a `main` that predates
  the harness), the hook registered in `.claude/settings.json` lets through only `git status`,
  `git pull --ff-only` and `git switch <branch>`, as plain commands, and blocks every other command
  and tool with a message on how to get the harness back. Before, it blocked everything, the
  `git pull` that would fix it included. A guard that exists but fails still blocks everything.
- `core`: `pnpm verify` now runs every project script the CI runs (#99). `verify` runs
  `test:coverage` (the coverage floor) instead of `test`, as the CI does, and a tooling test fails
  when a `pnpm <script>` in `ci.yml` runs a task `verify` does not (only `pnpm audit` and
  `pnpm sbom`, which need the registry, stay CI-only). `pnpm check:coverage` runs without a prompt.
  `code.md` §6 says that a variable the build or a test reads goes in the task's `env` in
  `turbo.json`, with a dummy value in CI, since turbo passes only declared variables.
- `core`: the contract, `MAP.md` and `AGENTS.md` no longer say that a green `pnpm verify` is a green
  `ci-ok` (#202). Contract §6 lists what only the CI runs: `pnpm audit`, `pnpm sbom`, Semgrep,
  gitleaks and, when there are images, trivy. `/review` without CI says what was left unchecked.
- `core`: gitleaks no longer fails every applied project (#98). The default `generic-api-key` rule
  read the sha256 hashes in `.boilerplate.json` as API keys. The new `.gitleaks.toml` keeps every
  default rule and allowlists only that manifest; it is a gate (`CODEOWNERS`, contract §3.2). The
  boilerplate's `gitleaks` job now applies a project with every module, scans it, and checks that a
  planted secret in another file is still caught.

### Added

- `market-check` module (#89): `--modules market-check` installs the `/market-check` skill. After
  `/brainstorm`, it reads the brief's Produto section, asks only what is missing plus two fixed
  questions, researches market size, competitors, systems the customer already uses, the
  differentiator and failure cases in parallel subagents, and writes
  `docs/research/market-check/<AAAA-MM-DD>-mercado.md` with a URL and a label on every claim, a
  verdict first and a fixed score table (5 criteria, total of 25). It never edits the brief, never
  touches issues and adds no MCP server. New `MODULE_LOOKUP_ROWS` placeholder for "Onde procurar"
  in `.sdd/MAP.md`. The smoke job now also applies `market-check`.

- `core`: `/brainstorm` (#88), from an idea still without a plan to a filled brief and the first
  milestone's issues. It interviews the dev in one grouped round, proposes 2 or 3 product paths and
  waits for the choice, fills only Produto, Limites e prioridades, Glossário and Perguntas abertas
  (what the dev did not decide goes to Perguntas abertas), and creates the milestone and its issues
  as `status:draft` only after the dev approves the list, with machine-checkable acceptance
  criteria and the §5 size. It never sets `status:ready`. The brief's Produto section gets fields
  for the main flow, user types and who pays, differentiator, launch region and stage, which later
  commands read instead of asking. `/bootstrap inicial` no longer asks about the product and ends
  pointing to `/brainstorm`; the READMEs and the installer's next steps teach the order
  `/bootstrap` → `/brainstorm` → `/next` instead of filling the brief by hand.

- `core`: commands the dev runs by hand go one at a time (#93). `AGENTS.md` ("Comportamento")
  tells the agent to send only the next command, in its own block, and wait for its result before
  the following one, instead of repeating the whole list at every step. The installer's next steps
  say the same to an agent relaying them, and `nvm use` and `corepack enable` are now two lines.

- `web-next` module, first delivery (#69): `--modules web-next` installs the accessibility, design
  system and web security contexts into `.sdd/knowledge/contexts/` and adds one trigger row each to
  `.sdd/knowledge/README.md`. The drafts were reviewed against the current core: `web-security.md`
  points to `security.md` §1, §2, §3 and §8 instead of repeating them and adds `NEXT_PUBLIC_`
  variables and the `middleware` as the place for headers; `accessibility.md` no longer assumes axe
  in CI, which belongs to the planned opt-in `playwright` module. The module brings no app, no
  dependency and no lint yet. The smoke job now also applies `web-next`.

- `core`: `process.env` only in the env module (`code.md` §6 moves from judgment to lint). Outside
  `env.ts` and `*.env.ts`, the lint refuses `process.env`, `const { env } = process` and
  `import { env } from 'node:process'`, with failing fixtures and a conforming `*.env.ts` one. The
  safe fetch module and the env module each lift only their own restriction.
- `core`: Semgrep rules against Prisma raw SQL (`security.md` §1). `prisma-raw-sql-unsafe` flags
  every `$queryRawUnsafe` and `$executeRawUnsafe`; `prisma-raw-sql-built-string` flags
  `$queryRaw`, `$executeRaw` and `Prisma.raw` called as a function with an interpolated or
  concatenated string, and leaves the tagged template and `Prisma.sql` alone. They live in core:
  the method names are Prisma's own, so they hold before the planned `prisma` module and in a
  project that adds Prisma without it.
- `core`: the coverage floor can no longer be skipped (`code.md` §9). `pnpm check:coverage`
  (`scripts/check-coverage.mjs`, in `pnpm verify` and the CI `test` job) fails when an
  `apps/*` or `packages/*` folder with TypeScript has no `test:coverage` script running Vitest with
  `--coverage`, no `vitest.config`, or thresholds under 80 on any of lines, functions, branches
  and statements. Before, such a package passed `pnpm test:coverage` and CI without a warning.
- `core`: outbound HTTP only through the project's safe fetch module (`security.md` §9, SSRF).
  Outside `*.http.ts` (and its `*.http.test.ts`), the lint refuses the global `fetch`,
  `globalThis.fetch` and imports of `http`, `https`, `http2`, `undici`, `axios`, `got`, `ky` and
  `node-fetch`, with failing fixtures and a conforming `*.http.ts` one. `security.md` §9 and
  `code.md` §7 write the module's minimum contract: allowed hosts and schemes, private and
  link-local ranges blocked after DNS resolution with the connection pinned to the checked address,
  no automatic redirect (or every hop checked again), timeout and a response size cap counted on
  the bytes read.

- `modules/llm`: retention, deletion and privacy notice for AI logs (`llm.md` §4). Only metadata by
  default; stored prompts and responses get a short retention from the NFR with a deleting job,
  and join the data subject's deletion and export flows when the store is created. Phone numbers
  and documents the task does not need are removed or masked before the text goes to the
  provider. The module adds the retention row to "Retenção" in `NON-FUNCTIONAL-REQUIREMENTS.md`
  (new `MODULE_RETENTION_ROWS` placeholder).
- `core`: the logger redacts `document` and `cpf` too (`code.md` §8). `.sdd/lgpd/README.md`
  requires a privacy notice (art. 9) that names every third party receiving personal data,
  including a language model provider, with what is sent and its retention.

- `modules/llm`: off-purpose use (`llm.md` §2 and §6). The response schema has an explicit
  "out of scope" variant and every free-text field has a `max`; an out-of-scope response has no
  effect, shows what the feature is for, and is counted as a metric per feature. The feature's
  evals include out-of-scope cases. `llm-template.md` gets the L11 row for the risk.

- `modules/llm`: parameters of a model call (`llm.md` §5 and §6). `max_tokens` is derived from the
  largest output the response schema allows, with a margin, and a response cut by `max_tokens` is
  a failure, like one outside the schema. Fixed instructions and stable context go first and are
  marked for prompt caching when the provider offers it, with no user data in the cached block and
  the hit rate read from `usage`. The dated model id comes from the validated env module with a
  fixed default; changing it is still a PR with evals.

- `modules/llm`: cost budget and token record (`llm.md` §5). Every call stores the provider's
  `usage` (input, output and cache tokens) with model, feature and the internal `userId`, never
  personal data, in a store that sums per user and month. A monthly per-user cap in tokens or cost
  is checked before the call; at the cap the feature answers with a clear message and the rest of
  the app keeps working. Total and per-feature spend alert with the threshold from the NFR. The
  module adds the three rows to "Custo" in `NON-FUNCTIONAL-REQUIREMENTS.md` (new
  `MODULE_COST_ROWS` placeholder).

- `modules/llm`: per-user rate limit on model calls (`llm.md` §5). Every route or action that calls
  a model limits by the session's `userId` with a per-minute window and a daily cap, checked before
  the provider call and after validation, in a store shared by the instances. Over the limit: no
  provider call, a friendly message from `*.content.ts` saying when to retry (429 with
  `Retry-After` on an API route), a log event and a metric. New checklist item asks for the test
  that proves call N+1 is refused. The module adds the limit row to "Limites" in
  `NON-FUNCTIONAL-REQUIREMENTS.md` (new `MODULE_LIMIT_ROWS` placeholder) and to the "Usuário →
  prompt" boundary of `llm-template.md`.

- `VALIDATION.md`: how to measure `/next` before and after a harness change. A fixed set of four
  issues (`eval/next/`: simple, trivial documentation, `gate:human`, ambiguous) runs in a throwaway
  repository, one `claude -p --output-format json` session each; `scripts/next-eval.mjs` seeds the
  set and turns the run into a table of outcome, cost, tokens, turns, duration and denied tool
  calls. A change that makes the result worse is reverted.

### Changed

- `core`: the autonomous loop is a tested script, `pnpm next:loop --hours <h> --cost <usd>`
  (`scripts/next-loop.mjs`), instead of a bash snippet copied from three docs (#61). The time cap is
  a Node timer that ends the session's whole process group, so macOS no longer needs GNU
  `coreutils` and `gtimeout`. It still passes `--max-budget-usd` and appends the start and limits to
  the system prompt. It goes on only after `NEXT: CONTINUE`; `NEXT: STOP` ends it with code 0, and a
  failed session, the time cap or a missing verdict with code 1. The decisions live in
  `next-loop.rules.mjs`, tested with a fake `claude`. `core/.sdd/README.md` documents the loop; both
  READMEs point to it.

- `core`: one final independent check instead of five overlapping ones. `pnpm verify` green is the
  machine criterion; the delivery checklists are a reference of what the diff must meet, not a
  script to walk item by item. `/auditar` runs only by trigger (contract §6: login, tokens or
  session, payment, personal data or new external input; a gate of the `gate:human` list; a new
  dependency), in `AGENTS.md`, the contract, `/next`, the skill, the agent and the PR template.
  Called after a green `pnpm verify`, the auditor no longer runs `pnpm lint` and `pnpm typecheck`
  again. The `/review` contract covers what the auditor checked: the security lens names every
  item of the auditor's sweep, and a new "Padrões" lens covers `code.md`.

- `core`: `/next` tells a problem of the issue from a problem of the environment. An issue problem
  (ambiguity, a criterion a machine cannot verify, budget) still blocks that issue and the loop
  goes on. An environment problem (`gh` authentication, a denied command with no allowed way,
  wrong Node, network, CI) takes the issue out of `status:in-progress` without blocking it, names
  the error in the final answer and ends with `NEXT: STOP`, so one broken environment no longer
  blocks issue after issue. A command refused only for its shape is redone in simple commands.
  `VALIDATION.md` has a one-off check with an invalid `gh` token.

- `core`: the autonomous loop enforces the per-issue budget. It runs each session under `timeout`
  and `--max-budget-usd` with the brief's numbers, and passes the start time and the limits to the
  model with `--append-system-prompt`. `/next` counts the budget from the session start, checks
  the clock (`date -u`, now allowed) before each retry, and marks an issue left in
  `status:in-progress` by a session the loop ended as `status:blocked`. The contract and `next.md`
  now name the same start for the budget.

- `core`: `ls`, `rg` and `git rev-parse` run without asking, so `/next` reads the project without
  a denied call. Because `/next` can also comment on issues, the guard denies `ls` and `rg` on an
  existing path outside the project (symlinks resolved; `/review`'s worktree next to it is fine),
  a path it cannot resolve without the shell, and `rg --pre`. `cat` stays out of the list (the Read
  tool reads files under the deny rules), and `git fetch` and `git worktree` ask, since only
  `/review` uses them, with the developer present. The guard's message for the wrong Node says to
  start the session with the right Node in `PATH` instead of suggesting a compound command.

- `core`: the autonomous mode cycle lives only in `.claude/commands/next.md`, which loads when
  `/next` runs. The contract's §3.2, loaded in every session, keeps what holds outside `/next`
  (prerequisites, limits, one issue per session, the `gate:human` list and the labels) and points
  to `next.md`; the queue, the plan table, milestone closing and the stop triggers moved there. The
  shell loop moved to `.sdd/README.md`. References to "§3.2, step 10/11" now name the `/next` step.

- `core`: comments never narrate the change (`code.md` §10). The section lists when to comment
  (business rule, decision, external workaround with its removal condition, invisible constraint,
  trap) and forbids history ("before", "now", the previous version), issue or PR numbers, phase,
  date, author and `TODO`, outside the `MOCK:` marker. It covers every file that takes comments,
  CI workflows and Dockerfiles included, and a comment the change made false is rewritten in the
  same commit. The delivery checklist and the `auditor-padroes` agent check the same rule.

- `core`: the autonomous mode runs without permission prompts. `.claude/settings.json` allows the
  writes the contract already authorizes (`git push`, `git switch main`, `git pull --ff-only`,
  `gh pr create`, `gh pr merge`, `gh issue edit`, `gh issue comment`, `gh issue create`); the
  `deny` rules and the guard still block push to `main`, force push and `--no-verify`. The guard
  now also blocks `gh pr merge --admin` and asks before `gh pr merge` unless `main` requires
  `ci-ok` on GitHub. `/next` handles one issue per session and ends with `NEXT: CONTINUE` or
  `NEXT: STOP` for a loop outside the session (`claude -p "/next"`). New
  `.claude/scripts/next-check.mjs` replaces the raw `gh api` calls for the protection and approval
  checks, so `gh api` stays under `ask`.

### Fixed

- `core`: `/bootstrap inicial` interviews the dev before reporting (#86). On a real project it
  skipped step 4 and turned everything the repository did not answer into "Lacunas para o dev".
  Step 4 now says how to ask (the interactive question tool, or numbered questions in a message),
  puts the agent's recommendation first in each question with the evidence behind it (taken as an
  answer only when the dev picks it), stops until the answers arrive, refuses to go on without a
  dev (`claude -p`), and allows a gap only for a question asked and left unanswered, quoting it.
- Installer: re-applying no longer lists every existing file as a conflict (#60). A file identical
  to what the template would write is not a conflict. `.boilerplate.json` now records a hash of
  each file as it was applied, and the report groups existing files by what changed since:
  identical and changed only in the project are counted; changed only in the template is listed as
  safe to copy over; changed in both, or with no record, is listed to compare by hand. A
  `.boilerplate.json` from before this change has no hashes, so its files are compared by content
  alone. The installer still overwrites nothing.

- `core`: the `auditor-padroes` agent can search text again (#49). Its prompt pointed to the Grep
  and Glob tools, which current Claude Code versions no longer offer, and its read-only Bash hook
  allowed no search. The hook now lets `git grep` through, which reads only tracked files and so
  never an ignored `.env`; it refuses `--untracked`, `--no-index` and `-O`/`--open-files-in-pager`,
  also abbreviated or inside a cluster of short options. The agent's tools are `Read` and `Bash`,
  and its prompt and the hook's messages say `git grep` and `git ls-files`. The guard's `Grep`
  case and the `Glob,Grep` entries of `ai-review.yml` stay for versions that still have them.

- `core`: the contract (§6) and `MAP.md` ("Como executar") describe `pnpm verify` with the license
  check, and `MAP.md` with the hidden Unicode check too, as `package.json` runs them. `MAP.md` no
  longer lists `pnpm dev` under "Ambientes": the core ships no app with a `dev` script, and the
  `web-next` module will add the local row with the real command.

- `core`: `/review` runs one command per call, matching the permission rules: no `cd "$(...)"`,
  `git fetch` and `git worktree add` separate, and the diff as `origin/<destino>...HEAD` (which
  already starts at the merge-base). The review worktree sits next to the git root, also when the
  project is a subfolder.

- `core`: the Claude Code hooks no longer block every tool call when the project is not the git
  root (#37), as when `core/` is opened inside this repository or an applied project lives in a
  subfolder of a monorepo. The guard and the auditor's hook take the script from the git root only
  when it is there, and otherwise from `CLAUDE_PROJECT_DIR`, so a worktree session still runs the
  worktree's copy. A script missing from both places still blocks with exit 2. `/review` says that
  in such a project the rule paths and `pnpm verify` are relative to the project's subfolder.

- `core`: gaps found by running the autonomous loop end to end in a throwaway project (#14). The
  loop runs `claude -p --permission-mode acceptEdits "/next"`, because `-p` refuses every file
  write otherwise, and the docs say to accept the workspace trust dialog once, because until then
  `-p` ignores the project's `allow` rules. `/auditar` no longer has `disable-model-invocation`,
  so `/next` can run the audit its step 8 requires. `pnpm test:tooling`, `pnpm test:coverage`,
  `pnpm lint:root` and `pnpm format:check` are allowed by name: `pnpm test:*` does not match a
  script name with a colon.

- `core`: a shell opened with another Node no longer stops the session (#87). A new SessionStart
  hook, `.claude/hooks/node-env.mjs`, looks for an installed Node that fits both `.nvmrc` and
  `engines.node` (nvm, fnm, volta, mise, asdf) and puts the highest one first in the `PATH` of
  every later Bash command through `CLAUDE_ENV_FILE`, so commands stay `pnpm verify` and keep
  matching the `allow` rules. The guard runs the same search instead of comparing only its own
  Node's major, and now also holds the active Node to `engines.node`. With no compatible Node
  installed, nothing is installed: the session is told, and the guard's block says, the version and
  the install command of each manager found (or where to get Node when there is none), and `/next`
  stops as an environment problem.

### Security

- `/next` approval check (GHSA-prqc-pvpr-9545): the approver logins came from the command line,
  typed by the agent from the brief, so a prompt injection could make it pass the login of whoever
  set `status:ready`. `next-check.mjs approval <n>` now reads them itself from a
  `- Aprovadores: login1, login2` line of `.sdd/PROJECT-BRIEF.md` on `main` on GitHub (not the
  local copy, which the agent can edit) and refuses any login passed as an argument. A missing,
  empty or repeated line, a team or a placeholder refuses with what is missing. New
  `next-check.mjs approvers`, run by step 0 of `/next`. **Applied projects:** replace the "Quem
  aprova o quê" line of the brief with `- Aprovadores: <login>` and merge it to `main`; until
  then `/next` stops at step 0.
- `/next` on an approver's account (GHSA-2m83-mp75-vjr2): a fine-grained token acts as the account
  that created it, so on a maintainer's own account every `status:ready` the agent set counted as
  an approval, held back only by an instruction. The guard hook denies `gh issue edit` and
  `gh issue create` adding `status:ready` (`--add-label`, `--label`, `-l`, inline or in a list,
  also in a compound command) and asks when the label is built by the shell or hidden in a
  subshell. `next-check.mjs identity`, run by step 0 of `/next`, warns when the `gh` login is an
  approver of the brief; a solo maintainer runs `/next` on their own account. The contract §3.2
  recommends a separate account for the agent when other people write issues in the repository.
- `/next` and other accounts' comments (GHSA-mxfw-ph63-r8c5): the approval check covered the issue
  text, not its comments, and step 3 read "the whole issue", so a comment added after approval
  could change the scope or carry a prompt injection with the weight of the approved text.
  `next-check.mjs comments <n>` prints only the comments of the brief's approvers and counts the
  others, saying how many came after the last `status:ready`; step 3 reads the body and that
  output, and `RECORD.md` records how many were left out. Another account's comment does not block
  the issue. The guard hook asks before `gh issue view` with `--comments`, `-c` or a `--json`
  list that has `comments`.

## 0.1.0 - 2026-12-09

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

- `core`: `security.md` gains authentication and session (§8), outbound calls and SSRF (§9),
  uploads (§10), abuse and rate limiting (§11), cryptography (§12) and error disclosure (§13), and
  stricter input (§1) and authorization (§2) rules. The contract caps a pull request at about 400
  lines and 8 files of code, and the brief gets a glossary.
- `modules/web-next/drafts/`: accessibility (WCAG 2.2 AA), design system and web security contexts,
  waiting for the module to be built.
- `core`: `code.md` §12 for dates, money and text, with lint for what a selector can see:
  `new Date` from a string or local parts, `Date.parse`, local getters and setters; `number` or
  `parseFloat` on a field named like money (`price`, `amount`, `valor`...), while `priceInCents`
  passes; text compared through `toLowerCase`. Each rule has a failing fixture and a conforming one.
- `core`: operational documents. `SECURITY.md` sends reports to GitHub private vulnerability
  reporting, owned by `{{OWNER}}`; `.sdd/knowledge/playbooks/` gains incident response (contain,
  communicate, fix, record, with the LGPD notice), a blameless postmortem template and the periodic
  restore test, whose measured RTO and RPO and next date update `NON-FUNCTIONAL-REQUIREMENTS.md`.
  `/bootstrap` checks private reporting and an overdue restore test. The `web-next` draft asks for
  `/.well-known/security.txt`.
- `modules/llm`, the first installable module: a context following the OWASP Top 10 for LLM
  applications (`.sdd/knowledge/contexts/llm.md`), an LLM threat model template, and
  `packages/llm-evals` with a prompt injection suite (`runInjectionSuite`) tested against an
  obedient and a guarded fake. The CI smoke job also runs with `--modules llm`.
- `apply.mjs`: a module's `module.json` adds rows to the core tables (the knowledge trigger table and
  "Apps e pacotes" in `MAP.md`); when that file already existed, the installer prints the rows to
  add by hand.

### Changed

- Published as `ai-boilerplate`: the READMEs install with `npx github:cisant/ai-boilerplate` and the
  package is named `ai-boilerplate`.

### Fixed

- `core`: `.boilerplate.json` is out of Prettier's reach. With a module applied, the installer's
  multi-line `modules` array failed `pnpm format:check` in the new project.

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
- `core`: MCP server policy in `security.md` §7. Servers come only from a versioned `.mcp.json`,
  each approved by name in `enabledMcpjsonServers`, with a pinned version, a minimum-scope token
  from the environment and the reason in its pull request. `.claude/settings.json` sets
  `enableAllProjectMcpServers` to `false` and asks before `claude mcp add`, `add-json` and `remove`;
  `.mcp.json` is a gate (contract §2 and §3.2, `CODEOWNERS`, the guard hook asks before editing it).
- `core`: limits for the autonomous mode (contract §3.2). `/next` takes an issue only when its last
  `status:ready` was set by an approver named in the brief and its text was not edited after that,
  so a third party cannot approve their own issue. Each issue has a time and model cost budget set
  in the brief; past it the agent stops and calls a human. The agent's `gh` uses a fine-grained
  token for the repository only, without Administration, and the loop runs in an isolated
  environment with restricted egress.
- `core`: supply chain. `pnpm check:licenses` (in `pnpm verify` and the CI `audit` job) fails on
  an installed package whose license is outside `.github/license-policy.json`, an allowlist under
  `CODEOWNERS` with per-package exceptions that carry a reason. The `audit` job keeps a CycloneDX
  SBOM of every run as an artifact. `code.md` §11 asks to vet a new package (repository,
  maintainers, age, downloads, look-alike names) before installing it and to record that in the
  pull request; `security.md` §5 asks for signed provenance on what the project publishes.
- `core`: LGPD formal obligations in `.sdd/lgpd/`: the record of processing activities (art. 37),
  an impact assessment (RIPD) template with the triggers that require it (art. 38) and the data
  protection officer contact (art. 41). `security.md` §4 adds automated decisions (art. 20): the
  person is told, the criteria are explainable on request, and a person can review and change the
  result. `/bootstrap inicial` asks whether the product makes automated decisions about people.

[Unreleased]: https://github.com/cisant/ai-boilerplate/commits/main
