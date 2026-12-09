# Postmortem: <título curto do incidente>

> Molde. Copie para `.sdd/features/<AAAA-MM-DD>-postmortem-<slug>/POSTMORTEM.md`, com a data do
> início do incidente, e escreva em até 5 dias úteis depois de encerrado o impacto
> ([`incidente.md`](incidente.md) §4).
>
> **Sem culpados.** O texto descreve o sistema e as decisões, nunca a pessoa: "o deploy subiu sem
> o check X" e não "Fulano esqueceu o check X". Quem agiu fez o que fazia sentido com o que sabia
> na hora; o que interessa é por que o sistema permitiu. Nenhum dado pessoal de usuário entra aqui
> (`security.md` §4): conte titulares, não os nomeie.

## Resumo

Duas ou três frases: o que aconteceu, para quem e por quanto tempo.

## Impacto

| Dimensão | Valor |
|---|---|
| Início e fim do impacto (UTC) |  |
| Tempo até detectar e até conter |  |
| Usuários ou requisições afetados |  |
| Dado pessoal exposto (que dados, quantos titulares) |  |
| Orçamento de erro do SLO consumido |  |
| Comunicação feita (usuários, ANPD, titulares) |  |

## Linha do tempo

Em UTC, do primeiro sinal ao encerramento. Inclua o que foi tentado e não funcionou.

| Horário | O que aconteceu |
|---|---|

## Causa

O que falhou e por que o sistema deixou falhar. Pergunte "por quê" até chegar a algo que uma
mudança de código, processo ou portão resolve; "erro humano" nunca é a última resposta.

## Detecção

Como o incidente foi notado (alerta, usuário, acaso) e o que teria feito notar antes.

## O que funcionou e o que atrapalhou

## Ações

Cada uma vira issue com dono. Prefira a que muda o sistema (um teste, um alerta, um portão) à que
pede mais cuidado.

| Ação | Tipo (prevenir, detectar, mitigar) | Issue |
|---|---|---|
