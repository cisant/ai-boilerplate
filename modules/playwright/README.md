# playwright

Playwright as the project's browser, in service of the real validation of `/next` (contract §6,
`next.md` step 8): it follows the `VALIDATION.md` script, saves the screenshot of each interface
case and runs axe on the same page. The browser tool is the project's choice (#68), so `web` does
not bring it: a project that wants Playwright opts into this module (`--modules web,playwright`; it
also applies on its own).

The module brings no package and no dependency. Playwright is a dependency of the app that uses it,
and the CI job turns on only when an app has a Playwright config (#131).

## What it adds

| Path in the project | What it is |
|---|---|
| `.sdd/knowledge/contexts/playwright.md` | How an app turns Playwright on (its dependencies, `test:e2e` script, `playwright.config.ts`, the license exception for `@axe-core/playwright` (`axe-core` is already in the core's policy), installing Chromium once per machine); how `/next` turns the `VALIDATION.md` script into the demand's test, with the screenshot in `prints/` and the `AxeBuilder` call on the WCAG 2.2 AA tags; and what every screen test does |
| Job `playwright` in `.github/workflows/ci.yml` | Behind a guard of `detect`, on when the repository has an `apps/*/playwright.config.*`, in the `needs` of `ci-ok`. Installs Chromium with its system libraries in each such app and runs `pnpm test:e2e` |

## How it extends the core

- `module.json` `rows` adds the trigger row of `contexts/playwright.md` to `.sdd/knowledge/README.md`.
- `module.json` `ci` adds the guard and the job. The core's `pnpm test:e2e` runs the `test:e2e`
  script of every app, and `pnpm verify` runs it too.

No gate and no license exception: the context is under `.sdd/knowledge/`, already a gate, and
`@axe-core/playwright`, under an MPL-2.0 license, is the app's dependency, so the project records
its exception when an app brings it (`playwright.md` §1).

## Without an app, with an app

| Project | CI | `pnpm verify` |
|---|---|---|
| The module and no app with a Playwright config | No `playwright` job | Green without Chromium: no package has a `test:e2e` script |
| An app with `apps/<app>/playwright.config.*` | The job installs Chromium and runs `pnpm test:e2e` | Runs the app's browser tests, so each machine installs Chromium once: `pnpm --filter ./apps/<app> exec playwright install chromium` |

`pnpm verify` keeps the browser tests when an app has them, instead of skipping them when Chromium
is missing: a green verify that did not run them would prove nothing, and Playwright already fails
with the install command.
