---
description: Leva de uma ideia ainda solta ao brief preenchido e às issues da primeira milestone em status:draft. Rodar depois do /bootstrap inicial e antes do /next, ou de novo para uma feature que ainda é só ideia
argument-hint: "[a ideia em uma frase, opcional]"
---

Use depois do `/bootstrap inicial`, quando ainda não há fila: ordem `/bootstrap` → `/brainstorm` →
dev marca `status:ready` → `/next`. Também serve no meio do projeto, para uma feature que ainda é
só ideia: aí ele só acrescenta ao brief e cria as issues numa milestone nova.

Precisa do dev do começo ao fim. **Sem ninguém para responder** (`claude -p`, sessão sem dev): diga
que o `/brainstorm` precisa do dev e pare, sem editar nada.

## Passos

1. **Leia** `AGENTS.md`, contrato, brief, `MAP.md`, `DECISIONS/` e `.sdd/local/` por último, e as
   milestones e issues que já existem (`gh api repos/{owner}/{repo}/milestones`,
   `gh issue list --state open`). O que o brief já responde não se pergunta de novo.
2. **Divergir.** Entreviste o dev sobre o que o brief não responde, numa rodada agrupada (não uma
   pergunta por vez): o problema, quem usa, o que já existe hoje (concorrente, planilha, processo à
   mão), e os itens de Produto do passo 4.
   - **Como perguntar:** com a ferramenta interativa de perguntas (no Claude Code, a de múltipla
     escolha, que sempre oferece "Outro"). Sem ela, uma mensagem com as perguntas numeradas.
   - **Espere as respostas** antes de propor caminhos: eles saem delas.
   - Com as respostas, proponha **2 ou 3 caminhos de produto**, cada um com o fluxo principal, os
     prós e os contras. Diga qual recomenda e por quê, como proposta.
3. **Convergir.** O dev escolhe um caminho (ou mistura). **Espere a escolha:** recomendação não é
   escolha.
4. **Brief.** Preencha no `PROJECT-BRIEF.md` **só** estas seções, com as respostas e a escolha:
   - **Produto:** o que é e para quem, o fluxo principal, os tipos de usuário e quem paga, o
     diferencial, a região de lançamento e o estágio (ideia, MVP, lançado). Comandos seguintes leem
     esses campos em vez de perguntar de novo.
   - **Limites e prioridades**, **Glossário** e **Perguntas abertas**.
   - O que o dev não decidiu ou pulou vai para **Perguntas abertas**, com a pergunta feita, e nunca
     vira palpite. Não toque em "Forma de trabalho" nem em "Decisões humanas".
   - Mostre o diff do brief e **espere a aprovação**: o brief é mantido por pessoas.
5. **Decompor.** Proponha as milestones e, só para a primeira, as issues, numa lista:
   - Cada issue com título, o que entrega, critérios de aceite que uma máquina verifica (um teste,
     um comando, uma saída) e "Blocked by #N" quando depender de outra.
   - Critério visual se escreve como algo que se confere rodando o sistema: o token de design ou a
     classe usada, o texto exibido, o estado do componente, o elemento presente ou ausente ("o
     botão Salvar usa o token `primary`", não "o botão fica bonito"). O `/next` o confere no
     `VALIDATION.md`, com print. Critério que só uma pessoa julga ("fica bonito") faz o `/next`
     bloquear a issue: reescreva assim ou mande para Perguntas abertas.
   - Issue que muda comportamento responde, na seção "O que não pode acontecer" do molde
     `demand.yml`: o que não pode acontecer (quem não pode, que dado não vaza)? E se rodar duas
     vezes? E se falhar no meio? Que entrada de fora pode tentar mudar o comportamento? Cada
     resposta é um critério com teste, ou "não se aplica" com o motivo.
   - Cada issue cabe num PR do contrato §5 (até umas 400 linhas de código e 8 arquivos). Maior:
     divida.
   - Issue que casa com o `gate:human` do contrato §3.2 leva esse rótulo.
   - Criar milestone e issue no GitHub é ação externa: mostre a lista e **espere a aprovação**.
6. **Criar**, aprovado, um comando por vez: a milestone
   (`gh api repos/{owner}/{repo}/milestones -f title=<título>`) e cada issue com
   `gh issue create --title <título> --body-file <arquivo> --milestone <título> --label status:draft`
   (mais `type:` e `gate:human` quando couber). **Nenhuma** sai como `status:ready`: esse rótulo é a
   aprovação do dev, e o hook `guard.mjs` o recusa.
7. **Fim.** Liste o que criou (links das issues) e diga que o próximo passo é do dev: revisar as
   issues e trocar `status:draft` por `status:ready` nas que aprova. Só então o `/next` as pega.

## Nunca

- Pôr `status:ready` em issue, nem sugerir que o agente o faça.
- Preencher seção do brief fora das listadas no passo 4, ou decidir algo que está em Perguntas
  abertas.
- Criar milestone ou issue antes de o dev aprovar a lista.
