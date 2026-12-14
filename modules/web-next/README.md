# web-next

For a product with a Next.js app under `apps/*`. Apply with `--modules web-next`; the smoke job of
this repository applies it on top of the core and runs the project's own gates. The module brings
rules, not an app: the project already has one, and an app generated here would be a skeleton to
keep up with every Next release.

## What it adds

| Path in the project | What it is |
|---|---|
| `.sdd/knowledge/contexts/accessibility.md` | WCAG 2.2 AA by default (or the "Meta de acessibilidade" row of `NON-FUNCTIONAL-REQUIREMENTS.md`): semantics, keyboard and focus, forms, content and media, contrast and zoom, dynamic changes, and how to test them. Ends in a checklist |
| `.sdd/knowledge/contexts/design-system.md` | Layers from tokens to features, semantic tokens, using and creating components, breaking changes to props. Ends in a checklist |
| `.sdd/knowledge/contexts/web-security.md` | What the browser adds to `security.md`: output escaping and raw HTML, URL schemes, `NEXT_PUBLIC_` variables, CSRF, CORS, security headers in the app's `middleware`, `security.txt`, and the session cookie details `security.md` §8 leaves to the module. Ends in a checklist |
| `packages/web-lint` | The lint of the apps under `apps/` (#71), as `webStandards()`: the recommended set of `eslint-plugin-jsx-a11y-x`, the Next plugin's `core-web-vitals` set, and two rules of its own for `web-security.md` §1, `web-security/no-raw-html` and `web-security/no-public-secret`. Every rule it turns on is an error and has a fixture in `lint-fixtures/` that proves it fires; a test fails when one is missing |
| `packages/security-headers` | The headers of `web-security.md` §2 for the app's `proxy` (#72): `createNonce()` (Web Crypto, once per request) and `buildSecurityHeaders({ nonce, origins })`, a CSP with the nonce and `'strict-dynamic'` and no `'unsafe-inline'` or `'unsafe-eval'`, plus HSTS, `nosniff`, `Referrer-Policy` and framing protection. An app's own origins widen only the directive they are listed under, and a malformed origin or nonce throws instead of silently breaking the policy. Its README shows the `proxy.ts` that calls it. No dependency |

## How it extends the core

- `module.json` adds one row per context to the trigger table of `.sdd/knowledge/README.md`, the
  `packages/web-lint` and `packages/security-headers` rows to "Apps e pacotes" in `.sdd/MAP.md`,
  and the `lint` field: the root
  `eslint.config.mjs` imports `./packages/web-lint/index.mjs` and pushes
  `webStandards({ rootDir: import.meta.dirname })` after `codeStandards()`. The root `package.json`
  gets no dependency; the package brings its own.
- Its `gates` field makes `packages/web-lint/` and `packages/security-headers/` gates of the
  project: each gets a line in `.github/CODEOWNERS` and an entry in the `gate:human` list of the
  contract §3.2 and its mirrors. The first is lint, like the core's `packages/eslint-config/`; the
  second is the policy the apps send to the browser, where one loosened directive opens the app to
  script injection or framing. A change to either needs the owner's review.
- The block matches only `apps/**` and sets no rule the core sets: its own rules are a local plugin
  (`web-security/*`) instead of `no-restricted-syntax`, which is the `code-style` module's. It adds the browser
  globals to the apps and points the Next rules at each app (`settings.next.rootDir`, `apps/*/`).
- Two Pages Router rules of the Next plugin are off, `no-head-element` and
  `no-before-interactive-script-outside-document`: they tell the router by an `app/` anywhere in the
  absolute path, so they go silent in a repository under a folder like `my-app/` or `/app`.
- The contexts point to `security.md` §1, §2, §3 and §8, `code.md` §1 and `release.md` §4 instead of
  repeating them, and each section of `accessibility.md` and `web-security.md` names the rules that
  enforce it.
- The module does not write the app's `proxy.ts`: the app calls `packages/security-headers` from
  its own, as the package README shows. The browser accessibility check is the separate
  `playwright` module, opted into with `--modules web-next,playwright`.

## Dependencies

`packages/security-headers` has none. Those of `packages/web-lint` are all exact, past the 7 day minimum release age, with no advisory of their own in `pnpm audit`:

| Package | Why |
|---|---|
| `eslint-plugin-jsx-a11y-x` | The accessibility rules. It is the `eslint-community` fork of `eslint-plugin-jsx-a11y`, whose last release supports ESLint up to 9 while the core runs ESLint 10; same rules, under `jsx-a11y-x/` |
| `@next/eslint-plugin-next` | The Next rules, the plugin of Next's own `eslint-config-next`, published with every Next release |
| `globals` | The browser globals for the apps, at the version the core's `eslint-config` already uses |

## What the project still decides

The `dev` command and the local environment are the project's: the `/bootstrap` fills them into
`MAP.md` from the app's own `package.json`.
