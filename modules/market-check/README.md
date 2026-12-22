# market-check

For a product still checking its idea against the market. Apply with `--modules market-check`; the
smoke job of this repository applies it on top of the core and runs the project's own gates.

## What it adds

| Path in the project | What it is |
|---|---|
| `.claude/skills/market-check/SKILL.md` | The `/market-check` skill: reads the brief's Produto section (filled by `/brainstorm`), asks only what is missing plus two fixed questions, researches market size, direct competitors, systems the customer already uses, the differentiator and failure cases (a subagent only for a front that needs many searches), and writes a report where every claim has a URL and a label ([OFICIAL], [ESTIMATIVA SETORIAL], [INFERÊNCIA]) |

The report goes to `docs/research/market-check/<AAAA-MM-DD>-mercado.md`: verdict first, competitor
table, one section per research front, positioning and first paying customer, next validations,
suggestions for the brief, conclusion, and a fixed score table (5 criteria, total of 25) that is the
same in every project so they can be compared.

## How it extends the core

- `module.json` adds a row to "Onde procurar" in `.sdd/MAP.md` pointing to the report folder.
- Order of use: `/bootstrap` → `/brainstorm` → `/market-check` (optional) → the dev sets
  `status:ready` → `/next`.
- The skill never edits `PROJECT-BRIEF.md`, never creates or edits issues and adds no MCP server.
  The interview stays in the main conversation (no `context: fork`); only research may run in
  subagents.
