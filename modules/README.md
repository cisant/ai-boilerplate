# Modules

Optional packs applied on top of `core/` with `--modules`. Each module is a folder with:

- `files/`: copied into the project like `core/` (placeholders filled, nothing overwritten). A
  module is installable once this folder exists.
- `module.json` (optional): the rows the module adds to tables of `core` files, by placeholder.
  `MODULE_CONTEXT_ROWS` goes to the trigger table of `.sdd/knowledge/README.md`,
  `MODULE_PACKAGE_ROWS` to "Apps e pacotes" and `MODULE_LOOKUP_ROWS` to "Onde procurar" in
  `.sdd/MAP.md`, `MODULE_LIMIT_ROWS` to "Limites",
  `MODULE_COST_ROWS` to "Custo" and `MODULE_RETENTION_ROWS` to "Retenção" in
  `.sdd/NON-FUNCTIONAL-REQUIREMENTS.md`. When the table's file already existed
  (the module joins a project applied before), the installer prints the rows to add by hand.
- `README.md`: what it adds, which `core` files it extends and how.

A module only adds. It brings its own `.sdd/knowledge/contexts/<area>.md`, lint blocks, CI jobs
behind a bootstrap guard and rows for the core tables, and it never loosens a `core` rule. The
boilerplate's CI runs the smoke test with each installable module.

| Module | Status | Adds |
|---|---|---|
| [`web-next`](web-next/README.md) | Implemented: contexts | Next.js app: accessibility, design system and web security contexts. Planned next: lint with `jsx-a11y` and the Next plugin, CSP with nonce and security headers |
| `playwright` | Planned | Browser tests with axe for accessibility, and a CI job in `ci-ok`, opted into with `--modules web-next,playwright` |
| `api-nest` | Planned | NestJS API: domain errors and envelope, deny-by-default auth guard, helmet, deterministic OpenAPI, layer rules with dependency-cruiser, live validation |
| `prisma` | Planned | `packages/db`, raw unsafe queries blocked by lint (the Semgrep rules are already in `core/.semgrep/`), separate migration role, idempotent seed playbook, Testcontainers |
| [`market-check`](market-check/README.md) | Implemented | The `/market-check` skill: checks the brief's idea against the market after `/brainstorm`, report with a source on every claim and a fixed score table in `docs/research/market-check/` |
| [`llm`](llm/README.md) | Implemented | Context following the OWASP Top 10 for LLM applications, `packages/llm-evals` with the prompt injection suite, LLM threat model template |
