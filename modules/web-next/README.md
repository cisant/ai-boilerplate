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

## How it extends the core

- `module.json` adds one row per context to the trigger table of `.sdd/knowledge/README.md`.
- The contexts point to `security.md` §1, §2, §3 and §8, `code.md` §1 and `release.md` §4 instead of
  repeating them.
- No dependency and no tooling yet: these are the module's first delivery (#68). The lint rules
  (`jsx-a11y`, the Next plugin) and the CSP and headers helper come in later deliveries, and the
  browser accessibility check is the separate `playwright` module, opted into with
  `--modules web-next,playwright`.

## What the project still decides

The `dev` command and the local environment are the project's: the `/bootstrap` fills them into
`MAP.md` from the app's own `package.json`.
