# Modules

Optional packs applied on top of `core/` with `--modules`. Each module is a folder with:

- `files/`: copied into the project like `core/` (placeholders filled, nothing overwritten).
- `README.md`: what it adds, which `core` files it extends and how.

A module only adds. It brings its own `.sdd/knowledge/contexts/<area>.md`, lint blocks, CI jobs
behind a bootstrap guard and lines for `MAP.md` and the contract's §6, and it never loosens a
`core` rule.

| Module | Status | Adds |
|---|---|---|
| [`web-next`](web-next/README.md) | Planned, contexts drafted | Next.js app: CSP with nonce, Origin check, env schema, logger with redaction, Sentry and PostHog with privacy, accessibility rules and design system context, design tokens, Playwright with axe, Lighthouse and visual baselines |
| `api-nest` | Planned | NestJS API: domain errors and envelope, deny-by-default auth guard, helmet, deterministic OpenAPI, layer rules with dependency-cruiser, live validation |
| `prisma` | Planned | `packages/db`, raw unsafe queries blocked by lint and Semgrep, separate migration role, idempotent seed playbook, Testcontainers |
| `llm` | Planned | Evals structure, agent-through-tools-only rule, prompt injection test suite, LLM threat model |
