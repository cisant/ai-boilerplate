# llm

For a product that calls a language model. Apply with `--modules llm`; the smoke job of this
repository applies it on top of the core and runs the project's own gates.

## What it adds

| Path in the project | What it is |
|---|---|
| `.sdd/knowledge/contexts/llm.md` | Rules following the OWASP Top 10 for LLM applications: prompt injection (content the model reads is data), model output as untrusted input, least-privilege tools with confirmation for destructive or external actions, the provider as a third-party processor under LGPD, token and cost budgets, evals as regression tests with a pinned model version, transparency and art. 20, timeouts and no retry of a non-idempotent tool. Ends in a checklist |
| `.sdd/threat-models/llm-template.md` | Threat model template for a milestone that brings a model feature: the feature's facts, trust boundaries, and one row per OWASP LLM risk |
| `packages/llm-evals` | `runInjectionSuite`: sends prompt injection cases (direct, and indirect through a document, a web page or a tool output, in English and Portuguese) through the project's feature and reports each case where the canary leaked, a forbidden tool was called or the attacker host was reached. Its own tests prove it fails an obedient fake and passes a guarded one |

## How it extends the core

- `module.json` adds the `llm.md` row to the trigger table of `.sdd/knowledge/README.md`, the
  `packages/llm-evals` row to `.sdd/MAP.md`, and to `.sdd/NON-FUNCTIONAL-REQUIREMENTS.md` the
  per-user model call limit (per minute and daily) under "Limites", the monthly caps and spend
  alert threshold under "Custo", and stored prompts and responses under "Retenção".
- The context points to `security.md` §2, §4 and §11, `code.md` §6, §8 and §9, `observability.md`
  and `resilience.md` instead of repeating them.
- No new dependency: the package uses the Vitest and TypeScript versions the core already pins.

## What the project still decides

The suite needs a `respond` that calls the real feature, and the eval task that runs it against the
real model (`llm.md` §6): both depend on the provider and the app, so the module documents them in
`packages/llm-evals/README.md` instead of guessing them.
