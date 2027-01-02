# ai-boilerplate

**English** · [Português](README.pt-BR.md)

Code, security and process standards you apply to a repository with one command, so a new project
starts with the rules that older projects only learned the hard way: strict TypeScript, lint rules
that prove they fire, a security CI that blocks merges, git and Claude Code hooks that refuse a
push to `main`, and a spec-driven workflow that humans and coding agents follow the same way.

It was extracted from real projects and keeps only what held up in them. The kit remembers what
matters even when you forget, and lets an agentic loop build from well-defined demands.

## The criterion

Everything the kit remembers goes in through one of three layers, picked by the kind of mistake:

- **A tool**, for what the agent has no way to know: a vulnerable package, a committed secret, an
  invisible character.
- **A question at the right moment**, for what the agent knows but forgets: the negative case, the
  failure halfway through, the real validation. The moment is a point the loop passes through
  anyway: defining the issue, the plan, before saying it is done, the review.
- **A lock**, for what cannot be undone: a push to `main`, a destructive operation, loosening a
  gate, a merge without CI.

Code, a package, a check, a hook, a CI job or an installer option goes in only when the mistake is
silent, irreversible or destroys data, and an instruction does not hold it. A pattern a project may
or may not want becomes an option, never an imposition. How to propose a new mechanism is in
[`CONTRIBUTING.md`](CONTRIBUTING.md).

## What the kit assumes

The kit is TypeScript. The core's toolchain is the kit's choice, and it assumes a pnpm and turbo
monorepo with Vitest for tests. It imposes no framework: Next, Nest or Prisma come as a section of an
area module (web, database, LLM), never as a requirement of the core. The style standard is the
adopter's choice: the kit's or their own.

## Quickstart

Requirements: Node 22, pnpm 12 (`corepack enable`), git. Docker is optional (Semgrep and gitleaks
run in CI).

```bash
npx github:cisant/ai-boilerplate --target ./my-app --owner my-github-user
cd my-app
git init -b main
pnpm install
pnpm verify
```

This installs what is on `main` today. Or clone the repository and run
`node ai-boilerplate/apply.mjs --target ./my-app --owner my-github-user`.

Then, in Claude Code, run `/bootstrap inicial`: it lists leftover placeholders, proposes the GitHub
labels and turns on branch protection where your plan allows it. Next, `/brainstorm` takes your
idea to a filled `.sdd/PROJECT-BRIEF.md` and the first milestone's issues as `status:draft`, so you
don't fill the brief by hand. It also asks which stack you want (framework, database, ORM), records
your answer in an ADR and says which modules the product calls for. With no app yet, the first issue
is the base one (the app, the local database), labeled `gate:assisted`: you run it with the agent in
an open session, and `/next` never takes it. You review the issues and swap `status:draft` for
`status:ready` on the ones you approve; `/next` takes the ones without `gate:assisted` from there. Order: `/bootstrap` → `/brainstorm` → base issue → `/next`.
With the `market-check` module, run `/market-check` before approving the issues to check the idea
against the market. The core lints only correctness and security; the kit's style standard (style
lint, commit message hook, coverage floor in every package) is the `code-style` module, and
`/bootstrap inicial` asks "our standard or yours" when it is missing.

### Options

| Option | Default | |
|---|---|---|
| `--target <dir>` | required | Project folder, created if missing |
| `--owner <user or org/team>` | left as `{{OWNER}}` | Owner of the gates: `CODEOWNERS`, `gate:human` |
| `--name <name>` | folder name | Project name in `package.json` and the docs |
| `--scope <scope>` | the name | npm scope of the internal packages (`@scope/eslint-config`) |
| `--date YYYY-MM-DD` | today | Date of the adoption ADRs (`{{DATE}}`) |
| `--modules a,b` | none | Optional packs from `modules/` |
| `--declined a,b` | none | Modules offered and not chosen, recorded in `.boilerplate.json` so `/update` offers them again marked as declined; `""` clears the list |
| `--update` | | Update a project already applied: reuse the parameters, modules and declined modules of `.boilerplate.json` and also overwrite what only the template changed ([Updating](#updating)) |
| `--dry-run` | | Show what would be copied, write nothing |

**Existing repository?** Run the same command with `--target` pointing at it. The installer never
overwrites: files that already exist are listed for you to merge by hand, everything else is
copied.

## What you get

Each row names its layer of the criterion. **Standard** is the kit's style choice, not one of the
three layers: today it ships in the core, and it moves to an optional module, so the adopter keeps
the kit's or their own.

| Area | What | How | Layer |
|---|---|---|---|
| Security | Shell commands with interpolation, `shell: true`, `Math.random` for secrets, `===` on signatures, Prisma raw SQL built as a string (`$queryRawUnsafe`, `$executeRawUnsafe`); outbound HTTP only through one safe fetch module (`*.http.ts`, SSRF) | Semgrep rules with annotated tests; lint rule with fixtures; gitleaks; `pnpm audit` | Tool |
| Supply chain | Exact versions, releases older than 7 days, install scripts blocked, Actions pinned by SHA, images by digest | `pnpm-workspace.yaml`, `.npmrc`, Renovate without automerge | Tool |
| Hidden Unicode | No zero-width, tag or bidirectional character hides an instruction from the reviewer or makes code read differently from how it runs | `scripts/check-unicode.mjs` in `pnpm verify` | Tool |
| Docs | Docs never link to files that do not exist | `scripts/check-doc-refs.mjs` in `pnpm verify` | Tool |
| Types | `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax` | `tsc` in `pnpm verify` and CI | Tool |
| Process | Ceremony scaled to the size and risk of a demand: a folder with plan, record and validation when behavior changes, only a branch and a pull request for a text fix; ADRs; a threat model per milestone; an issue queue with `status:*`, `gate:human` and `gate:assisted` labels; an independent review that never runs in the session that wrote the code | `.sdd/`, `/next`, `/review` | Question at the right moment |
| Git | No push to `main` by any refspec | `.githooks/` (tested), branch protection where available | Lock |
| CI | Every job aggregated in one required check, `ci-ok`; jobs for pieces that do not exist yet are skipped by bootstrap guards, never by hand | `.github/workflows/ci.yml` | Lock |
| Coding agents | Agents cannot read `.env*`, push to `main`, force push or skip hooks | `.claude/settings.json` plus PreToolUse hooks (tested) | Lock |
| Code | One responsibility per file, constants and types in their own files, error messages as constants, no `else` after `return`, no nested ternaries, no `any`, no floating promises, exhaustive `switch` | ESLint with type information, `eslint-disable` turned off (`noInlineConfig`), a fixture per rule of its own proving it fires | Standard |
| Validation | Zod at every boundary, schemas declare their type (`satisfies z.ZodType<T>`), `process.env` read only in the env module (`env.ts`) | Lint rules plus `/review` | Standard |
| Tests | Coverage floor of 80% on lines, functions, branches and statements; a new app or package with TypeScript cannot skip it | `vitest.config.mts` thresholds, `scripts/check-coverage.mjs` in `pnpm verify` and CI | Standard |
| Commits | Conventional Commits with a `Refs:` footer | `.githooks/commit-msg` (tested) | Standard |

## Autonomous mode

`/next` takes the next `status:ready` issue from the GitHub queue and carries it to a pull request:
plan, tests for the acceptance criteria first, code, `pnpm verify`, then the PR. It handles one
issue per session and ends with `NEXT: CONTINUE` or `NEXT: STOP`. Run it yourself, one
issue at a time, or in a loop with a fresh session per issue, so the context never grows, with the
per-issue budget from the brief:

```sh
pnpm next:loop --hours 2 --cost 5
```

The time and `--max-budget-usd` are the hard cap, outside the model, and need no GNU `timeout`.
How the loop stops, and the one-time setup before the first run (workspace trust, the Node of
`.nvmrc`), are in [`core/.sdd/README.md`](core/.sdd/README.md), "Rodar o modo autônomo".

Either way approval does not disappear, it moves: the `status:ready` label you put on the issue is
the approved plan. An issue that is ready but needs you present (a design to approve, a key only you
have, a step in production) also gets `gate:assisted`: `/next` skips it, and you run it in an open
session.

It runs unattended and reads issues other people write, so it has hard limits
([`EXECUTION-CONTRACT.md`](core/.sdd/EXECUTION-CONTRACT.md) §3.2):

- **It refuses to start** until `pnpm verify` exists, CI runs the `ci-ok` check on every PR and the
  brief names the approvers and a per-issue budget.
- **Only approved issues.** It takes an issue only if it has no `gate:assisted`, the last
  `status:ready` was set by an approver and the text has not been edited since. Anything else is skipped untouched. The approvers are
  read by a script from the brief's `- Aprovadores:` line on `main` on GitHub, never typed by the
  agent. The guard hook refuses a `status:ready` set by the agent, which can run on your own
  account; when other people write issues, give it a separate account. Of the comments, it reads
  only the approvers'.
- **Budget per issue**, in wall-clock time and model cost, enforced by the loop (`timeout`,
  `--max-budget-usd`) and shown to the model. An issue left by a session the loop ended is marked
  `status:blocked` by the next `/next`.
- **No prompts, same locks.** `.claude/settings.json` allows only the git and `gh` writes the
  contract authorizes (push, pull request, merge, issue labels and comments), plus reads (`ls`, `rg`,
  `git fetch`, a plain GET of `gh api`), `pnpm install --frozen-lockfile` and `pnpm dev`, which the
  real validation uses to start the app. Of the web, it opens only documentation hosts listed one by
  one: the stack's come with the boilerplate, and `/bootstrap` proposes your project's. Push to
  `main`, force push, `--no-verify` and `gh pr merge --admin` stay blocked, and the guard keeps `ls`
  and `rg` inside the project, since the loop can also comment on issues.
- **Merge only when safe.** Squash merge only with `ci-ok` green, no `gate:human` or `gate:assisted` label, and `main`
  requiring `ci-ok` on GitHub (the guard hook checks it before every merge), so GitHub refuses a red
  merge even if the agent errs. Changes to login, payments, sensitive data, new dependencies or the
  gates themselves always wait for a human.
  Without branch protection (a private repository on GitHub Free), the default is no merge: the PR
  waits for you. If you put `- Merge sem proteção de branch: sim` in the brief, `/next` merges anyway,
  after a script checks `ci-ok` green on the PR's exact head SHA, no check failing or pending, no
  `gate:human` or `gate:assisted` and the issue approved and unedited; the merge is locked to that SHA
  (`--match-head-commit`) and the hook runs the check again. The guarantee is then the script plus
  the hook, not GitHub: the accepted risk is in the ADR "merge sem proteção de branch".
- **Stop and call a human** on ambiguity, a criterion a machine cannot verify or only a dashboard,
  an external account or production can prove, a cited design that does not open, an external
  service whose documentation does not open (it never writes those steps from memory), the same
  failure three times or anything high risk: it comments the question on the issue, labels it
  `status:blocked` and ends the session.
- **Narrow credentials and an isolated environment**: a fine-grained, expiring token for this
  repository only, never Administration, with no production credentials.

## Modules

Optional packs on top of the core, applied with `--modules`. A module only adds: its contexts, its
rows in the core tables, its lint blocks after the core's in `eslint.config.mjs`, its CI jobs
behind a guard of `detect` and in the `needs` of `ci-ok`, and a license exception, with its reason,
for each of its own dependencies outside the core's policy. See
[`modules/README.md`](modules/README.md).

| Module | Status |
|---|---|
| `web` (web apps, any framework, with a Next.js section: accessibility, design system and web security contexts, and the lint of `apps/**` with accessibility and web security rules, plus the Next rules in the apps that use Next, and the CSP with nonce and security headers for the app's responses) | Available |
| `playwright` (Playwright as the project's browser for the real validation of `/next`: the screenshot of each interface case and axe on the WCAG 2.2 AA rules in the same page; no package, and a CI job in `ci-ok` only when an app has a Playwright config; opted into with `--modules web,playwright`) | Available |
| `seo` (a public site found by search engines and cited by AI assistants, any framework, with a Next.js section: context, launch playbook, Core Web Vitals targets and the template of the ADR on AI crawlers; instructions only; needs `web`, opted into with `--modules web,seo`) | Available |
| `database` (any relational database, with a Prisma section: context and playbooks for migrations and data operations, and a test that blocks a destructive migration without an ADR) | Available |
| `llm` (OWASP Top 10 for LLM applications, prompt injection script for the feature's eval) | Available |
| `market-check` (`/market-check`: the brief's idea against the market, sourced report and fixed score table) | Available |
| `audit` (`/auditar`: a standards and security audit before the pull request, only on the issues labeled `audit:required`, at the cost of more tokens; not an independent review, which is still `/review`) | Available |
| `code-style` (the kit's style standard over the project's own: style lint with a fixture per selector of its own, `commit-msg` with Conventional Commits and `Refs:`, the 80% coverage floor in every package) | Available |

## Turning a piece off

Everything copied belongs to your project. To drop a piece, delete or change it and record why in an
ADR (`.sdd/DECISIONS/`): the next person, or agent, will otherwise propose it again. Two pieces ship
off on purpose:

- **AI review in CI** (`.github/workflows/ai-review.yml`): it puts pull request content, which is
  untrusted input, in front of an agent with a token. Turn it on with the `AI_REVIEW_ENABLED`
  repository variable once you accept that risk. It starts after `ci-ok` is green, and you answer its
  questions with a `Decisão do dev: ...` comment on the pull request and a re-run of the job. When it
  asks for changes, `/next` does not merge nor try to fix them: the pull request waits for you. The
  local `/review` works from day one.
- **Jobs for pieces you do not have yet** (build, image scan): the `detect` job turns each one on
  when the piece appears.

## Updating

`.boilerplate.json` records the version you applied, the boilerplate commit (when applied from a
clean clone), the parameters (`--owner`, `--name`, `--scope`, `--date`), the modules, the modules
you declined (`--declined`) and a hash of each file as it was applied. To update, run **`/update`** in Claude Code, inside the project, with a
clone of the boilerplate ([`core/.claude/commands/update.md`](core/.claude/commands/update.md)). It
groups each file:

- **new**: created;
- **changed only in the template** (your copy is still what was applied): overwritten
  (`apply.mjs --update`);
- **changed in both**: merged three ways by `update.mjs`, from the template as it was applied, and
  each merge goes in only with your approval. On a manifest without a commit, `update.mjs` finds it
  by the recorded hashes. A file you had before applying has no recorded hash, and is merged on a
  presumed base: the version the boilerplate offered then. With no base (no commit gives those
  hashes, or the base has no such file), you compare by hand;
- **changed only in the project**: left as they are, never touched.

You do not have to remember to look: when a Claude Code session starts, a hook compares the recorded
commit with the boilerplate's `main`, and Claude tells you in its first answer when there is an update.

`/update` also offers the modules you do not have yet and opens a pull request. The lines a module adds to
the core's tables, lint, `CODEOWNERS` and CI arrive with those files, with nothing to add by hand.

A major version means re-applying would make an existing project fail its checks.

## FAQ

**Why are the copied docs in Portuguese?** They were written for Brazilian teams, and the agents
read them as written. The structure is language-neutral: translate the `.sdd/` files and the
`.claude/` prompts if your team works in another language.

**Does it only work with Claude Code?** No. `AGENTS.md` is the single source of instructions for any
agent; the slash commands are plain markdown any agent can follow by hand. The hooks are the only
Claude Code specific protection, and `AGENTS.md` tells other agents what they block.

**Why can't I use `eslint-disable`?** Because a rule that can be silenced one line at a time stops
being a rule. A legitimate exception changes the rule and its doc in the same pull request, where a
reviewer sees it.

**Why Portuguese commit descriptions and English types?** `feat(api):` stays machine-readable for
tools; the description is for the team. Change it in the contract if your team prefers otherwise.

## Contributing and security

See [`CONTRIBUTING.md`](CONTRIBUTING.md). Report vulnerabilities privately, as described in
[`SECURITY.md`](SECURITY.md).

## License

[MIT](LICENSE)
