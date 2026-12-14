# playwright

Browser tests with axe for accessibility, and a CI job that blocks the merge. Apply with
`--modules web-next,playwright` (it also applies on its own). The browser test tool is the
project's choice (#68), so `web-next` does not bring it: a project that wants Playwright opts into
this module.

## What it adds

| Path in the project | What it is |
|---|---|
| `packages/browser-a11y` | `expectAccessible(page)`: runs axe on the page as it is, with the rules tagged WCAG 2.2 AA (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`), and throws with one line per violated rule (id, impact, help and its link) and each element it flags. Its own proof is `browser-a11y.spec.ts`, which needs no app: with `page.setContent`, a page with an image without `alt` fails and a clean page passes. The message format has its unit test (`*.test.ts`, Vitest, coverage floor) |
| `packages/browser-a11y/playwright.config.ts` | Runs `*.spec.ts` in Chromium, refuses `test.only`, and writes its results under `node_modules/.cache/playwright`, where no gate reads them while `pnpm verify` runs |
| Job `playwright` in `.github/workflows/ci.yml` | Behind a guard of `detect` (on when the repository has a `playwright.config.*`), in the `needs` of `ci-ok`. Installs Chromium with its system libraries and runs `pnpm test:e2e` |

## How it extends the core

- `module.json` `ci` adds the guard and the job; the core's `pnpm test:e2e` runs the `test:e2e`
  script of every package and app, and `pnpm verify` runs it too.
- `module.json` `gates` makes `packages/browser-a11y/` a gate (`CODEOWNERS` and the `gate:human`
  list): its tags and the way it fails decide what the CI blocks, and nothing else would catch a
  change that drops a tag or swallows a violation.
- `module.json` `licenseExceptions` records `axe-core` and `@axe-core/playwright`, both MPL-2.0, in
  `.github/license-policy.json`. MPL-2.0 is copyleft per file: they are used unmodified, only in
  browser tests, and never reach an app bundle. The core's list of allowed licenses does not change.
- `module.json` adds the `packages/browser-a11y` row to "Apps e pacotes" in `.sdd/MAP.md`.

## Running it

Once per machine, install the browser Playwright drives (about 300 MB):

```
pnpm --filter ./packages/browser-a11y exec playwright install chromium
```

Then `pnpm test:e2e`, or `pnpm verify`, which runs it with the other gates. On the CI runner the job
installs Chromium itself.

## Using it in an app

An app under `apps/` with its own Playwright tests depends on `@playwright/test` and on this package,
has its own `playwright.config.ts` and a `test:e2e` script, and calls the helper once the page
reached the state to check:

```ts
import { expectAccessible } from '@<scope>/browser-a11y';
import { test } from '@playwright/test';

test('the sign-in page meets WCAG 2.2 AA', async ({ page }) => {
  await page.goto('/sign-in');
  await expectAccessible(page);
});
```

Automatic checks find about a third of the problems (`accessibility.md` §7): the keyboard and screen
reader passes still happen by hand.

## Dependencies

Exact, past the 7 day minimum release age, with no advisory in `pnpm audit`:

| Package | Why |
|---|---|
| `@playwright/test` | The browser test runner. 1.65.2, the latest release past the minimum age when the module was written; a peer dependency, so an app shares the version |
| `@axe-core/playwright` | Runs axe-core, the accessibility engine, inside a Playwright page. Deque's own integration; brings `axe-core` |
