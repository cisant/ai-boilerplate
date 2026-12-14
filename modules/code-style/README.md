# code-style

The kit's house style, for a project that wants it. Apply with `--modules code-style`; the smoke job
of this repository applies it on top of the core and runs the project's own gates. Without it the
core keeps only what is correctness or security, and the project keeps its own style, its own
`eslint.config` blocks and its own commit format check, if any. `/bootstrap inicial` asks "our
standard or yours" when the module is missing.

## What it adds

| Path in the project | What it is |
|---|---|
| `packages/style-lint` | The style rules of `code.md`, as `styleStandards()`: `no-else-return` (`else if` included), `no-nested-ternary`, `no-param-reassign`, `prefer-const`, `@typescript-eslint/consistent-type-imports`; types only in `*.types.ts` and literal module constants only in `*.constants.ts` or `*.content.ts`, in `UPPER_CASE`, with no function or type in them (`selectors.mjs`); error messages from a constant; an object Zod schema with `satisfies z.ZodType<T>`; and the value rules of `code.md` §12 on dates, money and text (`value-selectors.mjs`). Every rule it turns on is an error. Each selector of its own has a fixture in `lint-fixtures/` that proves it fires; a rule of ESLint or typescript-eslint has none, since its plugin tests it |
| `.githooks/commit-msg` | Conventional Commits with the `Refs:` footer of the contract §5, checked on every commit. `prepare` already points git at `.githooks/`, so the hook is on after `pnpm install`. `commit-msg.test.mjs` proves it refuses a message out of format |
| `scripts/check-coverage.mjs` | Every app and package with TypeScript declares `test:coverage` (Vitest with `--coverage`) and the four thresholds at 80 or more in its own `vitest.config` (`code.md` §9). Its test also runs it over the project, so `pnpm test:tooling`, in `pnpm verify` and in the CI `test` job, refuses a package without the floor. Run it alone with `node scripts/check-coverage.mjs` |

## How it extends the core

- `module.json` adds the `packages/style-lint` row to "Apps e pacotes" and a row on the commit hook
  and the coverage check to "Onde procurar" in `.sdd/MAP.md`, and the `lint` field: the root
  `eslint.config.mjs` imports `./packages/style-lint/index.mjs` and pushes `styleStandards()` after
  `codeStandards()`. The root `package.json` gets no dependency; the package uses the core's
  ESLint and `typescript-eslint`.
- Its `gates` field makes `packages/style-lint/` a gate, as the core's `packages/eslint-config/`
  is: a line in `.github/CODEOWNERS` and an entry in the `gate:human` list of the contract §3.2 and
  its mirrors.
- The block sets no rule the core sets. It owns `no-restricted-syntax`, which the core leaves
  unset, and redefines it per kind of file (`*.constants.ts`, `*.types.ts`, `*.config.ts`) as the
  rule takes one list per file.
- The hook and the check need no installer field: the core's `prepare` activates `.githooks/`, and
  the core's `test:tooling` runs `.githooks/*.test.mjs` and `scripts/*.test.mjs`.
- `code.md` marks each rule the module brings as "módulo `code-style`": without the module it is
  the kit's recommendation, read as judgment.

## Dependencies

None of its own.
