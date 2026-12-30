# Padrões de código

Valem para todo app e pacote. Os módulos aplicados (web, banco, LLM) acrescentam um contexto próprio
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

  O projeto pode acrescentar os da stack dele (`.queries.ts`, `.actions.ts`, `.controller.ts`).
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
- **Mapa no lugar de ifs em sequência.** Três ou mais `if` que comparam a mesma variável com valores
  fixos viram um mapa:

  ```ts
  // antes
  if (kind === 'site') return KIND_TEXT.site;
  if (kind === 'social') return KIND_TEXT.social;
  if (kind === 'profile') return KIND_TEXT.profile;

  // depois: KIND_TEXT é Record<Kind, string>
  return KIND_TEXT[kind];
  ```

  - **Tipo fechado:** o mapa é `Record<Tipo, ...>`, para o TypeScript acusar o caso que faltar.
  - **Chave que vem de fora** (texto livre, argumento de linha de comando): confira com
    `Object.hasOwn` antes de ler, ou use um `Map`, e trate a chave desconhecida. `mapa[chave]` direto
    aceita chave herdada do objeto, como `constructor`.
  - **Cada caso executa algo:** o mapa guarda funções e fica dentro da função que o usa (§4). `switch`
    só quando os casos precisam de lógica própria que ficaria pior em funções separadas.
  - **Não vale para** guardas de early return com condições diferentes entre si, checagem de
    `null` ou `undefined`, nem narrowing de união discriminada que o mapa perderia.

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
- O usuário só vê texto de `*.content.ts`, genérico e dizendo o que fazer: stack, consulta, host
  interno e versão ficam no servidor. Modo debug desligado em produção e impossível de ligar por
  uma requisição.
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
  valor fictício que o schema aceita, nunca um real. Numa worktree ou num clone novo, que não têm
  os `.env*` (estão fora do Git), o `pnpm verify` local recebe esse mesmo valor no próprio comando
  (`DATABASE_URL=<o do ci.yml> pnpm verify`), sem copiar nem abrir o `.env` (contrato §2).
- O mesmo schema serve cliente e servidor quando os dois validam a mesma coisa.

## §7 Segurança no código

**Lint:** `no-eval`, `no-new-func`; chamada HTTP de saída (`fetch`, `globalThis.fetch`, import de
`http`, `https`, `http2`, `undici`, `axios`, `got`, `ky`, `node-fetch`) só no módulo de busca segura
`*.http.ts` e no teste dele. **Semgrep** ([`.semgrep/`](../../../.semgrep/code.yml)): execução de
comando com interpolação, SQL cru do Prisma (`$queryRawUnsafe`, `$executeRawUnsafe`, e
`$queryRaw`, `$executeRaw` ou `Prisma.raw` chamados como função com string montada) e outros
padrões perigosos.

**O módulo `*.http.ts`** é um só no projeto (ou um por app), cumpre o contrato de
[`outbound-http.md`](outbound-http.md), e o resto do código o chama.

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

- Vitest, `*.test.ts` ao lado do código. Integração contra a dependência real (banco em
  container), nunca mock do ORM.
- **Um teste vale se falharia quando o comportamento quebrasse.** Afirme o resultado pela
  superfície pública ("gravou estes valores"), não a chamada nem o detalhe de implementação, e
  nunca com a própria lógica de produção.
- **Teste sempre** a regra de negócio e suas bordas (nulo, vazio, limite), o **caminho negado** de
  toda autorização (`security.md` §2) e o **caminho de falha** de cada dependência
  ([`resilience.md`](resilience.md)).
- **Isolamento:** sem rede real; relógio, aleatoriedade e configuração injetados, nunca lidos da
  máquina do dev. Os testes passam em qualquer ordem e em paralelo. **Teste instável é bug:** ache
  a causa, nunca rode de novo até passar.
- **Mock só no ponto de integração** (o client ou adapter), com a fixture no formato atual do
  contrato e os casos de borda. Mock de dependência ainda não pronta leva `// MOCK: <sistema>, trocar quando <issue ou
  condição>` e uma linha no `PLAN.md` (contrato §2).
- Os `thresholds` de cobertura ficam no `vitest.config.mts` do pacote e só sobem. Com o módulo
  `code-style`, o piso é 80% em todo pacote (`scripts/check-coverage.mjs`).

## §10 Comentários

Vale em todo arquivo que aceita comentário (código, teste, workflow, Dockerfile, shell, config). O
comentário é escrito para quem abre o arquivo depois, sem o diff, o PR nem a conversa que gerou a
mudança, e diz **o que o código não consegue dizer**.

**O teste, antes de escrever:** quem lê o arquivo daqui a um ano, sem saber que esta mudança
existiu, entende o comentário e erraria sem ele? Se ele só faz sentido ao lado do diff, é mensagem
de commit. Se o leitor não erraria sem ele, não é comentário.

**O que pede comentário.** Onde um destes existe e o código não o mostra, a falta do comentário é
o defeito:

- **Regra ou invariante que não se vê:** unidade, faixa válida, ordem que o código pressupõe, o
  que `null` ou vazio significa ali.
- **Decisão e trade-off:** por que este caminho e não o óbvio, e o que se perde com ele.
- **Contorno de limitação externa** (bug de biblioteca, limite de API), com a condição de
  removê-lo.
- **Restrição invisível:** ordem de chamadas, concorrência, idempotência, o que quebra longe dali
  se o trecho mudar.
- **Armadilha:** o que parece erro, sobra ou simplificável e não é.
- **Contrato de função ou tipo exportado**, quando nome e tipos não bastam: efeito colateral,
  quando falha, o que o chamador garante. Nunca como ela é implementada.

**O que não é comentário:**

- **Narrar a mudança.** "Added", "now", "changed to", "fixed", "previously", "no longer", "new",
  "refactored", "as requested": o histórico vai no commit e no `RECORD.md`. Se a narração esconde
  um porquê que continua valendo, reescreva só o porquê, no presente; senão, apague.
- **Repetir o código ou o nome**, ou rotular o bloco seguinte.
- **Explicar código confuso.** Primeiro o nome melhor ou a função extraída; o comentário fica para
  o que sobra.
- Número de issue ou PR, fase, data ou autor (exceto o `MOCK:` do §9; decisão de ADR é citada pelo
  nome dele), `TODO` (pendência vira issue ou `MAP.md` → "Dívidas conhecidas") e código morto.

| Em vez de | Escreva |
|---|---|
| `// Now validates the email before saving` | nada: o código já diz |
| `// Changed to a Map for better performance` | nada, ou o porquê que fica: `// Looked up once per row of a 50k-row import.` |
| `// Fixed: handle null user` | `// user is null on anonymous checkout.` |
| `// Loop through the events` | `// The provider redelivers events: handling one twice must change nothing.` |
| `// Sort the pages` | `// The API returns pages in no stable order.` |

- No presente, uma ou duas linhas, no estilo e na densidade do arquivo; passou disso, é um ADR.
- Comentário que a mudança tornou falso, ou que narra histórico no trecho alterado, sai ou é
  reescrito no mesmo commit; fora do trecho, é defeito pré-existente (contrato §5).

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
- Licença: só as da política, com a saída quando o `pnpm check:licenses` reprova, no
  [`security.md`](security.md) §5.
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

- [ ] Cada arquivo novo ou alterado tem uma responsabilidade e o sufixo da camada (§1). O que não
      coube no tamanho de PR do contrato §5 virou aviso ao dev ou issue (`AGENTS.md`).
- [ ] Nenhum tipo, busca ou constante duplicado do que já existe (§1, §3).
- [ ] Erro esperado retornado como valor; texto do usuário em `*.content.ts`, sem detalhe interno (§4, §5).
- [ ] Toda entrada externa nova validada com Zod; nenhum `process.env` fora do módulo de env (§6).
- [ ] Nenhum `console`, nenhum dado pessoal ou segredo em log (§8).
- [ ] Caminho negado e caminho de falha testados; mock novo marcado e registrado no plano (§9).
- [ ] Cada comentário do diff se entende sem o diff: nada que narre a mudança, repita o código, cite
      issue, PR, fase ou data fora do `MOCK:`, nenhum `TODO`, código morto nem comentário que ficou
      falso. Regra, contorno, restrição ou armadilha que o código não mostra tem o seu (§10).
- [ ] Dependência nova justificada no PR, versão exata (§11).
- [ ] Data em UTC até a borda, dinheiro em unidade mínima ou decimal, texto normalizado antes de comparar (§12).
- [ ] Checklist de [`security.md`](security.md) percorrido, e o dos contextos que a tarefa acionou
      ([`../README.md`](../README.md)).
