---
name: auditar
description: Audita uma entrega contra AGENTS.md, o contrato de execução, os padrões de código e segurança do .sdd/knowledge/ e os ADRs, e devolve violações por severidade com veredito. Rodar antes de abrir o PR quando a entrega casa com um gatilho do contrato §6 (segurança, portão, dependência nova).
argument-hint: "[caminho | pasta | #issue, vazio audita o worktree]"
context: fork
agent: auditor-padroes
background: false
---

Audite a entrega seguindo o seu procedimento.

Escopo: $ARGUMENTS

Se o escopo acima estiver vazio, use o escopo padrão do procedimento (worktree; depois a branch
contra a `main`; depois o último commit). Se ele diz que o `pnpm verify` passou, não rode lint nem
typecheck de novo.
