# web-next (planned)

Not installable yet: there is no `files/` folder, so `apply.mjs --modules web-next` refuses it.

`drafts/` holds the knowledge contexts this module will ship, written in the core's format and in
Brazilian Portuguese like every file copied into a project. They came from the previous boilerplate
so nothing was lost when it was retired. When the module is built, each draft moves to
`files/.sdd/knowledge/contexts/`, gains its row in the project's `.sdd/knowledge/README.md` trigger
table through `module.json` (see [`../README.md`](../README.md)), and its checks become tooling where a tool can enforce them (axe in Playwright, ESLint
`jsx-a11y`, the CSP and header tests).

| Draft | Becomes |
|---|---|
| [`drafts/accessibility.md`](drafts/accessibility.md) | `contexts/accessibility.md`, WCAG 2.2 AA by default |
| [`drafts/design-system.md`](drafts/design-system.md) | `contexts/design-system.md` |
| [`drafts/web-security.md`](drafts/web-security.md) | Web sections of the module's security context: output escaping, CSRF, CORS, headers, browser session |

The core's `MAP.md` has no local environment row, because the core ships no app to run. This
module brings the app and its `dev` script, so it also adds the "Local" row to "Ambientes" in the
project's `MAP.md`, with the real command, through a placeholder like the other module rows.
