# `<slug>`: validação real

> Rodando o sistema de verdade (tela no navegador, chamada HTTP, job), não só os testes. Sem hash de
> commit, sem número de PR. Só dados de teste: nunca dado pessoal real, token ou senha, nem no print.

## Ambiente

- **O que subiu e como:** (`pnpm dev`, o navegador usado)
- **Dados:** (seed, mock, serviço local)
- **Data:** <AAAA-MM-DD>

## Roteiro

> Escrito antes do código, no commit do plano, a partir dos critérios de aceite: uma linha por caso
> (sucesso, erro, vazio, limite, sem permissão) e por critério visual. O esperado é algo que se
> confere: o texto exibido, a classe ou o token de design, o estado do componente, o elemento
> presente ou ausente.

| # | Onde (tela, rota, comando) | Caso | Como chegar | Esperado |
|---|---|---|---|---|

## Execução

> Uma linha por linha do roteiro, com o que foi visto de fato. Todo caso de interface tem o print,
> um arquivo em `prints/` desta pasta (`prints/<#>.png`).

| # | Resultado | Observado | Print |
|---|---|---|---|

## Fora da validação

> O que não deu para validar rodando, o motivo e onde está a evidência. Vazio se tudo foi validado.
> Sem navegador, ou sem como subir o sistema, o caso de interface vem para cá, e o PR espera o dev.

| Critério | Motivo | Evidência |
|---|---|---|
