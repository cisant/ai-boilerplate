# database

For a product with a relational database, whatever the ORM or migration tool. Apply with
`--modules database`; the smoke job of this repository applies it on top of the core and runs the
project's own gates. The module brings instructions and one check, not a database client: no
package, no query lint, no database in CI (#120). What is specific to an ORM (today, Prisma) lives in its own section
of the context; everything else holds for any ORM.

## What it adds

| Path in the project | What it is |
|---|---|
| `.sdd/knowledge/contexts/database.md` | What a relational database adds to the core: forward-only versioned migrations with the generated SQL read in the pull request, one step of expand and contract per migration; what is destructive (drops, truncation, narrowing type changes, renames) and what it requires (its own release, an ADR, a backup with a tested restore, `gate:human` on the issue, the deploy pipeline or a person applying it, never the agent); database roles (the app with a DML-only role, migrations with another); access (one client per process, bounded pool and timeouts, short transactions, a limit on every list, minimal columns, the query plan on a hot path); data operations; personal data at rest (inventory, deletion reaching child tables, fake seed data). §7 holds only what is Prisma's: the exact stable version (the `latest` dist-tag can be a release candidate), audit and licenses before adopting, what changes in Prisma 7, `migrate dev --create-only`, the rename that becomes a `DROP` and `@map`, what the core's guard refuses the agent, and the commands of each playbook step. §8 is the local development database: a new one takes a free port, from a variable, and a compose project name of its own; a port the project already defines is kept, and the dev is only told when it is taken; nothing of another project is stopped. Ends in a checklist |
| `.sdd/knowledge/playbooks/migracao.md` | Creating, reviewing and applying a migration step by step, who applies it where, the order against the code deploy, what to check afterwards, and how to go forward when one fails (an applied migration is not undone by reverting code) |
| `scripts/destructive-migrations.test.mjs`, `.rules.mjs`, `.constants.mjs` | A `node:test` check, with no dependency, that reads the SQL of every migration under `prisma/migrations/*/migration.sql`, committed or new, and fails a destructive command (`DROP` of a table, column, schema, type, view or constraint, `TRUNCATE`, `DELETE` or `UPDATE` without `WHERE`, `RENAME` of a table or column, a column type change, `SET NOT NULL`, `ADD COLUMN ... NOT NULL` without `DEFAULT`) with the file, the line and what to do. Comments do not count. A migration passes with a `-- destrutiva: <path of the ADR>` line whose ADR exists in `.sdd/DECISIONS/` or in a demand's `DECISIONS/`. Another migration tool's folder is one more pattern in `MIGRATION_FILES` (#123) |
| `.sdd/knowledge/playbooks/operacao-de-dados.md` | Seed, backfill, load and data fix as reviewed code: dry run by default, idempotent batches that resume, counts before and after, a copy of the rows a fix changes, production data never outside production |

## How it extends the core

- `module.json` adds the `database.md` row to the trigger table of `.sdd/knowledge/README.md` and
  one row per playbook to the index of `.sdd/knowledge/playbooks/README.md`
  (`MODULE_PLAYBOOK_ROWS`), so the agent finds them by trigger.
- The context points to `release.md` §3 and §5, `scalability.md` §3 and §6, `resilience.md` §1 and
  §6 and `security.md` §1 to §4 instead of repeating them, and adds only what turns them into
  database practice.
- The Prisma raw SQL Semgrep rules and the Prisma CLI guard in `guard.mjs` (#121) stay in the core,
  since those names match nothing else: they hold with or without this module. The guard's message
  points to the playbook index, which lists `migracao.md` once the module is applied.
- The project's `test:tooling` already runs `scripts/*.test.mjs`, so the migration check enters
  `pnpm verify` and the CI `test` job with no new root script. Renaming a field makes the ORM
  generate a `DROP` that passes review when nobody reads the SQL: that is data lost in silence, and
  `release.md` §3 alone, an instruction, does not hold it.
- `gates` lists the three `scripts/destructive-migrations.*` files, so each gets a `CODEOWNERS` line,
  the list of the gates, and a change to one takes `gate:human`. No new dependency; `.sdd/knowledge/` already is a gate.
- The cases of its test live in strings, never under a `prisma/migrations/` folder, which the copy
  in the project would read as its own migrations.

## What the project still decides

Each playbook has a "Comandos deste projeto" table, filled on the first run: the migrations
folder, the commands of each step and who applies in each environment depend on the project's ORM
and pipeline. With Prisma, `database.md` §7 has them.
