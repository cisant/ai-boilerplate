---
description: Leva de uma ideia ainda solta ao brief preenchido, à stack decidida e às issues da primeira milestone em status:draft. Rodar depois do /bootstrap inicial e antes do /next, ou de novo para uma feature que ainda é só ideia ou para um projeto sem stack decidida
argument-hint: "[a ideia em uma frase, opcional]"
---

Use depois do `/bootstrap inicial`, quando ainda não há fila: ordem `/bootstrap` → `/brainstorm` →
issue de base, se falta o app → dev marca `status:ready` → `/next`. Também serve no meio do projeto,
para uma feature que ainda é só ideia: aí ele só acrescenta ao brief e cria as issues numa milestone
nova.

**Projeto com brief e issues, mas sem app nem ADR de stack:** rode só o que falta. Pule os passos 2,
3 e 5, decida a stack (passo 4), proponha a issue de base e o que muda nas issues abertas que
dependem dela (passo 6). O brief e as issues que existem não são recriados: no brief entra, no
máximo, a pergunta da stack que o dev não souber responder.

Precisa do dev do começo ao fim. **Sem ninguém para responder** (`claude -p`, sessão sem dev): diga
que o `/brainstorm` precisa do dev e pare, sem editar nada.

## Passos

1. **Leia** `AGENTS.md`, contrato, brief, `MAP.md`, `DECISIONS/` e `.sdd/local/` por último, e as
   milestones e issues que já existem (`gh api repos/{owner}/{repo}/milestones`,
   `gh issue list --state open`). O que o brief já responde não se pergunta de novo. Veja também se
   há app (`apps/*`, ou onde o `MAP.md` diz) e ADR de stack (`.sdd/DECISIONS/ADR-*-stack.md`): o
   passo 4 depende disso.
2. **Divergir.** Entreviste o dev sobre o que o brief não responde, numa rodada agrupada (não uma
   pergunta por vez): o problema, quem usa, o que já existe hoje (concorrente, planilha, processo à
   mão), e os itens de Produto do passo 5.
   - **Como perguntar:** com a ferramenta interativa de perguntas (no Claude Code, a de múltipla
     escolha, que sempre oferece "Outro"). Sem ela, uma mensagem com as perguntas numeradas.
   - **Espere as respostas** antes de propor caminhos: eles saem delas.
   - Com as respostas, proponha **2 ou 3 caminhos de produto**, cada um com o fluxo principal, os
     prós e os contras. Diga qual recomenda e por quê, como proposta.
3. **Convergir.** O dev escolhe um caminho (ou mistura). **Espere a escolha:** recomendação não é
   escolha.
4. **Stack.** Se já há app ou ADR de stack, leia de lá e não pergunte: só o que os dois não
   respondem e o produto passou a precisar (um banco, num app que não tinha) é pergunta. Sem eles,
   pergunte numa rodada, do mesmo jeito do passo 2:
   - Tem interface web? Com qual framework? E o servidor, é o mesmo app ou outro?
   - Guarda dados? Em qual banco e com qual ORM ou biblioteca de acesso?
   - Onde o app e o banco rodam em desenvolvimento?

   Pode recomendar uma opção, com o motivo tirado do produto. Quem decide é o dev: sem a resposta
   dele, nada é padrão.
   - **Decidiu:** escreva `.sdd/DECISIONS/ADR-<AAAA-MM-DD>-stack.md` pelo
     [molde](../../.sdd/features/template/DECISIONS/ADR-template.md), com as alternativas, mostre-o e
     espere a aprovação. O ADR registra a escolha e não instala nada.
   - **Não sabe:** a pergunta vai para "Perguntas abertas" do brief, e nenhuma issue que dependa
     dela é criada.
   - **Módulos:** app web pede o módulo `web`; banco relacional pede o `database`. Compare com
     `modules` do `.boilerplate.json` e diga cada um que falta, por que o produto o pede e que ele
     entra pelo [`/update`](update.md), se o dev o escolher.
5. **Brief.** Preencha no `PROJECT-BRIEF.md` **só** estas seções, com as respostas e a escolha:
   - **Produto:** o que é e para quem, o fluxo principal, os tipos de usuário e quem paga, o
     diferencial, a região de lançamento e o estágio (ideia, MVP, lançado). Comandos seguintes leem
     esses campos em vez de perguntar de novo.
   - **Limites e prioridades**, **Glossário** e **Perguntas abertas**.
   - O que o dev não decidiu ou pulou vai para **Perguntas abertas**, com a pergunta feita, e nunca
     vira palpite. Não toque em "Forma de trabalho" nem em "Decisões humanas".
   - Mostre o diff do brief e **espere a aprovação**: o brief é mantido por pessoas.
6. **Decompor.** Proponha as milestones e, só para a primeira, as issues, numa lista:
   - **A issue de base vem primeiro**, quando a stack está decidida e falta o app ou o banco de que
     as outras precisam. Ela entrega o app em `apps/<nome>`, o banco local (numa porta livre, vinda de
     variável: outros projetos do dev podem estar no ar) e a primeira migração, se houver banco,
     `pnpm dev` e `pnpm verify` funcionando e as linhas do `MAP.md`, e nenhuma feature. Leva
     `gate:human` (dependência nova) e um `DESIGN.md` que cobre também o modelo de dados desta
     milestone. Se não couber num PR, são duas: o app, depois o banco.
   - **A base se executa no modo assistido** (contrato §3.1), e o corpo dela diz isso: o design
     espera a aprovação do dev antes do código, e instalar pacote pede confirmação, que o `/next`
     sem ninguém olhando não tem. Por isso ela leva `gate:assisted`, que o `/next` nunca pega. O
     mesmo rótulo vai em outra issue que case com um gatilho do
     [`DESIGN.md`](../../.sdd/features/template/DESIGN.md) sem design já aprovado, ou com outro caso
     do `gate:assisted` no contrato §3.2. Definida, a issue assistida pode receber `status:ready` do
     dev como as outras: ele diz que está pronta, não que o `/next` a pega.
   - Toda issue que precisa do app ou do banco leva "Blocked by" da base e, em "Design de
     referência", aponta o `DESIGN.md` dela quando usa o modelo de dados. Issue aberta antes da
     base recebe as duas coisas, e o que mais lhe faltar desta lista, por edição do corpo. A edição
     invalida um `status:ready` anterior: o dev aprova de novo.
   - Cada issue com título, o que entrega, critérios de aceite que uma máquina verifica (um teste,
     um comando, uma saída) e "Blocked by #N" quando depender de outra.
   - Issue com critério que só se prova num painel, numa conta externa ou em produção sai já dividida
     em duas, como diz o contrato §3.2 ("Critério que só se prova fora do repositório"). Junta, o
     `/next` a bloqueia.
   - Cada issue diz se inclui interface: tela, só servidor, os dois ou nenhum. Com tela, pelo menos
     um critério é visual.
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
   - Issue que casa com o `gate:human` do contrato §3.2 leva esse rótulo, e a que casa com o
     `gate:assisted`, também. Os dois são independentes. A lista que você mostra ao dev diz os gates
     de cada issue: a aprovação dela é a que autoriza pôr o `gate:assisted`.
   - Com o módulo `audit` aplicado (`modules` do `.boilerplate.json`), a lista diz quais issues devem
     levar `audit:required` (contrato §3.2) e o motivo de cada uma. A aprovação dela autoriza pôr o
     rótulo.
   - Criar milestone e issue, ou editar uma que existe, é ação externa: mostre a lista e
     **espere a aprovação**.
7. **Criar**, aprovado, um comando por vez, a issue de base antes das que ela bloqueia: a milestone
   (`gh api repos/{owner}/{repo}/milestones -f title=<título>`) e cada issue com
   `gh issue create --title <título> --body-file <arquivo> --milestone <título> --label status:draft`
   (mais `type:`, `gate:human`, `gate:assisted` e `audit:required` quando couber; falta um dos dois
   últimos no repositório: crie-o como no passo 6 do [`/bootstrap`](bootstrap.md)). A que já existe
   muda com `gh issue edit <n> --body-file <arquivo>`, a partir do corpo atual. **Nenhuma** sai como
   `status:ready`: esse rótulo é a aprovação do dev, e o hook `guard.mjs` o recusa.
8. **Entregar o brief e o ADR.** O `/next` parte da `main`, e o que ficar só na sua árvore não existe
   para ele. Abra um PR com os dois (contrato §4 e §5), com `Refs:` da issue de base ou, sem ela, da
   primeira issue criada, e sem `Closes`. O merge é do dev.
9. **Fim.** Liste o que criou (links das issues e do PR) e diga os próximos passos do dev, na ordem,
   só os que se aplicam:
   1. fazer o merge do PR do brief e do ADR;
   2. rodar o [`/update`](update.md) com os módulos que faltam e ele escolheu;
   3. rodar o [`/bootstrap revisao`](bootstrap.md), que propõe os domínios de documentação da stack
      decidida e dos serviços que as issues usam: sem eles, o `/next` bloqueia a issue que precisa
      dessa documentação;
   4. pedir a issue de base numa sessão aberta ("faça a #N") e fazer o merge dela;
   5. revisar as issues e trocar `status:draft` (ou `status:blocked`, na que travou por falta
      de stack) por `status:ready` nas que aprova. Só então o `/next` pega as que não têm
      `gate:assisted`; as que têm, o dev pede numa sessão aberta, como a de base.

## Nunca

- Pôr `status:ready` em issue, nem sugerir que o agente o faça.
- Preencher seção do brief fora das listadas no passo 5, ou decidir algo que está em Perguntas
  abertas.
- Criar ou editar milestone ou issue antes de o dev aprovar a lista.
- Escolher framework, banco ou ORM pelo dev, ou criar issue que dependa de uma stack não decidida.
