# Playbook: migração de esquema

**Gatilho.** Vai criar, revisar ou aplicar uma migração de esquema, ou uma migração falhou num
ambiente.

As regras estão em [`database.md`](../contexts/database.md) §1 e §2 e em
[`release.md`](../contexts/release.md) §3. Aqui fica a ordem.

## Quem roda

O agente muda o esquema, gera a migração e a aplica **só no banco local** de desenvolvimento. Em
ambiente compartilhado (staging, produção), quem aplica é o pipeline de deploy ou uma pessoa
(`database.md` §1): o agente diz o comando e espera.

## Comandos deste projeto

Preencha na primeira execução e mantenha atualizado; sem isto, cada migração é improviso. Com
Prisma, os comandos estão em [`database.md`](../contexts/database.md) §7.

| Passo | Comando ou caminho |
|---|---|
| Pasta das migrações |  |
| Gerar a migração sem aplicar |  |
| Aplicar no banco local |  |
| Recriar o banco local do zero, aplicando todas as migrações |  |
| Ver o que falta aplicar num ambiente |  |
| Aplicar em ambiente compartilhado (quem: pipeline ou pessoa) |  |

## Passos

1. **Classifique a mudança** no expandir e contrair (`release.md` §3): expandir, backfill, troca de
   leitura e escrita, ou contrair. Uma migração é um passo só.
2. **É destrutiva?** Confira a lista do `database.md` §2. Se sim, antes de escrever qualquer coisa:
   ADR, `gate:human` na issue, release própria e backup com restauração testada
   ([`teste-de-restauracao.md`](teste-de-restauracao.md)). Faltou um: pare e pergunte ao dev. Com
   tudo pronto, a migração leva a linha `-- destrutiva: <caminho do ADR>` desde que é escrita: sem
   ela, o `scripts/destructive-migrations.test.mjs` falha o `pnpm verify` (`database.md` §2).
3. **Mude o esquema e gere a migração sem aplicar.**
4. **Leia o SQL gerado** contra esta lista, e edite o que não bate com a demanda:
   - nenhum `DROP`, `TRUNCATE`, `ALTER ... TYPE` ou rename que a demanda não pediu (um rename vira
     `DROP` mais `ADD`: `database.md` §2);
   - coluna nova anulável ou com padrão;
   - índice ou alteração em tabela grande sem bloquear escrita (`database.md` §1);
   - nada de dado de produção, nem dado pessoal real, no SQL.
5. **Aplique no banco local** e rode os testes. Depois recrie o banco local do zero e aplique todas
   as migrações: a sequência inteira tem que aplicar num banco vazio.
6. **Abra o PR** com o SQL no diff e, na descrição: o passo do expandir e contrair, a ordem em
   relação ao deploy do código e o caminho para frente se algo der errado. Destrutiva: o ADR e a
   data da última restauração testada.
7. **Aplique em ambiente compartilhado** depois do merge, pelo pipeline ou por uma pessoa, na ordem
   do expandir e contrair: a migração que expande vai **antes** do código que usa o campo novo; a
   que contrai vai **depois** que nenhuma versão no ar lê o campo antigo.
8. **Confira depois:** nenhuma migração pendente no ambiente, a estrutura esperada nas tabelas
   tocadas, a aplicação saudável e as métricas de erro estáveis
   ([`observability.md`](../contexts/observability.md) §4).

## Quando a migração falha

- **Migração aplicada não se desfaz com revert de código** (`release.md` §5). Reverter o PR tira o
  arquivo do repositório, não a mudança do banco.
- **Não rode de novo às cegas.** Leia o erro e descubra o que ficou aplicado: um banco com DDL
  transacional (o PostgreSQL, por exemplo) desfaz a migração inteira quando ela roda numa
  transação; outros deixam a metade.
- **O caminho é para frente.** Se a migração falhou sem aplicar nada, corrija o arquivo antes que
  algum ambiente a tenha aplicado com sucesso, e uma pessoa marca a falhada como revertida na
  ferramenta. Se ela já está aplicada em algum ambiente, a correção é uma migração nova.
- **Código novo no ar esperando um esquema que não chegou:** desligue a flag ou reverta o código
  (`release.md` §5). Por isso o expandir vem antes: o esquema expandido funciona com o código
  antigo.
- **Dado perdido ou corrompido** é incidente ([`incidente.md`](incidente.md)), com a restauração
  pelo [`teste-de-restauracao.md`](teste-de-restauracao.md).

## Registro

- O `RECORD.md` da demanda diz em que passo do expandir e contrair a migração está, onde foi
  aplicada e por quem, e o que foi conferido depois.
- O próximo passo do expandir e contrair (o backfill, a contração) vira issue com a condição para
  começar, para não depender de memória.
- Um passo que estava errado aqui é corrigido neste playbook no mesmo PR.
