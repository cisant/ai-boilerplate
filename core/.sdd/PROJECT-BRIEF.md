# Brief do projeto

> Mantido por pessoas. O agente lê, nunca reescreve sem pedido. Tudo o que não está aqui e não está
> num ADR é pergunta para o dev.

## Produto

O que é, para quem, e o problema que resolve. Duas a cinco frases. O
[`/brainstorm`](../.claude/commands/brainstorm.md) preenche esta seção com o dev.

- Fluxo principal:
- Tipos de usuário e quem paga:
- Diferencial:
- Região de lançamento:
- Estágio (ideia, MVP, lançado):

## Limites e prioridades

- O que importa mais quando duas coisas competem (ex.: segurança antes de prazo).
- O que está fora do escopo do produto.

## Forma de trabalho

- Aprovadores: {{OWNER}}
  Quem aprova o `gate:human` e o `status:ready` do modo autônomo: logins do GitHub separados por
  vírgula, nesta linha e neste formato (time não serve). O `/next` lê a lista daqui, na `main` do
  GitHub (`next-check.mjs approvers`).
- Merge sem proteção de branch: não
  Só para repositório sem proteção de branch nem ruleset (privado no GitHub Free). Com `sim`, nesta
  linha e neste formato, o `/next` faz merge sem o GitHub exigir `ci-ok`, pelo caminho conferido do
  contrato §3.2. Decisão de pessoa: o risco aceito está no ADR "merge sem proteção de branch" em
  `DECISIONS/`. Sem a linha, ou com outro valor, nada muda (`next-check.mjs merge-opt-in`).
- Orçamento do modo autônomo por issue (contrato §3.2): horas de relógio e custo máximo de modelo.
  Sem os dois números, o `/next` não roda.
- Cadência de milestones e como uma milestone fecha (passo "Fechamento de milestone" do `/next`).

## Glossário

Os termos do domínio como o time os usa, um por linha: termo, o que significa, e o nome em inglês
que ele tem no código. Pessoas e agentes nomeiam as coisas por aqui, para o mesmo conceito não ter
três nomes.

| Termo | Significado | No código |
|---|---|---|

## Decisões humanas

Decisões tomadas por pessoas que ainda não viraram ADR. Uma linha cada, com a data.

## Perguntas abertas

Numeradas. O agente nunca decide sozinho nada que esteja aqui (contrato §2).

1.
