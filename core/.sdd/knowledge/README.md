# `knowledge/`: mapa do código real

> Guias vivos. Existem para o agente responder pela documentação em vez de varrer o código. O
> contrato os mantém honestos (§5: mudou o comportamento, corrige o guia no mesmo PR).

## Princípios

- **Responda pelo conhecimento antes de varrer código.** Busca no código é dirigida e só quando a
  documentação não cobre.
- **Análise feita para uma demanda não vem para cá:** fica na pasta da demanda.

## Pastas e gatilhos

| Arquivo | Leia quando a tarefa… |
|---|---|
| [`contexts/code.md`](contexts/code.md) | toca qualquer código |
| [`contexts/security.md`](contexts/security.md) | toca qualquer código, dependência, CI ou `.claude/` |
| [`playbooks/README.md`](playbooks/README.md) | casa com um gatilho do índice |

Os módulos aplicados acrescentam contextos (ex.: `contexts/web.md`, `contexts/api.md`) e uma linha
nesta tabela. Contexto novo só quando a área tiver armadilhas próprias.
