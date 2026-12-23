---
description: Leva a este projeto as mudanças do boilerplate desde que ele foi aplicado. Cria os arquivos novos e atualiza os que só o boilerplate mudou; mescla com aprovação do dev os que os dois mudaram; oferece os módulos novos e abre um PR. Com `check`, só diz se há mudança a trazer
argument-hint: "[check | caminho de um clone do boilerplate, opcional]"
---

Use quando o boilerplate ganhou algo que este projeto ainda não tem (uma regra, um comando, um
módulo). O `.boilerplate.json` diz o que foi aplicado: o commit, os parâmetros (`--owner`, `--name`,
`--scope`, `--date`), os módulos e o hash de cada arquivo como foi aplicado. A parte mecânica é dos
scripts do boilerplate, testados lá: o `apply.mjs --update` cria e sobrescreve, o `update.mjs`
mescla. Aqui fica o que pede julgamento e a aprovação do dev.

Precisa do dev do começo ao fim. **Sem ninguém para responder** (`claude -p`, sessão sem dev): diga
que o `/update` precisa do dev e pare, sem editar nada.

**Nunca toque um arquivo que só o projeto mudou.** Ele é uma decisão do projeto. Os scripts não o
escrevem, e você também não.

## Só verificar (`/update check`)

Quando o dev só quer saber se há atualização, com `check` ou perguntando. É leitura: sem issue,
branch, clone nem edição, e os passos abaixo não rodam.

1. Leia `commit` e `modules` do `.boilerplate.json`. Sem o arquivo, o boilerplate não foi aplicado
   aqui. Sem `commit`, não há com o que comparar: diga isso, e que o `/update` acha a base pelos
   hashes e passa a gravá-lo. Nos dois casos, pare.
2. Compare com a `main` do boilerplate, trocando só o `<commit>`:

   ```
   gh api repos/cisant/ai-boilerplate/compare/<commit>...main --jq '.status, (.files[] | select(.filename == "CHANGELOG.md") | .patch), (.files[].filename | select(test("^(core|modules)/")))'
   ```

   Saem o estado, o que entrou no `CHANGELOG.md` e os arquivos do template que mudaram (o GitHub
   lista no máximo 300 arquivos por comparação).
3. Responda em poucas linhas. Contam os arquivos de `core/` e os de `modules/<módulo>/` que estão em
   `modules`; módulo que o projeto não tem é opcional, e vai à parte:
   - `identical`, ou nenhum arquivo que conta: está em dia.
   - `ahead` com arquivos que contam: há atualização. Resuma as mudanças principais, destaque as que
     pedem ação do projeto e diga que o `/update` as traz.
   - Outro estado, ou erro (sem rede, sem acesso, commit que o GitHub não acha): diga que não deu
     para verificar e por quê. Nunca responda "em dia" sem a comparação.

## Passos

1. **Ponto de partida.** A árvore está limpa (`git status`) e o projeto tem `.boilerplate.json`; sem
   ele, o projeto nunca foi aplicado, e o caminho é o instalador, não este comando. O `/update` é
   uma demanda como as outras, no modo assistido (contrato §3.1 a §5):
   - **Issue:** a que o dev indicar ou, sem ela, uma nova (`gh issue create`) que diz que o projeto
     vai receber as mudanças do boilerplate. `<n>` é o número dela.
   - **Branch:** `chore/<n>-update-boilerplate`, a partir da `main` atualizada (contrato §5).
   - **Commits:** todos com o rodapé `Refs: #<n>` (contrato §5). Com o módulo `code-style`, o hook
     `commit-msg` recusa o commit sem ele.
   - **Artefatos:** a faixa sai do plano do passo 5 (contrato §4). Ele quase sempre toca um portão,
     e a demanda deixa de ser trivial: leva `.sdd/features/<AAAA-MM-DD>-update-boilerplate/` com o
     `PLAN.md` (passo 6) e o `RECORD.md` (passo 10), cada um em commit próprio, sem código
     (contrato §5). Se a pasta do dia já existe, é outro `/update` do mesmo dia: o sufixo diz qual
     é, `-update-boilerplate-2` no segundo, `-3` no terceiro. Mudar `.github/workflows/`, `.claude/`,
     `.githooks/` ou o contrato põe a demanda na faixa de alto risco, e a aprovação do passo 5 é a
     autorização expressa do §2. `DESIGN.md`, só se o plano casar com um gatilho do molde. Sem portão
     e sem mudança de comportamento (só texto), a demanda é trivial e dispensa a pasta.
2. **O clone.** Use o caminho que o dev passou, ou clone `https://github.com/cisant/ai-boilerplate`
   numa pasta fora do projeto (a que `mktemp -d` cria). O clone fica na `main` atualizada e sem
   mudanças (`git -C <clone> status --porcelain` vazio): só assim o `apply.mjs` grava o commit, que
   é a base da próxima atualização. Com `commit` no manifest, mostre ao dev o que mudou desde a
   aplicação: `git -C <clone> log --oneline <commit>..HEAD`. Sem ele, diga só que o plano do passo 5
   acha a base pelos hashes do manifest, e mostre o log depois dele: uma busca pela data da
   aplicação traz dezenas de commits antes de se saber qual é a base. Fora do projeto, o hook
   `guard.mjs` barra `ls` e `rg`: o que o clone tem você vê com
   `git -C <clone> ls-tree -r --name-only HEAD <pasta>` e busca com `git -C <clone> grep <padrão>`,
   e um arquivo dele você abre com a ferramenta de leitura.
3. **Os parâmetros.** Com `parameters` no manifest, os scripts os reusam e você não passa nenhum. Sem
   eles (projeto aplicado antes de o manifest gravá-los), deduza e **confirme com o dev** antes de
   seguir, porque valores errados fariam todo arquivo parecer mudado:
   - `--owner`: o dono das linhas de `.github/CODEOWNERS`;
   - `--name`: o `name` do `package.json` da raiz;
   - `--scope`: o escopo dos pacotes internos (`@<scope>/eslint-config` no `package.json`);
   - `--date`: a data no nome do ADR de adoção (`.sdd/DECISIONS/ADR-<data>-adocao-do-boilerplate.md`).

   Daqui em diante, `<parâmetros>` são esses valores, ou nada quando o manifest os tem.
4. **Os módulos que o projeto não tem.** Liste os módulos do clone (`git -C <clone> ls-tree
   --name-only HEAD modules/`) que não estão em `modules` do manifest, cada um com uma linha do
   `README.md` dele. Os que estão em `declinedModules` também: o dev os recusou num `/update`
   anterior, e a resposta pode ter mudado. Ofereça-os de novo, marcados como recusados antes. Sem
   `declinedModules` no manifest (projeto aplicado antes de o `/update` gravar essa chave),
   procure no `RECORD.md` do `/update` anterior mais recente (`.sdd/features/*-update-boilerplate*/`)
   os módulos que o dev recusou, e marque-os também como recusados antes. O `<recusas>` do passo 6
   grava a lista, e daí em diante o manifest basta. Um arquivo que o projeto já usa pode ter saído
   do core para um desses módulos (o `commit-msg` foi para o `code-style`): para ver quais, rode o
   plano sem módulos novos, numa pasta `<saída>` fora do projeto (a que `mktemp -d` cria), a mesma
   do passo 5:

   ```
   node <clone>/update.mjs plan --target . --out <saída> <parâmetros>
   ```

   Cada seção `Now only in the module <módulo>` lista os arquivos do projeto que hoje só vêm por
   esse módulo. O que mudou de caminho vem como `<caminho no projeto> → <caminho no módulo>` (o
   `selectors.mjs` do `eslint-config` foi para o `style-lint` do `code-style`). Ao oferecer o
   módulo, mostre-os ("o `code-style` traz o `commit-msg` e, em `packages/style-lint/`, o
   `selectors.mjs` que o projeto já usa"): sem ele, o projeto fica com esses arquivos como estão, e
   o boilerplate deixa de atualizá-los. Com ele, o arquivo de caminho novo chega no caminho novo, e
   o antigo passa para os que saíram do boilerplate (passo 5). Ofereça com a ferramenta interativa
   de perguntas (escolha múltipla). Nenhum entra sem o dev escolher. `<módulos>` é
   `--modules <escolhidos>`, ou nada; os que o manifest já tem entram sozinhos. `<recusas>` é
   `--declined <os oferecidos e não escolhidos>`, ou `--declined ""` quando o dev escolheu todos: o
   `apply.mjs` grava a lista em `declinedModules`, para o próximo `/update` dizer quais já foram
   recusados. Sem módulo a oferecer, `<recusas>` é nada.
5. **Planejar**, numa pasta `<saída>` fora do projeto, **antes** de aplicar (o apply grava o commit
   novo, e o plano precisa do antigo):

   ```
   node <clone>/update.mjs plan --target . --out <saída> <parâmetros> <módulos>
   node <clone>/apply.mjs --target . --update --dry-run <parâmetros> <módulos>
   ```

   `<base>` é o commit da linha `Base:` do plano. Sem `commit` no manifest, mostre agora o que mudou
   desde a aplicação, que o passo 2 deixou para cá: `git -C <clone> log --oneline <base>..HEAD` ou,
   com `Base: none`, o `CHANGELOG.md` do clone desde o `appliedAt`.

   A `<saída>` também fica fora do projeto, onde o `ls` não lê, e não precisa ser listada: o
   relatório do `plan` diz cada arquivo mesclado, e `merged/`, `base/` e `template/` repetem o
   caminho que o arquivo tem no projeto (`<saída>/template/<arquivo>`). Abra-os com a ferramenta de
   leitura, e compare com `git diff --no-index`.

   Mostre ao dev o plano numa lista: os arquivos criados, os sobrescritos (só o boilerplate mudou),
   os mesclados sem conflito e com conflito, os mesclados numa base presumida (passo 7), os sem
   base (`Base: none`, ou um arquivo que a base não tem), os que só o projeto mudou (ficam como
   estão), os que passaram para um módulo que o dev não escolheu no passo 4 e os que saíram do
   boilerplate (nesses dois, o dev decide se apaga; com `→`, o arquivo mudou de caminho, e o novo
   diz onde ele está agora). Destaque os **portões** (os caminhos de `.github/CODEOWNERS`): num
   arquivo de portão que só o projeto mudou, ou no lado do projeto de um merge, diga o que o
   projeto afrouxou em relação ao boilerplate, porque o update mantém a versão do projeto.

   Diga também o que os checks passam a recusar. O plano por arquivo não mostra isso, e o
   `pnpm verify` do passo 9 só o acharia com tudo já aplicado e mesclado:
   - **Mudanças de check desde a base:** leia `git -C <clone> diff <base> HEAD -- CHANGELOG.md`
     (com `Base: none`, o `CHANGELOG.md` desde o `appliedAt`)
     e liste as entradas que mudam o que um check recusa (lint, hook, job do CI, script `check:*`),
     cada uma com o que o projeto vai precisar fazer.
   - **Licenças:** rode o `check:licenses` do boilerplate de agora contra o projeto,
     `node <saída>/template/scripts/check-licenses.mjs .`, que confere os pacotes já instalados com a
     política do projeto (os que o update acrescentar só aparecem no passo 9). Sem `node_modules`
     (uma worktree nova não tem), rode antes `pnpm install --frozen-lockfile`: sem instalação o
     pnpm não tem as licenças, e o script recusa em vez de conferir. Mostre cada pacote
     reprovado e se a política do template (`<saída>/template/.github/license-policy.json`) tem a
     exceção dele: ela chega com o update quando o plano sobrescreve ou mescla a política. O resto é
     decisão de licença do dev (`security.md` §5), tomada nesta aprovação.

   E os **rótulos** do contrato §3.2 do clone que o repositório não tem (`gh label list`): criá-los é
   ação externa e entra nesta aprovação. Quando falta o `gate:assisted`, avise que o `/next` passa a
   pular as issues com ele e que as assistidas (contrato §3.2: design a aprovar durante a execução,
   segredo ou conta só do dev, passo em produção, conferência humana no meio) precisam recebê-lo:
   sem o rótulo, a issue assistida com `status:ready` entra na fila do `/next`. Liste as abertas que
   parecem ser o caso (`gh issue list --state open`), cada uma com o motivo, e pergunte em quais pôr.

   **Espere a aprovação:** ela é a autorização expressa do contrato §2 para os portões e as
   decisões de licença que o plano lista.
6. **Aplicar.** Fora da faixa trivial, antes de tudo o `PLAN.md`, copiado do molde
   (`.sdd/features/template/`): a issue em "Origem", o plano aprovado em "Execução" (cada arquivo e o
   que acontece com ele), os portões e as decisões de licença em "Riscos" e, nos critérios de
   aceite, cada merge aprovado pelo dev e o `pnpm verify` verde. Commite-o. Depois,
   `node <clone>/apply.mjs --target . --update <parâmetros> <módulos> <recusas>`. Ele cria os
   arquivos novos, sobrescreve os que só o boilerplate mudou e grava o manifest novo.
7. **Mesclar**, um arquivo por vez, cada um com a aprovação do dev:
   - **Sem conflito:** mostre `git diff --no-index <arquivo> <saída>/merged/<arquivo>`.
   - **Com conflito:** resolva os marcadores em `<saída>/merged/<arquivo>` (`project` é o projeto,
     `applied` o que foi aplicado, `boilerplate` o de agora), dizendo o que cada lado queria, e
     mostre o mesmo diff.
   - **Base presumida:** o manifest não tem o hash do arquivo, porque o projeto já o tinha quando o
     boilerplate foi aplicado, e o instalador não registra o que não escreveu. O `plan` mesclou com a
     versão que a base oferecia (`<saída>/base/<arquivo>`), que o projeto talvez nunca tenha tido.
     Diga isso ao dev ao mostrar o diff, e confira as linhas da base que o projeto não tem: o merge
     as trata como removidas pelo projeto, e só traz o que o boilerplate mudou depois da base. Com
     conflito, resolva como no item anterior.
   - **Sem base:** proponha a versão mesclada comparando o arquivo com
     `<saída>/template/<arquivo>`, escreva-a em `<saída>/merged/<arquivo>` e mostre o mesmo diff.
     Nunca chute: o que você não sabe de que lado veio, pergunte.

   Aprovado: `node <clone>/update.mjs accept --target . --out <saída> <arquivo>...`. Ele copia o
   merge para o projeto e o registra no manifest como em dia. Recusado: o arquivo fica como está, e
   o PR diz por quê.
8. **As linhas dos módulos** (nas tabelas do core, no lint, no `CODEOWNERS` e no CI) chegam pelos
   arquivos: o template já as tem, e o `apply.mjs --update` não lista nada para juntar à mão. Num
   merge recusado no passo 7, o PR diz quais linhas de módulo ficaram de fora. Se o `package.json`
   mudou, `pnpm install` atualiza o lockfile. Os rótulos aprovados no passo 5 se criam agora, com
   `gh label create <nome> --color <cor> --description <texto>` (o `gate:assisted`, com o comando do
   passo 6 do [`/bootstrap`](bootstrap.md)), e o `gate:assisted` vai só nas issues que o dev aprovou:
   `gh issue edit <n> --add-label gate:assisted`.
9. **Conferir:** `pnpm install` e `pnpm verify` verdes. Falhou: resolva antes do PR, sem afrouxar
   portão (contrato §2). Numa worktree falta o `.env` do projeto, e o build que lê uma variável
   dele falha por isso, não pelo update: rode com o valor fictício que o `ci.yml` declara
   (`code.md` §6).
10. **Entregar.** Commits na branch e, fora da faixa trivial, o `RECORD.md` em commit próprio,
    copiado do molde: o que mudou, a evidência de cada critério (os merges aprovados, o
    `pnpm verify` do passo 9) e, em "Decisões e desvios", cada arquivo deixado como estava e por
    quê. Sem hash de commit (contrato §4): os commits do boilerplate vão no PR. Depois, push e PR
    com `Closes #<n>`, que passa pelo CI e pelo
    `gate:human` como qualquer mudança de portão. O corpo diz o commit do boilerplate de antes e de
    agora, os módulos novos, cada arquivo mesclado ou deixado como estava e por quê, e o que saiu do
    boilerplate e o dev decidiu. A pasta `<saída>` e o clone temporário podem ser apagados depois do merge.
    Se o projeto não tem app nem ADR de stack (`.sdd/DECISIONS/ADR-*-stack.md`), diga que o próximo
    passo, depois do merge, é o [`/brainstorm`](brainstorm.md): com brief e issues prontos, ele
    decide só a stack e a issue de base.

## Nunca

- Escrever num arquivo que só o projeto mudou, nem mesclar ou sobrescrever sem a aprovação do dev.
- Instalar um módulo que o dev não escolheu.
- Rodar o `apply.mjs --update` antes do `update.mjs plan`: o manifest perderia o commit da base.
- Apagar um arquivo que saiu do boilerplate sem o dev decidir.
- Pôr `gate:assisted` numa issue que o dev não aprovou.
