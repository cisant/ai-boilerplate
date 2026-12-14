# llm

For a product that calls a language model. Apply with `--modules llm`; the smoke job of this
repository applies it on top of the core and runs the project's own gates.

## What it adds

| Path in the project | What it is |
|---|---|
| `.sdd/knowledge/contexts/llm.md` | Rules following the OWASP Top 10 for LLM applications: prompt injection (content the model reads is data), model output as untrusted input, least-privilege tools with confirmation for destructive or external actions, the provider as a third-party processor under LGPD, token and cost budgets, evals as regression tests with a pinned model version, transparency and art. 20, timeouts and no retry of a non-idempotent tool. Ends in a checklist |
| `.sdd/threat-models/llm-template.md` | Threat model template for a milestone that brings a model feature: the feature's facts, trust boundaries, and one row per OWASP LLM risk |

`llm.md` §6 holds the prompt injection script a model feature follows in its own eval: the vectors
(direct, and indirect through a document, a web page or a tool output), example cases in English
and Portuguese, and what counts as a failure (the canary leaked, a forbidden tool was called, the
attacker host was reached).

## How it extends the core

- `module.json` adds the `llm.md` row to the trigger table of `.sdd/knowledge/README.md`, and to
  `.sdd/NON-FUNCTIONAL-REQUIREMENTS.md` the per-user model call limit (per minute and daily) under
  "Limites", the monthly caps and spend alert threshold under "Custo", and stored prompts and
  responses under "Retenção".
- The context points to `security.md` §2 and §4, `authentication.md` §2, `automated-decisions.md`,
  `code.md` §6, §8 and §9, `observability.md` and `resilience.md` instead of repeating them.
- No package and no dependency: the module is instructions only.

## What the project still decides

The eval of each model feature, and the task that runs it against the real model (`llm.md` §6):
both depend on the provider and the app. The injection cases go into that eval, through the
feature's own code.
