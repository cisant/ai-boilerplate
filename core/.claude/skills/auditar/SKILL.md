---
name: auditar
description: Audita uma entrega contra AGENTS.md, o contrato de execução, os padrões de código e segurança do .sdd/knowledge/ e os ADRs, e devolve violações por severidade com veredito. Rodar ao final de uma entrega, antes de abrir o PR.
argument-hint: "[caminho | pasta | #issue, vazio audita o worktree]"
disable-model-invocation: true
context: fork
agent: auditor-padroes
background: false
---

Audite a entrega seguindo o seu procedimento.

Escopo: $ARGUMENTS

Se o escopo acima estiver vazio, use o escopo padrão do procedimento (worktree; depois a branch
contra a `main`; depois o último commit).
