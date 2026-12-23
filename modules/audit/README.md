# audit

A standards and security audit that runs before the pull request, only on the issues you mark. Apply
with `--modules audit`, or pick it in `/update`; the smoke job of this repository applies it on top of
the core and runs the project's own gates.

**It is not an independent review.** The audit runs in a subagent of the session that wrote the code,
which writes its prompt and reads its answer. `/review`, in a session that did not write the code, is
still the only independent check, and the audit never replaces it.

## What it adds

| Path in the project | What it is |
|---|---|
| `.claude/skills/auditar/SKILL.md` | The `/auditar` skill: runs the auditor on the scope it is given, or on the current changes, and waits for the report |
| `.claude/agents/auditor-padroes.md` | The auditor: reads `code.md`, `security.md`, the contexts the change triggers, the ADRs and the project's own standards, covers the lenses of `REVIEW-CONTRACT.md` that judge standards and reports with its severities. It points to those files and keeps no list of its own |
| `.claude/hooks/readonly-bash.mjs`, its rules, constants and tests | Makes the auditor's Bash read-only: a few `git` reads and the project's `lint` and `typecheck` scripts (pnpm, npm, yarn or bun), one literal command at a time. Everything else is blocked, `.env` files and paths outside the repository included |

## Your project's own rules

Nothing to edit in the agent, so an `/update` never has to merge it:

- **Standards of your own:** link the document from `REVIEW-CONTRACT.md` or `code.md`. The auditor
  reads it, and what it lists as a rule, and accepts it as the source of a finding.
- **A lens of your own:** add a row to the lens table of `REVIEW-CONTRACT.md`. The auditor covers every
  row but the five that stay with `/review`: Escopo, Corretude, Arquitetura, Testes and Desempenho.

## Marking an issue

The label is `audit:required`. With it, `/next` and the assisted mode run `/auditar` once, after
`pnpm verify` and the real validation and before `RECORD.md`. Without it, nothing runs.

- **New issues:** `/brainstorm` says which ones should carry the label and why, and you approve the
  list.
- **Existing issues:** add it by hand, `gh issue edit <n> --add-label audit:required`. The agent adds
  it only with your approval and never removes it.
- **Work without an issue**, asked for in the conversation: when it matches one of the cases of the
  label, the plan proposes the audit and says why, and your approval of the plan decides.
- **The label itself:** `/bootstrap inicial` creates it in a new project and `/update` in one already
  applied.

It is independent of `gate:human` and `gate:assisted`: it neither holds the merge nor changes who takes
the issue. The one exception is an audit that was required and did not run, for instance after the
module was removed: the pull request says so and the merge is left to you.

You can also run `/auditar` by hand on any change.

## When it is worth it

When a problem found late is expensive: login, tokens or sessions; payment; personal data; a new
external input; a new dependency; or a gate. The audit finds it before the pull request, which saves a
round of CI and review. On a small change away from those areas, `/review` alone is enough.

## Cost

Each audit is an extra agent that reads the rules and the change from scratch, plus the fixes and one
more `pnpm verify` when it finds something. **The cost in tokens has not been measured yet.**

## How it extends the core

- The core knows the label, not the module: the contract (§3.2 and §6), `/next`, `/brainstorm`,
  `/bootstrap` and `/update` carry the conditional lines. `module.json` adds one row to "Onde procurar" in
  `.sdd/MAP.md`.
- No `gates`: the `/.claude/` line of the core's `.github/CODEOWNERS` already covers the three pieces.
- **Why the hook is a mechanism.** The auditor is told not to edit, but a command that writes, or reads
  a secret, would go unnoticed in an unattended session. The hook also approves the reads it checked,
  since `claude -p` refuses whatever would ask. The project's `deny` and `ask` rules and `guard.mjs`
  still win over it.
- **Workspace trust.** Claude Code skips the hooks of a project agent until the folder is trusted.
  Accept the trust dialog once per clone, which the autonomous mode already needs.
