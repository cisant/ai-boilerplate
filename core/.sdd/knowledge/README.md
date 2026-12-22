# `knowledge/`: mapa do código real

> Guias vivos. Dizem onde olhar no código e por quê, e o que o código sozinho não conta: padrões,
> armadilhas, decisões. O contrato os mantém honestos (§5: mudou o comportamento, corrige o guia
> no mesmo PR).

## Princípios

- **O guia diz onde olhar; o código confirma.** Use o guia para achar o arquivo e confirme nele
  antes de afirmar ou mudar algo. Se os dois divergem, vale o código (contrato §1).
- **Análise feita para uma demanda não vem para cá:** fica na pasta da demanda.

## Pastas e gatilhos

| Arquivo | Leia quando a tarefa… |
|---|---|
| [`contexts/code.md`](contexts/code.md) | toca qualquer código |
| [`contexts/security.md`](contexts/security.md) | toca qualquer código, dependência, CI ou `.claude/` |
| [`contexts/authentication.md`](contexts/authentication.md) | cria ou muda login, cadastro, sessão, token, senha, ação sensível, rota pública ou operação cara |
| [`contexts/outbound-http.md`](contexts/outbound-http.md) | cria ou muda o módulo `*.http.ts`, ou faz o servidor buscar uma URL que vem de fora ou de uma integração nova |
| [`contexts/uploads.md`](contexts/uploads.md) | recebe arquivo enviado de fora ou serve um download |
| [`contexts/automated-decisions.md`](contexts/automated-decisions.md) | decide algo sobre uma pessoa sem intervenção humana (crédito, preço, aprovação, moderação, perfil), com regra fixa ou com IA |
| [`contexts/scalability.md`](contexts/scalability.md) | toca consulta, lista, cache, job, fila ou um caminho quente |
| [`contexts/resilience.md`](contexts/resilience.md) | adiciona ou muda chamada a dependência externa (HTTP, banco, cache, fila, SDK), webhook, job, escritas que precisam acontecer juntas ou escrita em mais de um sistema |
| [`contexts/observability.md`](contexts/observability.md) | adiciona caminho de falha, dependência externa, jornada do usuário ou evento de segurança ou dinheiro |
| [`contexts/release.md`](contexts/release.md) | muda esquema ou dados, um contrato consumido por outro, cria feature flag, ou é arriscada de expor de uma vez |
| [`playbooks/README.md`](playbooks/README.md) | casa com um gatilho do índice |{{MODULE_CONTEXT_ROWS}}

Os módulos aplicados acrescentam contextos (ex.: `contexts/web-security.md`, `contexts/llm.md`) e a
linha deles nesta tabela. Num projeto já aplicado, o módulo e a linha chegam pelo
[`/update`](../../.claude/commands/update.md). Contexto novo só quando a área tiver armadilhas
próprias.

Cada contexto termina num checklist: a referência do que o diff precisa atender em cada contexto
que a tarefa acionou, antes de dizer que terminou.
