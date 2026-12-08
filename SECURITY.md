# Security policy

This repository ships security controls (hooks, CI jobs, lint rules, agent permissions) that
other projects copy. A weakness here spreads to every project that applied it, so reports are
welcome and taken seriously.

## Reporting a vulnerability

**Do not open a public issue.** Use GitHub's private vulnerability reporting: the **Security**
tab of this repository, then **Report a vulnerability**.

Include what you found, the file and line, how to reproduce it, and what an attacker gains. A
bypass of a control counts as a vulnerability even without a working exploit, for example a
`git push` form that reaches `main` past `.claude/hooks/guard.mjs`, or a lint rule that a
specific syntax silently escapes.

You will get an answer within 7 days. Fixed issues are listed in [`CHANGELOG.md`](CHANGELOG.md)
with credit, unless you prefer otherwise.

## Scope

- Everything under `core/` and `modules/`, and the installer `apply.mjs`.
- Not in scope: vulnerabilities in third-party dependencies with no specific impact here
  (report those upstream), and projects that changed the copied files after applying them.
