---
description: Leva a este projeto as mudanças do boilerplate desde que ele foi aplicado. Cria os arquivos novos e atualiza os que só o boilerplate mudou; mescla com aprovação do dev os que os dois mudaram; oferece os módulos novos e abre um PR
argument-hint: "[caminho de um clone do boilerplate, opcional]"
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

## Passos

1. **Ponto de partida.** A árvore está limpa (`git status`) e você está numa branch nova a partir da
   `main` atualizada (contrato §5, tipo `chore/`). O projeto tem `.boilerplate.json`; sem ele, o
   projeto nunca foi aplicado, e o caminho é o instalador, não este comando.
2. **O clone.** Use o caminho que o dev passou, ou clone `https://github.com/cisant/ai-boilerplate`
   numa pasta fora do projeto (a que `mktemp -d` cria). O clone fica na `main` atualizada e sem
   mudanças (`git -C <clone> status --porcelain` vazio): só assim o `apply.mjs` grava o commit, que
   é a base da próxima atualização. Mostre ao dev o que mudou desde a aplicação: com `commit` no
   manifest, `git -C <clone> log --oneline <commit>..HEAD`; sem ele, o `CHANGELOG.md` do clone desde
   o `appliedAt`.
3. **Os parâmetros.** Com `parameters` no manifest, os scripts os reusam e você não passa nenhum. Sem
   eles (projeto aplicado antes de o manifest gravá-los), deduza e **confirme com o dev** antes de
   seguir, porque valores errados fariam todo arquivo parecer mudado:
   - `--owner`: o dono das linhas de `.github/CODEOWNERS`;
   - `--name`: o `name` do `package.json` da raiz;
   - `--scope`: o escopo dos pacotes internos (`@<scope>/eslint-config` no `package.json`);
   - `--date`: a data no nome do ADR de adoção (`.sdd/DECISIONS/ADR-<data>-adocao-do-boilerplate.md`).

   Daqui em diante, `<parâmetros>` são esses valores, ou nada quando o manifest os tem.
4. **Os módulos novos.** Liste os módulos do clone (`git -C <clone> ls-tree --name-only HEAD
   modules/`, já que o `ls` só lê dentro do projeto) que não estão em `modules` do manifest, cada um
   com uma linha do `README.md` dele, e ofereça com a ferramenta interativa de
   perguntas (escolha múltipla). Nenhum entra sem o dev escolher. `<módulos>` é
   `--modules <escolhidos>`, ou nada; os que o manifest já tem entram sozinhos.
5. **Planejar**, numa pasta `<saída>` fora do projeto, **antes** de aplicar (o apply grava o commit
   novo, e o plano precisa do antigo):

   ```
   node <clone>/update.mjs plan --target . --out <saída> <parâmetros> <módulos>
   node <clone>/apply.mjs --target . --update --dry-run <parâmetros> <módulos>
   ```

   Mostre ao dev o plano numa lista: os arquivos criados, os sobrescritos (só o boilerplate mudou),
   os mesclados sem conflito e com conflito, os mesclados numa base presumida (passo 7), os sem
   base (`Base: none`, ou um arquivo que a base não tem), os que só o projeto mudou (ficam como estão) e os que saíram do boilerplate (o dev decide se
   apaga). Destaque os **portões** (os caminhos de `.github/CODEOWNERS`): num arquivo de portão que
   só o projeto mudou, ou no lado do projeto de um merge, diga o que o projeto afrouxou em relação ao
   boilerplate, porque o update mantém a versão do projeto. **Espere a aprovação:** ela é a
   autorização expressa do contrato §2 para os portões que o plano lista.
6. **Aplicar:** `node <clone>/apply.mjs --target . --update <parâmetros> <módulos>`. Ele cria os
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
   mudou, `pnpm install` atualiza o lockfile.
9. **Conferir:** `pnpm install` e `pnpm verify` verdes. Falhou: resolva antes do PR, sem afrouxar
   portão (contrato §2).
10. **Entregar.** Commits na branch, push e PR, que passa pelo CI e pelo `gate:human` como qualquer
    mudança de portão. O corpo diz o commit do boilerplate de antes e de agora, os módulos
    novos, cada arquivo mesclado ou deixado como estava e por quê, e o que saiu do boilerplate e o
    dev decidiu. A pasta `<saída>` e o clone temporário podem ser apagados depois do merge.

## Nunca

- Escrever num arquivo que só o projeto mudou, nem mesclar ou sobrescrever sem a aprovação do dev.
- Instalar um módulo que o dev não escolheu.
- Rodar o `apply.mjs --update` antes do `update.mjs plan`: o manifest perderia o commit da base.
- Apagar um arquivo que saiu do boilerplate sem o dev decidir.
