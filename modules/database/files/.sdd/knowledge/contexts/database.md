# Banco de dados

Acrescenta ao núcleo o que é próprio de um banco relacional, com qualquer ORM ou ferramenta de
migração. O que vale para qualquer código continua no núcleo e não se repete aqui: expandir e
contrair e rollback em [`release.md`](release.md) §3 e §5, padrão de consulta e limites de recurso
em [`scalability.md`](scalability.md) §3 e §6, timeout e transação em
[`resilience.md`](resilience.md) §1 e §6, SQL parametrizado, autorização, segredos e LGPD em
[`security.md`](security.md) §1 a §4. O que é de um ORM fica na seção dele (§7, Prisma). O
banco local de desenvolvimento é o §8.

O passo a passo está nos playbooks [`migracao.md`](../playbooks/migracao.md) e
[`operacao-de-dados.md`](../playbooks/operacao-de-dados.md).

## §1 Migração só para frente

O núcleo dá a sequência (`release.md` §3). Aqui, o que ela vira numa migração versionada:

- **Toda mudança de esquema é uma migração versionada no repositório**, gerada pela ferramenta do
  projeto. Nunca alteração direta no banco, nunca sincronização do esquema sem migração: o que não
  está em migração não existe nos outros ambientes.
- **O SQL gerado é lido no PR, linha a linha.** A ferramenta escreve o que a diferença de esquema
  implica, não o que a demanda quer. O PR diz, para cada migração, em que passo do expandir e
  contrair ela está.
- **Uma migração, um passo.** Expandir e contrair nunca vão na mesma migração nem na mesma release.
- **Coluna nova em tabela com dado** entra anulável ou com padrão. `NOT NULL` vem depois do
  backfill, em migração própria.
- **Migração aplicada num ambiente compartilhado não se edita**: a correção é uma migração nova. A
  ferramenta guarda o que já rodou e recusa, ou pior, aceita, um arquivo mudado depois.
- **Migração que trava tabela grande** tem estratégia que não bloqueia escrita, conferida com o
  volume de produção. No PostgreSQL: índice com `CONCURRENTLY` (fora de transação) e `lock_timeout`
  curto na sessão da migração, para ela falhar em vez de enfileirar todo o tráfego atrás de si.
- **Quem aplica.** O agente gera a migração e aplica só no banco local de desenvolvimento. Em
  ambiente compartilhado, quem aplica é o pipeline de deploy ou uma pessoa, nunca o agente, nem com
  a autorização do contrato §2: o hook `guard.mjs` barra `migrate deploy` por qualquer caminho,
  porque ele aplica onde a URL apontar.

## §2 O que é destrutivo e o que exige

**Destrutivo** é o que apaga dado ou quebra a versão do código que ainda está no ar:

- `DROP TABLE`, `DROP COLUMN`, `TRUNCATE`, `DROP` de schema;
- `DELETE` ou `UPDATE` sem `WHERE` restrito, dentro de migração;
- `ALTER COLUMN ... TYPE` que estreita ou converte (perde precisão, corta texto, muda o sentido);
- remover valor de enum, ou trocar uma chave estrangeira para `ON DELETE CASCADE` em tabela com
  dado;
- **rename** de tabela ou coluna: a versão antiga do código, ainda no ar durante o deploy, para de
  achar o nome. E muita ferramenta gera o rename como `DROP` mais `ADD`, que apaga a coluna com o
  dado.

**O caminho de um rename** é um destes, nesta ordem de preferência:

1. Renomear só no código, mantendo o nome no banco pelo mapeamento do ORM: sem migração.
2. Expandir e contrair: coluna nova, código escrevendo nas duas, backfill, leitura na nova, e a
   antiga removida numa release posterior (`release.md` §3).
3. `RENAME` escrito à mão no SQL da migração, com ADR que diz por que a janela de quebra é
   aceitável.

**O que uma migração destrutiva exige**, tudo antes de rodar:

| Exigência | Onde está a regra |
|---|---|
| Release própria, depois da que parou de usar o que ela apaga | `release.md` §3 |
| ADR com o que se perde e por que não há caminho que preserve | contrato §4 |
| Backup com restauração já testada | [`teste-de-restauracao.md`](../playbooks/teste-de-restauracao.md) |
| `gate:human` na issue | contrato §3.2 |
| O pipeline de deploy ou uma pessoa aplicando em ambiente compartilhado, nunca o agente | §1 |

**O teste que confere.** `scripts/destructive-migrations.test.mjs`, rodado pelo `pnpm test:tooling`
(logo pelo `pnpm verify` e pelo CI), lê o SQL de toda migração em `prisma/migrations/*/migration.sql`,
commitada ou nova, e falha com o arquivo e a linha em: `DROP` de tabela, coluna, schema, tipo, view ou
constraint; `TRUNCATE`; `DELETE` ou `UPDATE` sem `WHERE`; `RENAME` de tabela ou coluna; troca de tipo
de coluna; `SET NOT NULL`; e `ADD COLUMN ... NOT NULL` sem `DEFAULT`. Comentário não conta. A lista
vai além da de cima de propósito: `SET NOT NULL` e coluna `NOT NULL` sem padrão quebram numa tabela
com dado (§1), e trocar uma chave estrangeira passa por `DROP CONSTRAINT`.

- **Quando o passo destrutivo é a decisão**, com tudo da tabela acima, a migração leva a linha
  `-- destrutiva: <caminho do ADR>`, com o caminho, a partir da raiz, de um ADR que existe em
  `.sdd/DECISIONS/` ou no `DECISIONS/` da demanda. Marcação sem ADR existente falha.
- **Ponha a marcação ao escrever a migração**, antes de aplicá-la em qualquer banco: a ferramenta
  guarda o conteúdo do que já rodou, e mudar o arquivo depois é editar migração aplicada (§1).
- **Outra ferramenta de migração:** a pasta dela entra em `MIGRATION_FILES`, no
  `destructive-migrations.constants.mjs`. O teste lê SQL do PostgreSQL.
- Os três arquivos `scripts/destructive-migrations.*` são portões (`gate:human`, contrato §3.2): a
  checagem não se afrouxa sem o dono ver.

## §3 Papéis do banco

- **O app conecta com um papel só de DML**: `SELECT`, `INSERT`, `UPDATE` e `DELETE` nas tabelas
  dele. Sem DDL, sem ser dono das tabelas, sem superusuário. Assim um bug ou uma injeção não apaga
  tabela nem muda esquema.
- **A migração roda com outro papel**, dono do esquema, numa credencial que só o pipeline de
  migração e quem aplica leem. O processo do app em execução nunca recebe essa credencial.
- Leitura humana para suporte ou análise usa um papel só de leitura, sem as colunas sensíveis
  quando der.
- Credencial diferente por ambiente e por papel (`security.md` §3). Confira os privilégios de cada
  papel ao criar o banco e quando eles mudarem.

## §4 Acesso

- **Um client, com seu pool, por processo**, criado uma vez e reutilizado. Nunca um client por
  requisição: esgota as conexões do banco.
- **Pool limitado e timeouts explícitos**: tamanho máximo, tempo de espera por conexão e tempo
  máximo de consulta (`resilience.md` §1, `scalability.md` §6). Em serverless, pool pequeno por
  instância ou um pooler na frente do banco.
- **Transação curta**, sem chamada externa dentro (`scalability.md` §3), e com timeout próprio.
  Escritas que precisam acontecer juntas vão nela (`resilience.md` §6).
- **Toda lista tem limite** na consulta, e conjunto grande ou profundo pagina por cursor
  (`scalability.md` §3).
- **Colunas mínimas**: projeção explícita, nunca o registro inteiro por padrão (`security.md` §4,
  "Coleta mínima").
- **Consulta nova num caminho quente** tem o plano de execução conferido com volume realista, e o
  índice que ela precisa entra na mesma demanda (`scalability.md` §3). No PostgreSQL,
  `EXPLAIN (ANALYZE, BUFFERS)` num banco com volume parecido com o de produção, nunca com o dado de
  produção fora dela.
- SQL cru só parametrizado (`security.md` §1), e todo dado de um dono filtrado pelo dono da sessão
  (`security.md` §2).

## §5 Operação de dados

Seed, backfill, carga e correção de dado são código: revisados no PR, com o playbook
[`operacao-de-dados.md`](../playbooks/operacao-de-dados.md). Nada de SQL colado num console.

- **Dry-run primeiro**, com a contagem do que seria tocado.
- **Contagem antes e depois**, registrada no `RECORD.md` da demanda.
- **Em lotes, idempotente e que recomeça** de onde parou, fora do caminho da requisição
  (`release.md` §3, `scalability.md` §3).
- Em ambiente compartilhado, quem roda é uma pessoa, nunca o agente, nem com a autorização do
  contrato §2.

## §6 Dado pessoal guardado

O `security.md` §4 diz que dado pode existir e por quanto tempo. No banco, isso vira:

- **Coluna pessoal nova** entra no inventário do `MAP.md` → "Dados pessoais", com a classe, no
  mesmo PR da migração.
- Coluna sensível é criptografada em repouso, com a chave fora da aplicação e fora do banco.
- **A exclusão alcança as tabelas filhas.** Cada chave estrangeira para um titular tem o
  `ON DELETE` escolhido de propósito (apagar em cascata ou anonimizar), e um teste apaga o titular
  e confere que nada dele ficou.
- Soft delete é da interface; o caminho de exclusão definitiva existe, e o job de retenção o usa.
- **Seed e fixture só com dado obviamente falso.** Dump de produção nunca sai de produção.

## §7 Prisma

Só o que é do Prisma. O resto deste arquivo vale igual.

- **Versão exata e a última estável.** A dist-tag `latest` do npm pode apontar para um release
  candidate, e um `pnpm add prisma` sem versão instala o RC. Confira com `npm view prisma dist-tags`
  e `npm view prisma time`, e use a mesma versão em `prisma` e `@prisma/client`.
- **Antes de adotar ou subir de versão**, rode `pnpm audit --audit-level high` e
  `pnpm check:licenses`: o CLI traz dependências transitivas, e uma delas pode ter advisory ou
  licença fora da política. A correção é a dependência numa versão corrigida (com o motivo ao lado)
  ou uma exceção nomeada com o motivo (`security.md` §5), nunca o check desligado.
- **Prisma 7:**
  - o `prisma.config.ts` tem `datasource.url` obrigatório e **não carrega o `.env` sozinho**: a
    variável chega pelo ambiente de quem roda o comando;
  - o driver adapter é obrigatório (no PostgreSQL, `@prisma/adapter-pg`), passado ao
    `PrismaClient`, e é nele que vão os limites do pool e os timeouts (§4);
  - o generator `prisma-client` exige `output`;
  - o `migrate dev` não roda mais seed nem `generate`: rode os dois quando precisar.
- **Fluxo de migração.** `prisma migrate dev --create-only --name <slug>` gera
  `prisma/migrations/<data>_<slug>/migration.sql` sem aplicar. Leia e, se preciso, edite o SQL
  (§1, §2); depois `prisma migrate dev` aplica no banco local. Sem `db push`: ele sincroniza o
  esquema sem migração. Se o `migrate dev` disser que precisa resetar o banco (drift), pare e
  pergunte ao dev: o reset apaga tudo.
- **Rename vira `DROP` mais `ADD`.** Ao renomear um campo no `schema.prisma`, o `migrate dev` gera,
  por padrão, uma migração que cria a coluna nova e apaga a antiga com o dado. Para renomear só no
  código, `@map` (campo) e `@@map` (modelo) mantêm o nome no banco, sem migração; os outros
  caminhos estão no §2.
- **O que o CLI recusa do agente.** O hook `guard.mjs` do núcleo barra `migrate reset`,
  `migrate deploy`, `migrate resolve`, `db push`, `db execute`, `--accept-data-loss`,
  `--force-reset` e a atribuição de `PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION`, por qualquer
  caminho (`security.md` §7). O próprio CLI também recusa ação destrutiva quando detecta um agente,
  mas a lista dele não é documentada: não conte só com ela.
- **Papéis (§3).** O app lê `DATABASE_URL`, com o papel só de DML. A URL do papel de migração vem de
  outra variável, lida só pelo `prisma.config.ts`, que o processo do app não recebe.
- **Acesso (§4).** Uma instância de `PrismaClient` por processo; com hot reload em
  desenvolvimento, guardada em `globalThis` para não abrir um pool a cada recarga. `take` em todo
  `findMany`, `select` com as colunas que a camada seguinte usa, e `$transaction` interativa com
  `timeout` curto. SQL cru só com `$queryRaw` como template literal; o Semgrep do núcleo barra as
  formas `Unsafe` e a string montada (`security.md` §1).
- **Comandos dos playbooks:**

  | Passo | Comando |
  |---|---|
  | Gerar a migração sem aplicar | `prisma migrate dev --create-only --name <slug>` |
  | Aplicar no banco local | `prisma migrate dev` |
  | Ver o que falta aplicar | `prisma migrate status` |
  | Regenerar o client | `prisma generate` |
  | Seed | `prisma db seed` |
  | Aplicar em ambiente compartilhado (pipeline ou dev, nunca o agente) | `prisma migrate deploy` |
  | Marcar uma migração falhada depois de corrigir à mão (só o dev) | `prisma migrate resolve` |

## §8 Banco local de desenvolvimento

O dev trabalha em vários projetos ao mesmo tempo, cada um com o seu banco no ar. **Porta ocupada não é
motivo para parar:** use outra. Nunca peça ao dev para liberar a porta, e nunca pare nem remova um
container ou processo que não é deste projeto.

- **A porta vem de uma variável.** No `compose.yaml`, só em `127.0.0.1`:
  `"127.0.0.1:${DB_PORT:-5432}:5432"`. A porta de dentro do container não muda.
- **Ache uma livre antes de subir.** `docker ps --format "{{.Names}} {{.Ports}}"` mostra as dos outros
  projetos: comece por uma fora da lista. Se o `up` ainda falhar com `port is already allocated` ou
  `address already in use` (um banco instalado fora do Docker), tente a seguinte, até subir:
  `DB_PORT=5433 docker compose up -d --wait`.
- **Ao criar o banco do projeto**, a porta livre que você achou vira o padrão do `compose.yaml` e vai,
  igual, em `DB_PORT` e na `DATABASE_URL` do `.env.example`.
- **Se o projeto já tem uma porta e ela está ocupada nesta máquina**, não mude o padrão commitado:
  passe `DB_PORT` no comando, e a `DATABASE_URL` com a mesma porta nos comandos que leem o banco. Diga
  ao dev, no fim, as duas linhas para o `.env` dele, que você não abre (contrato §2).
- **Nada com nome fixo que outro projeto possa ter:** `name:` do `compose.yaml` com o nome deste
  projeto, sem `container_name`. Containers e volumes levam esse nome, e dois projetos numa pasta de
  mesmo nome não dividem o banco. Uma segunda cópia deste projeto no ar (worktree) usa outro
  `COMPOSE_PROJECT_NAME`, além de outra porta.
- **Antes da primeira migração**, confira que a porta da `DATABASE_URL` é a que
  `docker compose port <serviço> 5432` mostra. A porta errada pode ser o banco de outro projeto, e a
  migração rodaria nele.

## Checklist

- [ ] Mudança de esquema numa migração versionada, com o SQL lido no PR e o passo do expandir e contrair dito (§1).
- [ ] Coluna nova anulável ou com padrão; `NOT NULL` só depois do backfill, em migração própria (§1).
- [ ] Nenhum passo destrutivo nesta release, ou ADR, backup com restauração testada, `gate:human` e o pipeline ou uma pessoa aplicando, nunca o agente, com a migração marcada `-- destrutiva: <caminho do ADR>` (§2).
- [ ] Rename pelo mapeamento do ORM ou por expandir e contrair, nunca `DROP` mais `ADD` (§2).
- [ ] App com papel só de DML; credencial de migração fora do processo do app (§3).
- [ ] Um client por processo, pool e timeouts limitados, transação curta (§4).
- [ ] Toda lista nova com limite; projeção mínima; plano de execução conferido em caminho quente (§4).
- [ ] Operação de dados pelo playbook, com dry-run e contagem antes e depois (§5).
- [ ] Coluna pessoal nova no inventário do `MAP.md`; exclusão alcança as tabelas filhas; seed sem dado real (§6).
- [ ] Banco local em porta livre, vinda de variável, e o `name:` do compose próprio do projeto; nada de outro projeto parado (§8).
- [ ] Com Prisma: versão estável exata, audit e licenças conferidos, rename sem `DROP` (§7).
