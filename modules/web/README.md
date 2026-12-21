# web

For a product with web apps under `apps/*`, whatever the framework. Apply with `--modules web`; the
smoke job of this repository applies it on top of the core and runs the project's own gates. The
module brings rules, not an app: the project already has one, and an app generated here would be a
skeleton to keep up with every framework release. What is specific to a framework (today, Next.js)
lives in its own section of each context and package README, and its lint turns on only in the apps
that use it.

## What it adds

| Path in the project | What it is |
|---|---|
| `.sdd/knowledge/contexts/accessibility.md` | WCAG 2.2 AA by default (or the "Meta de acessibilidade" row of `NON-FUNCTIONAL-REQUIREMENTS.md`): semantics, keyboard and focus, forms, content and media, contrast and zoom, dynamic changes, and how to test them. Ends in a checklist |
| `.sdd/knowledge/contexts/design-system.md` | Layers from tokens to features, semantic tokens, using and creating components, breaking changes to props. Ends in a checklist |
| `.sdd/knowledge/contexts/web-security.md` | What the browser adds to `security.md`: output escaping and raw HTML, URL schemes, public bundle variables, CSRF, CORS, security headers where the app builds its responses, `security.txt`, and the session cookie details `authentication.md` §1 leaves to the module; §4 holds what is Next's (`NEXT_PUBLIC_`, the `proxy`, the Next lint). Ends in a checklist |
| `packages/web-lint` | The lint of the apps under `apps/` (#71), as `webStandards()`. In every app: the recommended set of `eslint-plugin-jsx-a11y-x` and two rules of its own for `web-security.md` §1, `web-security/no-raw-html` and `web-security/no-public-secret` (a secret-sounding name behind the public prefix of Next, Vite, SvelteKit and Astro, Create React App, Expo, Nuxt or Gatsby). Only in an app whose own `package.json` depends on `next` (`next-apps.mjs`): the Next plugin's `core-web-vitals` set. Every rule it turns on is an error. Each rule of its own has a fixture in `lint-fixtures/` that proves it fires, and one case per plugin proves which apps get it, where `web/` is a Next app and `spa/` an app without Next; a rule of `jsx-a11y-x` or of the Next plugin has none, since its plugin tests it |
| `packages/security-headers` | The headers of `web-security.md` §2 for wherever the app builds its responses (#72): `createNonce()` (Web Crypto, once per request) and `buildSecurityHeaders({ nonce, origins })`, a CSP with the nonce and `'strict-dynamic'` and no `'unsafe-inline'` or `'unsafe-eval'`, plus HSTS, `nosniff`, `Referrer-Policy` and framing protection. An app's own origins widen only the directive they are listed under, and a malformed origin or nonce throws instead of silently breaking the policy. Its README shows the call from a plain Node server and from a Next `proxy.ts`. No dependency |

## How it extends the core

- `module.json` adds one row per context to the trigger table of `.sdd/knowledge/README.md`, the
  `packages/web-lint` and `packages/security-headers` rows to "Apps e pacotes" in `.sdd/MAP.md`,
  and the `lint` field: the root
  `eslint.config.mjs` imports `./packages/web-lint/index.mjs` and pushes
  `webStandards({ rootDir: import.meta.dirname })` after `codeStandards()`. The root `package.json`
  gets no dependency; the package brings its own.
- Its `gates` field makes `packages/web-lint/` and `packages/security-headers/` gates of the
  project: each gets a line in `.github/CODEOWNERS`, the list of the gates the contract §3.2
  points to. The first is lint, like the core's `packages/eslint-config/`; the
  second is the policy the apps send to the browser, where one loosened directive opens the app to
  script injection or framing. A change to either needs the owner's review.
- `axe-core` (MPL-2.0), which comes with `eslint-plugin-jsx-a11y-x`, used unmodified and only by
  the lint, never reaching an app bundle, is excepted by name in the core's
  `.github/license-policy.json`, so the module adds no exception. The core's list of allowed
  licenses does not change.
- The blocks match only `apps/**` and set no rule the core sets: its own rules are a local plugin
  (`web-security/*`) instead of `no-restricted-syntax`, which is the `code-style` module's. The
  first block adds the
  browser globals and the accessibility and web security rules to every app. Then one block per Next
  app matches only that app's files and points the Next rules at it (`settings.next.rootDir`). Which
  apps are Next is read from each app's `package.json` when ESLint loads the config, so a new Next
  app gets the Next rules with no change to the config. An app that takes `next` from the root
  `package.json` instead of its own gets no Next rules: declare it in the app, as a workspace
  package does.
- Two Pages Router rules of the Next plugin are off, `no-head-element` and
  `no-before-interactive-script-outside-document`: they tell the router by an `app/` anywhere in the
  absolute path, so they go silent in a repository under a folder like `my-app/` or `/app`.
- The contexts point to `security.md` §1, §2 and §3, `authentication.md` §1, `code.md` §1 and `release.md` §4 instead of
  repeating them, and each section of `accessibility.md` and `web-security.md` names the rules that
  enforce it.
- The module does not write the app's server or `proxy.ts`: the app calls
  `packages/security-headers` from its own, as the package README shows. The browser accessibility
  check is the separate `playwright` module, opted into with `--modules web,playwright`.

## Dependencies

`packages/security-headers` has none. Those of `packages/web-lint` are all exact, past the 7 day minimum release age, with no advisory of their own in `pnpm audit`:

| Package | Why |
|---|---|
| `eslint-plugin-jsx-a11y-x` | The accessibility rules. It is the `eslint-community` fork of `eslint-plugin-jsx-a11y`, whose last release supports ESLint up to 9 while the core runs ESLint 10; same rules, under `jsx-a11y-x/` |
| `@next/eslint-plugin-next` | The Next rules, the plugin of Next's own `eslint-config-next`, published with every Next release. Installed in every project with the module, its rules on only in the Next apps |
| `globals` | The browser globals for the apps, at the version the core's `eslint-config` already uses |

## What the project still decides

The `dev` command and the local environment are the project's: the `/bootstrap` fills them into
`MAP.md` from the app's own `package.json`.

So is the order of a Next app's `typecheck` and `build`. The core's `turbo.json` runs the two side
by side, and `pnpm verify` runs both. A `typecheck` that starts with `next typegen` writes
`.next/types/`, which `next build` deletes when it starts, so now and then `tsc` fails with
`ENOENT` on `.next/types/routes.d.ts` while it passes alone. Order them in the app's own
`turbo.json`, which leaves every other app and package as the core has them:

```json
{
  "extends": ["//"],
  "tasks": {
    "build": { "dependsOn": ["^build", "typecheck"] }
  }
}
```

The build then waits for the typecheck, in `pnpm verify` and in the CI `build` job alike.

So is a lint config of Next the project already has. A block of `eslint-config-next` (the
`next` and `next/core-web-vitals` configs Next generates) registers `@next/next` for every file,
and the module registers it again for the files of each Next app, so ESLint stops on the first
file of a Next app with `Cannot redefine plugin "@next/next"`, even with the same version. While
the app is in the `ignores` of `eslint.config.mjs`, nothing fails, and it breaks the day the app
enters the lint. When the module enters a project, look for the block with
`grep -n "eslint-config-next" eslint.config.mjs`. If there is one, take only `@next/next` out of
it, plugin and rules: the module already turns on the plugin's `core-web-vitals` set in each Next
app. Keep the rest of the block (`react`, `react-hooks`, `import`, `jsx-a11y`, the TypeScript
parser and the ignores of `out/`, `build/` and `next-env.d.ts`): the module does not bring them,
and removing the whole block drops `react-hooks/rules-of-hooks` with no error to show it.

```js
import nextVitals from 'eslint-config-next/core-web-vitals';

// The web module registers @next/next in each Next app; these blocks keep the rest of
// eslint-config-next. A block without plugins or rules stays without them, so the one with only
// `ignores` still ignores globally.
const isNextPlugin = ([name]) => name === '@next/next' || name.startsWith('@next/next/');
const withoutNext = (entries) => Object.fromEntries(Object.entries(entries).filter((entry) => !isNextPlugin(entry)));
const withoutNextPlugin = (block) => ({
  ...block,
  ...(block.plugins && { plugins: withoutNext(block.plugins) }),
  ...(block.rules && { rules: withoutNext(block.rules) }),
});

config.push(...nextVitals.map(withoutNextPlugin));
```

The rule holds in any format: no block that matches the files of a Next app registers `@next/next`.
A project that joins the plugins, rules and settings of `eslint-config-next` into one block of its
own filters them with the same `withoutNext`:

```js
const joined = (key) => Object.assign({}, ...nextVitals.map((block) => block[key] ?? {}));

config.push({
  files: ['apps/<app>/**/*.{js,jsx,mjs,ts,tsx,mts,cts}'],
  plugins: withoutNext(joined('plugins')),
  rules: withoutNext(joined('rules')),
  settings: joined('settings'),
});
```

Check it on one file of the Next app with `pnpm exec eslint --no-ignore apps/<app>/<file>`: it
stops with `Cannot redefine plugin "@next/next"` before the change and loads the config after it.
Without `--no-ignore`, ESLint does not load the config for an app in the `ignores`: on the folder
it says all its files are ignored, and on a file it only warns `File ignored` and exits 0. If the
app was in the `ignores` only to get around this error, take it out of them.
