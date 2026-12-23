---
name: auditar
description: Audita a entrega, antes do PR, contra os padrões de código e segurança do .sdd/knowledge/, o contrato e os ADRs, e devolve os achados por severidade. Rodar uma vez quando a issue tem audit:required (contrato §6) ou quando o dev pedir. Não substitui o /review.
argument-hint: "[caminho | pasta | #issue, vazio audita o worktree]"
context: fork
agent: auditor-padroes
background: false
---

Audite a entrega seguindo o seu procedimento.

Escopo: $ARGUMENTS

Se o escopo acima estiver vazio, use o escopo padrão do procedimento. Se ele diz que o `pnpm verify`
passou, não rode lint nem typecheck.
