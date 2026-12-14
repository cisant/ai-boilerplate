# Padrões de código

Valem para todo app e pacote. Os módulos aplicados (web, api, banco) acrescentam um contexto próprio
em `knowledge/contexts/` com as regras da stack deles.

Cada seção diz **o que o lint garante** (rodando `pnpm lint`; as regras próprias, os seletores e o
`noInlineConfig`, com a prova em
[`packages/eslint-config/lint-fixtures/`](../../../packages/eslint-config/eslint-config.test.ts); a
regra do ESLint ou de um plugin é testada pelo próprio plugin) e
**o que é julgamento** (conferido pela revisão, o `/review`). As mensagens de erro do lint citam
a seção daqui.

**O que vale sempre e o que vale com o módulo.** O **Lint** de cada seção é o do núcleo: correção e
segurança, em todo projeto. O **Lint do módulo `code-style`** é o padrão de estilo do kit, que quem
adota escolhe: com o módulo aplicado (`packages/style-lint` no `MAP.md`), é lint como o resto; sem
ele, o projeto segue o próprio padrão, registrado num ADR em `DECISIONS/`, e onde não houver um, o
do kit vale como julgamento. O mesmo vale para o hook de commit do contrato §5 e para o piso de
cobertura do §9.

Regra que atrapalha um caso legítimo muda **aqui e no lint, no mesmo PR**. `eslint-disable` não
funciona (`noInlineConfig`).

Preferências fortes, não dogmas: quando seguir uma regra de julgamento deixar o código pior, desvie
e explique o porquê em um comentário de uma linha. Regra que o lint garante não tem desvio.

## §1 Organização

- **Uma responsabilidade por arquivo.** Tipos, constantes, textos, regras puras, orquestração e
  apresentação ficam em arquivos separados, com sufixo de camada:

  | Sufixo | Conteúdo |
  |---|---|
  | `*.types.ts` | Tipos do módulo |
  | `*.constants.ts` | Constantes e schemas Zod |
  | `*.content.ts` | Textos que o usuário lê |
  | `*.rules.ts` | Regra pura, sem I/O |
  | `*.test.ts` | Teste, ao lado do arquivo testado |
  | `*.http.ts` | O módulo de busca segura, único que faz chamada HTTP de saída (§7) |
  | `env.ts`, `*.env.ts` | O módulo de env, único que lê `process.env` (§6) |

  Os módulos acrescentam sufixos da camada deles (`.queries.ts`, `.actions.ts`, `.controller.ts`).
- **Helper é função burra:** recebe o dado pronto por parâmetro e faz uma tarefa. Quem chama busca,
  decide e valida o contexto.
- **Responsabilidade única.** Se o nome da função precisa de "e", são duas.
- **Parâmetros por objeto** a partir de três, ou quando dois do mesmo tipo podem trocar de ordem.
- **Sem flag booleana de comportamento** que dá dois modos a uma função: duas funções.
- **Não duplicar:** tipo, busca ou efeito que já existe é importado e reusado. Extrair o que repete
  de fato; não criar abstração para um uso só.
- **Sem barrel** (`index.ts` que só reexporta), exceto a API pública declarada de um pacote.

## §2 Fluxo de controle

**Lint:** `eqeqeq`, `@typescript-eslint/no-floating-promises`, `@typescript-eslint/no-misused-promises`,
`@typescript-eslint/switch-exhaustiveness-check`.

**Lint do módulo `code-style`:** `no-else-return` (inclusive `else if`), `no-nested-ternary`,
`no-param-reassign`, `prefer-const` (`let` só quando o valor muda).

**Julgamento:**

- **Early return:** trate a saída primeiro e deixe o caminho principal sem indentação.
- Mais de dois ou três níveis de indentação: inverta a condição, retorne cedo ou extraia função.
- Nada de condicional redundante (`x ? true : false` é `x`).
- Ternário aninhado no markup vira variável, guarda ou lookup antes do `return`.

## §3 Tipos

**Lint:** `@typescript-eslint/no-explicit-any`. TypeScript estrito em
[`packages/tsconfig/base.json`](../../../packages/tsconfig/base.json), inclusive
`noUncheckedIndexedAccess` e `exactOptionalPropertyTypes`.

**Lint do módulo `code-style`:** tipo, interface e enum só em `*.types.ts` (exceto o `*Props` de um
componente, que fica nele); arquivo de tipos não declara função nem constante; `import type` para
tipos (`consistent-type-imports`).

**Julgamento:**

- **Derive da fonte** (`typeof`, `keyof`, `Pick`, `Omit`, tipo gerado) em vez de redigitar.
- `unknown` com narrowing, ou genérico, no lugar de `any`.
- Shape repetido em mais de um lugar vira tipo nomeado e exportado.

## §4 Constantes e textos

**Lint do módulo `code-style`:** constante de módulo (valor literal no topo do arquivo) só em
`*.constants.ts` ou `*.content.ts`, em `UPPER_CASE`; arquivo de constantes não declara tipo nem
função.

**Julgamento:**

- Número ou texto mágico no meio da lógica vira constante nomeada.
- Texto que o usuário lê fica em `*.content.ts`, em pt-BR, sem travessão.

## §5 Erros

**Lint do módulo `code-style`:** a mensagem de `new XError(...)` é constante de `*.constants.ts`,
nunca frase literal.

**Julgamento:**

- **Erro esperado de negócio é valor**, não exceção: retorne `Failure<Reason>` (`{ reason:
  'not-found' }`) e mapeie `reason` para status ou texto numa tabela (`Record<Reason, ...>`).
  Exceção é para bug e para falha de infraestrutura.
- O usuário só vê texto de `*.content.ts`, nunca mensagem interna nem stack.
- Não engula erro: `catch` vazio ou que só loga e segue precisa do porquê.

## §6 Validação

**Lint:** `process.env` (também `const { env } = process` e `import { env } from 'node:process'`) só
no módulo de env, `env.ts` ou `*.env.ts`; o resto do código importa dele. O teste do módulo de env
passa o objeto de env por parâmetro (§9, "Isolamento"), sem ler `process.env`.

**Lint do módulo `code-style`:** schema Zod de objeto declara o tipo que valida:
`z.object({...}) satisfies z.ZodType<Tipo>`.

**Julgamento:**

- **Zod em toda fronteira** (rota, ação, webhook, job, tool de agente, leitura de arquivo ou env),
  com `safeParse` na entrada. Sem type guard escrito à mão.
- **Env validado no boot**, num único módulo (o que o lint libera): string vazia conta como
  ausente, segredo com tamanho mínimo, provedor fake recusado em produção.
- **Variável que o build ou um teste lê** (o `DATABASE_URL` do Prisma no build do Next, por
  exemplo) vai no `env` da tarefa em `turbo.json`: o turbo só repassa às tarefas o que está
  declarado, e o que passa local por causa de um `.env` quebra no CI. No `ci.yml`, o job declara um
  valor fictício que o schema aceita, nunca um real.
- O mesmo schema serve cliente e servidor quando os dois validam a mesma coisa.

## §7 Segurança no código

**Lint:** `no-eval`, `no-new-func`; chamada HTTP de saída (`fetch`, `globalThis.fetch`, import de
`http`, `https`, `http2`, `undici`, `axios`, `got`, `ky`, `node-fetch`) só no módulo de busca segura
`*.http.ts` e no teste dele. **Semgrep** ([`.semgrep/`](../../../.semgrep/code.yml)): execução de
comando com interpolação, SQL cru do Prisma (`$queryRawUnsafe`, `$executeRawUnsafe`, e
`$queryRaw`, `$executeRaw` ou `Prisma.raw` chamados como função com string montada) e outros
padrões perigosos.

**O módulo `*.http.ts`** é um só no projeto (ou um por app) e cumpre o contrato mínimo do
[`security.md`](security.md) §9: lista de hosts e esquemas permitidos, faixas privadas e link-local
bloqueadas depois de resolver o DNS, sem redirect automático (ou cada salto conferido de novo),
timeout e limite de tamanho da resposta. O resto do código chama esse módulo; SDK de provedor com
host fixo continua permitido.

O resto (segredos, dados pessoais, autorização, dependências) está em
[`security.md`](security.md).

## §8 Logs

**Lint:** `no-console`. Log passa pelo logger do projeto; ferramenta de linha de comando escreve em
`process.stdout` e `process.stderr`.

**Julgamento:** um logger por app, JSON por linha, com redação por chave (`password`, `token`,
`secret`, `apiKey`, `authorization`, `cookie`, `email`, `phone`, `document`, `cpf` e as chaves de
domínio). Só
`error.message` e contexto, nunca o objeto inteiro de requisição. Níveis, correlação, métricas e
alertas estão em [`observability.md`](observability.md).

## §9 Testes

- Unitário com Vitest, `*.test.ts` ao lado do código. Integração contra a dependência real (banco
  em container), nunca mock do ORM.
- **Os `thresholds` de cobertura** de um pacote ficam no `vitest.config.mts` dele, e o
  `pnpm test:coverage` (no `pnpm verify` e no CI) falha abaixo deles. Sobem, nunca descem. Cobertura
  é piso, não meta: branch importa mais que linha.
- **Piso de 80% em todo pacote (módulo `code-style`):** em linhas, funções, branches e statements,
  no `vitest.config.mts` de cada pacote e app. **Check:** `scripts/check-coverage.mjs`, que o
  `pnpm test:tooling` roda sobre o projeto (no `pnpm verify` e no CI), falha se um `apps/*` ou
  `packages/*` com TypeScript não tem o script `test:coverage` (Vitest com `--coverage`) e os
  quatro `thresholds` em 80 ou mais escritos no próprio `vitest.config`. Sem isso, o
  `pnpm test:coverage` pularia o pacote em silêncio.
- Critério de aceite tem teste que o exercita. Teste escrito antes do código no modo autônomo.
- Proibido: `.skip`, `.only`, teste que passa sem afirmar nada.

**A pirâmide.**

| Nível | Escopo | Quantidade |
|---|---|---|
| Unitário | Regra pura (`*.rules.ts`), helper, guarda | Muitos |
| Integração | Módulo com a dependência real que ele possui (banco em container) e as externas no ponto de integração | Médio |
| Contrato | O acordo entre provedor e consumidor | Um por contrato |
| E2E | Jornada completa | Poucos, só os críticos |

**O que vale um teste.** Ele falharia se o comportamento quebrasse. Se nenhuma mudança no código de
produção o derrubaria, apague-o.

- Teste o comportamento pela superfície pública, não o detalhe de implementação.
- **Afirme o resultado, não a chamada.** "O registro foi gravado com estes valores" vale mais que
  "o método save foi chamado".
- Um conceito por teste; nome que descreve o comportamento (`rejects an expired token`).
- Sem `if` nem laço no corpo do teste: são dois testes. Nunca afirme um valor calculado com a
  própria lógica de produção.

**O que testar sempre.** A regra de negócio e seus casos de borda (nulo, vazio, limite); o
**caminho negado** de toda regra de autorização (`security.md` §2); o **caminho de falha** de cada
dependência: timeout, retry, fallback ([`resilience.md`](resilience.md)); os dois ramos de uma flag
([`release.md`](release.md) §1); a idempotência (rodar duas vezes produz um efeito).

**Dados de teste.** Factory que devolve um objeto válido, e o teste sobrescreve só o campo em
questão. Cada teste cria o que precisa e não depende de ordem. Só dado falso (`security.md` §4).

**Isolamento.** Sem rede real; relógio e aleatoriedade injetados; configuração injetada, nunca lida
da máquina do dev. Os testes passam em qualquer ordem e em paralelo.

**Mock é dívida rastreada.** Só no ponto de integração com o sistema externo (o client ou adapter),
nunca no meio da lógica: trocar o mock pela chamada real é a mudança de um arquivo. Todo mock de
dependência ainda não pronta tem, no local, `// MOCK: <sistema>, trocar quando <issue ou condição>`
e uma linha no `PLAN.md` da demanda (contrato §2, dependência externa ausente). A fixture devolve o
formato atual do contrato, com os casos de borda.

**Contrato.** O tipo do consumidor espelha o contrato do provedor: gerado do schema quando houver
pipeline, ou espelhado à mão com a fonte citada num comentário no ponto de integração. O contrato é
publicado antes de o consumidor chamá-lo.

**Teste instável é bug**, não ruído: ache a causa (estado compartilhado, relógio real, ordem, rede,
promessa sem `await`). Nunca rode de novo até passar e siga.

## §10 Comentários

Vale para todo arquivo que aceita comentário: código, teste, workflow de CI, Dockerfile, shell,
config.

Comentário explica **o porquê** que o código não consegue dizer, para quem abre o arquivo sem o
diff. **Nunca narra a mudança.** Código autoexplicativo dispensa comentário.

**Comente quando houver:**

- **Regra de negócio não óbvia:** a regra em si, não a issue que a pediu.
- **Decisão e motivo:** por que assim e não do jeito que pareceria natural; o trade-off aceito.
- **Contorno de limitação externa** (biblioteca, API, ferramenta, plataforma), com a condição para
  removê-lo.
- **Restrição invisível:** unidade, ordem obrigatória, timing, o que `null` ou `undefined` significa.
- **Armadilha:** o trecho que parece errado e que alguém "corrigiria", quebrando o comportamento.

**Não comente:**

- O que o código faz ou o que o nome já diz. Se o nome não diz, renomeie.
- **O histórico da mudança:** "antes era", "agora", "trocado de A para B", "este ajuste corrige", a
  versão anterior de uma dependência. Histórico vai no commit e no `RECORD.md`. Se a escolha nova
  tem motivo, escreva a restrição no presente:
  `# v1.10+: older releases panic on the Go 1.27 stdlib`, não
  `# v1.1.4 panics on the Go 1.27 stdlib`.
- Número de issue ou PR, fase, data ou autor. Exceção: o marcador `MOCK:` do §9, onde a issue é a
  condição de remoção. Decisão que vive num ADR é citada pelo nome do ADR.
- `TODO` ou `FIXME`: pendência vira issue ou entra no `MAP.md` → "Dívidas conhecidas".
- Código morto: bloco comentado "para depois", import sem uso, log de depuração.

**Forma.** No idioma do contrato ("Idioma"), no presente, uma ou duas linhas acima do que explica.
Passou disso, o assunto é uma decisão: vai para um ADR, e o comentário cita o nome dele. Siga o
estilo e a densidade de comentários do arquivo em volta.

**Comentário falso é defeito.** Mudou o comportamento de um dado: busque o nome dele e reescreva, no
mesmo commit, cada comentário que deixou de ser verdade. Narração de histórico no trecho que você
alterou sai junto; fora dele, é defeito pré-existente (contrato §5).

## §11 Dependências

- **Versão exata** (`.npmrc` com `save-exact`), release com pelo menos 7 dias
  (`minimumReleaseAge` no `pnpm-workspace.yaml`).
- Script de instalação bloqueado; liberar em `allowBuilds` exige o motivo ao lado.
- Dependência nova é ação de alto risco (contrato §2): o PR diz por que ela é necessária e qual
  alternativa sem dependência foi considerada.
- **Confira que o pacote é o que parece antes de instalar.** Agente sugere nome que não existe ou
  que imita um real, e alguém registra esse nome. Antes do `pnpm add`, abra o pacote no registro e
  confira: o repositório de código existe e é o mesmo do nome, quem mantém, idade e downloads
  semanais, e se o nome não é variação de um pacote conhecido. O PR registra isso na seção
  "Dependências novas". Pacote novo, sem repositório ou com poucos downloads: pergunte ao dev.
- Licença fora de [`.github/license-policy.json`](../../../.github/license-policy.json) reprova o
  `pnpm check:licenses`. A saída é trocar a dependência ou decidir no PR (licença na lista, ou
  exceção para o pacote com o motivo). Exceção sem `package` ou sem `reason` também reprova; nenhum
  teste precisa mudar para registrar uma.
- Isenção no `pnpm audit` só em `auditConfig.ignoreGhsas`, com o motivo e o que a remove, espelhada
  no `MAP.md` → "Dívidas conhecidas".

## §12 Datas, dinheiro e texto

Três fontes de bug silencioso: o código passa no teste da máquina do dev e erra em produção, em
outro fuso, em outro valor ou com outro teclado.

**Lint do módulo `code-style`:** `new Date` com string ou com partes locais (`new Date(2024, 0, 1)`), `Date.parse` e os
getters e setters locais (`getHours`, `setDate`...); `number` em campo ou variável cujo nome termina
em palavra de dinheiro (`price`, `amount`, `cost`, `fee`, `balance`, `valor`, `preco`, `saldo`), e
`parseFloat` ou `Number` sobre ele; comparação de texto por `toLowerCase`/`toUpperCase`.

**Julgamento:**

- **Datas.** Guarde e calcule em UTC; converta para o fuso de quem lê só na borda (tela, e-mail,
  relatório), com o fuso explícito (`Intl.DateTimeFormat` com `timeZone`). Data que entra de fora é
  ISO 8601 com offset, validada pelo Zod. Data sem hora (aniversário, vencimento) é texto
  `AAAA-MM-DD`, nunca `Date`. Nunca compare datas como texto em outro formato que não ISO, e nunca
  dependa do fuso do servidor.
- **Dinheiro.** Valor é inteiro em unidade mínima com a unidade no nome (`priceInCents`), ou um tipo
  decimal da stack, nunca `number` com casas. A moeda anda junto do valor sempre que há mais de
  uma. Arredonde **uma vez**, no ponto que a regra de negócio define (o total, não cada item), com a
  regra escrita. Rateio distribui o resto, não perde centavo.
- **Texto.** Normalize para NFC antes de comparar ou guardar identificador (e-mail, login, slug,
  chave de busca). Compare sem diferença de caixa ou acento com
  `localeCompare(..., { sensitivity: 'base' })`, não com `toLowerCase`. Limite de tamanho que o
  usuário vê conta caracteres (`[...texto].length` ou `Intl.Segmenter`), não unidades UTF-16; o
  limite do banco conta o que o banco conta.

Regra de nome errada para um caso legítimo (um `amount` que não é dinheiro): renomeie o campo para
dizer o que ele é, ou mude a regra aqui e no lint no mesmo PR.

## Checklist de entrega

O que o diff precisa atender. É referência do que conferir, não roteiro:

- [ ] Cada arquivo novo tem uma responsabilidade e o sufixo da camada (§1).
- [ ] Nenhum tipo, busca ou constante duplicado do que já existe (§1, §3).
- [ ] Erro esperado retornado como valor; texto do usuário em `*.content.ts` (§4, §5).
- [ ] Toda entrada externa nova validada com Zod; nenhum `process.env` fora do módulo de env (§6).
- [ ] Nenhum `console`, nenhum dado pessoal ou segredo em log (§8).
- [ ] Cada critério de aceite com teste; cobertura acima do piso (§9).
- [ ] Caminho negado e caminho de falha testados; mock novo marcado e registrado no plano (§9).
- [ ] Nenhum comentário que narra o quê ou a mudança, ou que cita issue, PR, fase ou data fora do
      `MOCK:`; nenhum `TODO`, nenhum código morto; comentário que a mudança tornou falso foi
      reescrito (§10).
- [ ] Dependência nova justificada no PR, versão exata (§11).
- [ ] Data em UTC até a borda, dinheiro em unidade mínima ou decimal, texto normalizado antes de comparar (§12).
- [ ] Checklist de [`security.md`](security.md) percorrido, e o dos contextos que a tarefa acionou
      ([`../README.md`](../README.md)).
