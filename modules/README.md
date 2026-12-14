# Modules

Optional packs applied on top of `core/` with `--modules`. Each module is a folder with:

- `files/`: copied into the project like `core/` (placeholders filled, nothing overwritten). A
  module is installable once this folder exists.
- `module.json` (optional), with three fields:
  - `rows`: the rows the module adds to tables of `core` files, by placeholder.
    `MODULE_CONTEXT_ROWS` goes to the trigger table of `.sdd/knowledge/README.md`,
    `MODULE_PACKAGE_ROWS` to "Apps e pacotes" and `MODULE_LOOKUP_ROWS` to "Onde procurar" in
    `.sdd/MAP.md`, `MODULE_LIMIT_ROWS` to "Limites",
    `MODULE_COST_ROWS` to "Custo" and `MODULE_RETENTION_ROWS` to "Retenção" in
    `.sdd/NON-FUNCTIONAL-REQUIREMENTS.md`.
  - `lint`: the module's blocks in the root `eslint.config.mjs`. `imports` are import lines,
    written after the `codeStandards` import; import the module's own files by relative path
    (`./packages/<name>/index.mjs`), so the root `package.json` needs no new dependency and the
    package brings its own. `blocks` are expressions that give an array of config objects, as
    `codeStandards()` does; each becomes `config.push(...<block>);` after it. A block adds rules
    and never sets one the core sets: a later block replaces the core's setting of that rule for
    the files it matches, which would loosen it. A rule of the module's own goes in a local plugin
    under its own name, as `web-next` does, never in the core's `no-restricted-syntax`. Name the
    package so its folder does not start with the name of another package's folder: Vitest takes
    `packages/eslint-config-web` for part of `packages/eslint-config`, whose coverage then counts
    the module's files.
  - `gates`: the paths the module adds as gates, such as `["packages/web-lint/"]`: a file or
    folder in the project whose change alters what the agent does or what CI and lint block, like
    the module's lint package. Each gets a line in `.github/CODEOWNERS` and an entry in the
    `gate:human` list of `.sdd/EXECUTION-CONTRACT.md` §3.2 and the lists that mirror it
    (`.sdd/REVIEW-CONTRACT.md`, `security.md` §6), so a change to it needs the owner's review and
    `/next` never merges it alone. The project's `scripts/scripts.test.mjs` checks the contract
    list against `CODEOWNERS`. A path is relative to the project root, without a leading `/`; end
    a folder with `/`.

  When the file already existed (the module joins a project applied before), the installer prints
  the rows, the lint lines or the gate lines to add by hand. No placeholder is left in a project,
  with or without modules.
- `README.md`: what it adds, which `core` files it extends and how.

A module only adds. It brings its own `.sdd/knowledge/contexts/<area>.md`, lint blocks, CI jobs
behind a bootstrap guard and rows for the core tables, and it never loosens a `core` rule. The
boilerplate's CI runs the smoke test with each installable module.

| Module | Status | Adds |
|---|---|---|
| [`web-next`](web-next/README.md) | Implemented | Next.js app: accessibility, design system and web security contexts, `packages/web-lint` (`jsx-a11y-x`, the Next plugin, raw HTML and secret `NEXT_PUBLIC_` names) on `apps/**`, and `packages/security-headers` (CSP with a nonce per request, HSTS, `nosniff`, `Referrer-Policy`, framing protection) for the app's proxy |
| `playwright` | Planned | Browser tests with axe for accessibility, and a CI job in `ci-ok`, opted into with `--modules web-next,playwright` |
| `api-nest` | Planned | NestJS API: domain errors and envelope, deny-by-default auth guard, helmet, deterministic OpenAPI, layer rules with dependency-cruiser, live validation |
| `prisma` | Planned | `packages/db`, raw unsafe queries blocked by lint (the Semgrep rules are already in `core/.semgrep/`), separate migration role, idempotent seed playbook, Testcontainers |
| [`market-check`](market-check/README.md) | Implemented | The `/market-check` skill: checks the brief's idea against the market after `/brainstorm`, report with a source on every claim and a fixed score table in `docs/research/market-check/` |
| [`llm`](llm/README.md) | Implemented | Context following the OWASP Top 10 for LLM applications, `packages/llm-evals` with the prompt injection suite, LLM threat model template |
