# seo

For a public site (landing page, blog, institutional, store) that has to be found by search engines
(SEO) and cited by AI assistants that answer with sources (GEO). It needs the `web` module: apply
with `--modules web,seo`. The installer does not check this. `seo.md` points to `web`'s
`accessibility.md` for headings, alternative text, link text and layout, and to `web-security.md`
for raw HTML, instead of repeating them, so without `web` those rules are missing.

The module is instructions only: no package, no dependency, no lint, no CI job. What is specific to
a framework (today, Next.js) lives in its own section of the context.

## What it adds

| Path in the project | What it is |
|---|---|
| `.sdd/knowledge/contexts/seo.md` | What the server's response must have for a page to be found: crawling and indexing, page content, structured data and sharing, performance and rendering, AI answers. §6 is Next's; §7 has the rows a public page adds to the demand's `VALIDATION.md`. Ends in a checklist |
| `.sdd/knowledge/playbooks/lancamento-de-site.md` | Go-live, change of domain or URL structure, and a page that left the search results: what to check before the deploy, with `curl` against production, in the search engines' consoles (a person's step) and in the weeks after |
| `.sdd/DECISIONS/robos-de-ia-template.md` | Template of the ADR on which AI crawlers read the site: training, search with citation and visits a person asks for, and what blocking each one costs. Without the `ADR-` prefix, so the folder's listing does not show it as a decision made |

## How it extends the core

`module.json` adds rows only:

- `MODULE_CONTEXT_ROWS`: the trigger of `seo.md`.
- `MODULE_PLAYBOOK_ROWS`: the trigger of the launch playbook.
- `MODULE_LIMIT_ROWS`: the Core Web Vitals targets in `NON-FUNCTIONAL-REQUIREMENTS.md`. The values
  come filled because they are the thresholds the search engine publishes, not an estimate; a
  project may set stricter ones.
- `MODULE_LOOKUP_ROWS`: where the ADR template is.

The `VALIDATION.md` rows stay in `seo.md` §7, since the core's template has no placeholder for a
module. With the `playwright` module they become the demand's test.

JSON-LD needs no exception to `web`'s `web-security/no-raw-html`: `seo.md` §6 renders it as the text
of the `<script>`, with `<` escaped, instead of `dangerouslySetInnerHTML`.

## Mechanisms considered

By the kit's criterion ([`CONTRIBUTING.md`](../../CONTRIBUTING.md), "Instruction before mechanism").

| Candidate | Decision | Why |
|---|---|---|
| Check for `noindex`, `Disallow: /` or a canonical on another host in production | Instruction | The mistake is silent, so it was the serious candidate. But it comes from the production environment (a variable, a CDN rule), which neither the build nor the CI sees: there the check would run with a value the CI itself declares, and pass while production is out of the index. What catches it is a request to production after the deploy, step 4 of the playbook. The part that is code, the decision by environment, has a test on both sides, asked for in `seo.md` §1. It is also reversible: the pages come back once fixed |
| Check for broken internal links | Instruction | Silent but reversible, and a crawler would be a dependency. It is a rule of `seo.md` §1, for the demand that removes or renames the target; the search console reports what escapes |

A project that has a deploy pipeline can run step 4 as its last job; the kit has no deploy to attach
it to.

## What the project still decides

The AI crawler policy, the analytics tool and its legal basis, the production host, and who owns the
Search Console and Bing Webmaster Tools accounts. Content strategy and keyword research are outside
the module.

Crawler names, limits and framework behavior change. `seo.md` follows the vendors' documentation as
of December 2026, and the ADR template links each vendor's page to check again.
