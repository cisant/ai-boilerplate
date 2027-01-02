# ai-boilerplate

[English](README.md) · **Português**

Padrões de código, segurança e processo que você aplica num repositório com um comando. Assim, um
projeto novo já nasce com as regras que os projetos anteriores só aprenderam na prática:

- TypeScript estrito;
- regras de lint que provam que disparam;
- CI de segurança que barra o merge;
- hooks de git e do Claude Code que recusam push na `main`;
- um fluxo guiado por especificação, seguido do mesmo jeito por pessoas e por agentes de código.

Ele foi extraído de projetos reais e guarda só o que se sustentou neles. O kit lembra o que importa
mesmo quando você esquece, e deixa um loop agêntico construir a partir de demandas bem definidas.

## O critério

Cada coisa que o kit lembra entra por uma de três camadas, escolhida pelo tipo de erro:

- **Ferramenta**, para o que o agente não tem como saber: vulnerabilidade de pacote, segredo
  commitado, caractere invisível.
- **Pergunta no momento certo**, para o que o agente sabe mas esquece: o caso negativo, a falha no
  meio, a validação real. O momento é um ponto por onde o loop passa de qualquer jeito: a definição
  da issue, o plano, antes de dizer pronto, a revisão.
- **Trava**, para o que não tem volta: push na `main`, operação destrutiva, afrouxar um portão,
  merge sem CI.

Código, pacote, check, hook, job de CI ou opção do instalador só entra quando o erro é silencioso,
irreversível ou destrói dado, e uma instrução não segura. Padrão que o projeto pode querer ou não
vira opção, nunca imposição. Como propor um mecanismo novo está no
[`CONTRIBUTING.md`](CONTRIBUTING.md).

## O que o kit assume

O kit é TypeScript. O toolchain do núcleo é escolha do kit, e ele assume: monorepo com pnpm e turbo,
testes com Vitest. Framework ele não impõe: Next, Nest ou Prisma entram como seção de um módulo de
área (web, banco, LLM), nunca como exigência do núcleo. O padrão de estilo é escolha de quem adota:
o do kit ou o próprio.

## Começo rápido

Requisitos: Node 22, pnpm 12 (`corepack enable`) e git. Docker é opcional; Semgrep e gitleaks rodam
no CI.

```bash
npx github:cisant/ai-boilerplate --target ./meu-app --owner meu-usuario-github
cd meu-app
git init -b main
pnpm install
pnpm verify
```

Isso instala o que está na `main` hoje. Ou clone o repositório e rode
`node ai-boilerplate/apply.mjs --target ./meu-app --owner meu-usuario-github`.

Depois, no Claude Code, rode `/bootstrap inicial`. Ele lista os placeholders que sobraram, propõe os
rótulos do GitHub e liga a proteção da `main` onde o seu plano permitir. Em seguida, `/brainstorm`
leva a sua ideia ao `.sdd/PROJECT-BRIEF.md` preenchido e às issues da primeira milestone em
`status:draft`, sem preencher o brief à mão. Ele também pergunta qual stack você quer (framework,
banco, ORM), registra a resposta num ADR e diz quais módulos o produto pede. Sem app ainda, a
primeira issue é a de base (o app, o banco local), com o rótulo `gate:assisted`: você a executa com o
agente numa sessão aberta, e o `/next` nunca a pega. Você revisa as issues e troca `status:draft` por
`status:ready` nas que aprova; o `/next` pega a partir daí as que não têm `gate:assisted`. Ordem: `/bootstrap` → `/brainstorm` → issue de base → `/next`.
Com o módulo `market-check`, rode `/market-check` antes de aprovar as issues, para
confrontar a ideia com o mercado. O núcleo só aplica lint de correção e segurança; o padrão de
estilo do kit (lint de estilo, hook de mensagem de commit, piso de cobertura em todo pacote) é o
módulo `code-style`, e o `/bootstrap inicial` pergunta "nosso padrão ou o seu" quando ele falta.

### Opções

| Opção | Padrão | |
|---|---|---|
| `--target <pasta>` | obrigatória | Pasta do projeto, criada se não existir |
| `--owner <usuário ou org/time>` | fica `{{OWNER}}` | Dono dos portões: `CODEOWNERS`, `gate:human` |
| `--name <nome>` | nome da pasta | Nome do projeto no `package.json` e nas docs |
| `--scope <escopo>` | o nome | Escopo npm dos pacotes internos (`@escopo/eslint-config`) |
| `--date AAAA-MM-DD` | hoje | Data dos ADRs de adoção (`{{DATE}}`) |
| `--modules a,b` | nenhum | Pacotes opcionais de `modules/` |
| `--declined a,b` | nenhum | Módulos oferecidos e não escolhidos, gravados no `.boilerplate.json` para o `/update` oferecê-los de novo marcados como recusados; `""` limpa a lista |
| `--update` | | Atualiza um projeto já aplicado: reusa os parâmetros, os módulos e os módulos recusados do `.boilerplate.json` e também sobrescreve o que só o template mudou ([Atualizando](#atualizando)) |
| `--dry-run` | | Mostra o que seria copiado, sem escrever nada |

**Repositório que já existe?** Rode o mesmo comando com `--target` apontando para ele. O instalador
nunca sobrescreve. Os arquivos que já existem saem numa lista para você juntar à mão, e todo o resto
é copiado.

## O que vem

Cada linha diz a camada do critério. **Padrão** é escolha de estilo do kit, não uma das três
camadas: hoje vem no núcleo, e vai para um módulo opcional, para quem adota ficar com o do kit ou
com o próprio.

| Área | O quê | Como | Camada |
|---|---|---|---|
| Segurança | Comando de shell com interpolação, `shell: true`, `Math.random` para segredo, `===` em assinatura, SQL cru do Prisma montado como string (`$queryRawUnsafe`, `$executeRawUnsafe`); chamada HTTP de saída só por um módulo de busca segura (`*.http.ts`, SSRF) | Regras de Semgrep com testes anotados; regra de lint com fixtures; gitleaks; `pnpm audit` | Ferramenta |
| Supply chain | Versões exatas, releases com mais de 7 dias, scripts de instalação bloqueados, Actions fixadas por SHA, imagens por digest | `pnpm-workspace.yaml`, `.npmrc`, Renovate sem automerge | Ferramenta |
| Unicode oculto | Nenhum caractere de largura zero, de tag ou bidirecional esconde instrução do revisor ou faz o código ler diferente do que roda | `scripts/check-unicode.mjs` no `pnpm verify` | Ferramenta |
| Docs | Doc nunca aponta para arquivo que não existe | `scripts/check-doc-refs.mjs` no `pnpm verify` | Ferramenta |
| Tipos | `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax` | `tsc` no `pnpm verify` e no CI | Ferramenta |
| Processo | Cerimônia proporcional ao tamanho e ao risco da demanda: pasta com plano, registro e validação quando muda comportamento, só branch e PR numa correção de texto; ADRs; threat model por milestone; fila de issues com rótulos `status:*`, `gate:human` e `gate:assisted`; revisão independente que nunca roda na sessão que escreveu o código | `.sdd/`, `/next`, `/review` | Pergunta no momento certo |
| Git | Nenhum push na `main` por qualquer refspec | `.githooks/` (testados), proteção de branch onde houver | Trava |
| CI | Todos os jobs agregados num check obrigatório, o `ci-ok`. Job de peça que ainda não existe é pulado pelas guardas de bootstrap, nunca à mão | `.github/workflows/ci.yml` | Trava |
| Agentes de código | O agente não lê `.env*`, não dá push na `main`, não força push, não pula hook | `.claude/settings.json` e hooks PreToolUse (testados) | Trava |
| Código | Uma responsabilidade por arquivo, constantes e tipos em arquivos próprios, mensagem de erro em constante, sem `else` depois de `return`, sem ternário aninhado, sem `any`, sem promise solta, `switch` exaustivo | ESLint com tipos, `eslint-disable` desligado (`noInlineConfig`), um fixture por regra própria provando que ela dispara | Padrão |
| Validação | Zod em toda fronteira, schema declara o tipo (`satisfies z.ZodType<T>`), `process.env` lido só no módulo de env (`env.ts`) | Regras de lint e o `/review` | Padrão |
| Testes | Piso de cobertura de 80% em linhas, funções, branches e statements; app ou pacote novo com TypeScript não escapa dele | `thresholds` do `vitest.config.mts`, `scripts/check-coverage.mjs` no `pnpm verify` e no CI | Padrão |
| Commits | Conventional Commits com rodapé `Refs:` | `.githooks/commit-msg` (testado) | Padrão |

## Modo autônomo

O `/next` pega a próxima issue `status:ready` da fila do GitHub e a leva até o PR: plano, testes dos
critérios de aceite primeiro, código, `pnpm verify` e o PR. Ele trata uma issue por sessão e termina com `NEXT: CONTINUE` ou `NEXT: STOP`. Rode você mesmo, uma issue por vez, ou em
loop com uma sessão nova por issue, para o contexto nunca crescer, com o orçamento por issue do
brief:

```sh
pnpm next:loop --hours 2 --cost 5
```

O tempo e o `--max-budget-usd` são o teto rígido, fora do modelo, e não dependem do `timeout` do GNU
coreutils. Quando o loop para, e o preparo antes do primeiro giro (confiança na pasta, o Node do
`.nvmrc`), estão em [`core/.sdd/README.md`](core/.sdd/README.md), "Rodar o modo autônomo".

Nos dois casos a aprovação não some, ela muda de lugar: o rótulo `status:ready` que você põe na
issue é o plano aprovado. A issue que está pronta mas precisa de você presente (design a aprovar, uma
chave só sua, passo em produção) leva também `gate:assisted`: o `/next` a pula, e você a faz numa
sessão aberta.

Ele roda sem ninguém olhando e lê issues que outras pessoas escrevem, então tem limites duros
([`EXECUTION-CONTRACT.md`](core/.sdd/EXECUTION-CONTRACT.md) §3.2):

- **Recusa começar** enquanto não houver `pnpm verify`, o check `ci-ok` rodando em todo PR e o brief
  com os aprovadores e o orçamento por issue.
- **Só issue aprovada.** Pega a issue só se ela não tem `gate:assisted`, o último `status:ready` foi
  posto por um aprovador e o texto não mudou depois disso. As outras ele pula, sem mexer nelas. Os aprovadores são lidos por
  um script da linha `- Aprovadores:` do brief na `main` do GitHub, nunca digitados pelo agente. O
  hook recusa um `status:ready` posto pelo agente, que pode rodar na sua própria conta; quando
  outras pessoas escrevem issues, dê a ele uma conta separada. Dos comentários, lê só os dos
  aprovadores.
- **Orçamento por issue**, em tempo de relógio e custo de modelo, aplicado pelo loop (`timeout`,
  `--max-budget-usd`) e mostrado ao modelo. A issue deixada por uma sessão que o loop encerrou vai
  para `status:blocked` no `/next` seguinte.
- **Sem confirmação, com as mesmas travas.** O `.claude/settings.json` libera só a escrita git e
  `gh` que o contrato autoriza (push, PR, merge, rótulos e comentários de issue), mais leituras (`ls`, `rg`,
  `git fetch`, o GET simples de `gh api`), `pnpm install --frozen-lockfile` e `pnpm dev`, com que a
  validação real sobe o app. Da web, ele abre só domínios de documentação listados um a um: os da stack
  vêm com o boilerplate, e os do seu projeto o `/bootstrap` propõe. Push na `main`, push forçado,
  `--no-verify` e `gh pr merge --admin` continuam bloqueados, e o hook mantém `ls` e `rg` dentro do
  projeto, porque o loop também comenta em issues.
- **Merge só quando é seguro.** Squash merge só com `ci-ok` verde, sem os rótulos `gate:human` e `gate:assisted` e com a
  `main` exigindo `ci-ok` no GitHub (o hook confere antes de cada merge), para o GitHub recusar um
  merge vermelho mesmo que o agente erre. Mudança em login, pagamento, dado sensível, dependência
  nova ou nos próprios portões sempre espera um humano.
  Sem proteção de branch (repositório privado no GitHub Free), o padrão é não fazer merge: o PR
  espera você. Se você puser `- Merge sem proteção de branch: sim` no brief, o `/next` faz o merge
  mesmo assim, depois de um script conferir `ci-ok` verde no SHA exato do PR, nenhum check falhando
  ou pendente, nenhum `gate:human` nem `gate:assisted` e a issue aprovada sem edição; o merge trava nesse SHA
  (`--match-head-commit`) e o hook refaz a conferência. Aí a garantia é o script mais o hook, não o
  GitHub: o risco aceito está no ADR "merge sem proteção de branch".
- **Para e chama um humano** diante de ambiguidade, critério que máquina não verifica ou que só um
  painel, uma conta externa ou a produção prova, design citado que não abre, serviço externo cuja
  documentação não abre (ele nunca escreve esses passos de memória), a mesma falha três vezes ou
  qualquer ação de alto risco: comenta a pergunta na issue, põe `status:blocked` e encerra a sessão.
- **Credencial estreita e ambiente isolado**: token *fine-grained* só deste repositório e com
  validade, nunca Administration, sem credencial de produção.

## Módulos

Pacotes opcionais por cima do núcleo, aplicados com `--modules`. Um módulo só acrescenta: os
contextos dele, as linhas dele nas tabelas do núcleo, os blocos de lint dele depois dos do núcleo
no `eslint.config.mjs`, os jobs de CI dele atrás de uma guarda do `detect` e no `needs` do `ci-ok`,
e uma exceção de licença, com o motivo, para cada dependência dele fora da política do núcleo. Veja
[`modules/README.md`](modules/README.md).

| Módulo | Estado |
|---|---|
| `web` (apps web, qualquer framework, com uma seção de Next.js: contextos de acessibilidade, design system e segurança da web, e o lint de `apps/**` com regras de acessibilidade e de segurança da web, mais as do Next nos apps que usam Next, e a CSP com nonce e os headers de segurança para as respostas do app) | Disponível |
| `playwright` (o Playwright como navegador do projeto na validação real do `/next`: o print de cada caso de interface e o axe nas regras de WCAG 2.2 AA na mesma página; sem pacote, e com um job de CI no `ci-ok` só quando um app tem configuração do Playwright; escolhido com `--modules web,playwright`) | Disponível |
| `seo` (site público achado por buscador e citado por assistente de IA, qualquer framework, com uma seção de Next.js: contexto, playbook de lançamento, metas de Core Web Vitals e o molde do ADR sobre robôs de IA; só instruções; pede o `web`, escolhido com `--modules web,seo`) | Disponível |
| `database` (qualquer banco relacional, com uma seção do Prisma: contexto e playbooks de migração e de operação de dados, e um teste que barra migração destrutiva sem ADR) | Disponível |
| `llm` (OWASP Top 10 para aplicações com LLM, roteiro de injeção de prompt para o eval da feature) | Disponível |
| `market-check` (`/market-check`: a ideia do brief diante do mercado, relatório com fonte e tabela de notas fixa) | Disponível |
| `audit` (`/auditar`: auditoria de padrões e segurança antes do PR, só nas issues com `audit:required`, ao custo de mais tokens; não é uma revisão independente, que continua sendo o `/review`) | Disponível |
| `code-style` (o padrão de estilo do kit no lugar do próprio: lint de estilo com uma fixture por seletor próprio, `commit-msg` com Conventional Commits e `Refs:`, piso de cobertura de 80% em todo pacote) | Disponível |

## Desligando uma peça

Tudo o que é copiado passa a ser do seu projeto. Para tirar uma peça, apague ou mude e registre o
porquê num ADR (`.sdd/DECISIONS/`). Sem isso, a próxima pessoa, ou o próximo agente, vai propor a
peça de novo. Duas peças já vêm desligadas de propósito:

- **Revisão por IA no CI** (`.github/workflows/ai-review.yml`). Ela põe o conteúdo do PR, que é
  entrada não confiável, diante de um agente com token. Ligue pela variável de repositório
  `AI_REVIEW_ENABLED` quando aceitar esse risco. Ela começa depois do `ci-ok` verde, e você responde
  às perguntas dela com um comentário `Decisão do dev: ...` no PR e rodando o job de novo. Quando ela pede mudanças, o `/next` não faz merge nem
  tenta corrigir: o PR espera você. O `/review` local funciona desde o primeiro dia.
- **Jobs de peças que você ainda não tem** (build, scan de imagens). O job `detect` liga cada um
  quando a peça aparece.

## Atualizando

O `.boilerplate.json` registra a versão aplicada, o commit do boilerplate (quando aplicado de um
clone sem mudanças), os parâmetros (`--owner`, `--name`, `--scope`, `--date`), os módulos, os módulos
recusados (`--declined`) e um hash de cada arquivo como foi aplicado. Para atualizar, rode **`/update`** no Claude Code, dentro do
projeto, com um clone do boilerplate
([`core/.claude/commands/update.md`](core/.claude/commands/update.md)). Ele agrupa cada arquivo:

- **novos**: criados;
- **mudados só no template** (a sua cópia ainda é a que foi aplicada): sobrescritos
  (`apply.mjs --update`);
- **mudados nos dois**: mesclados em três vias pelo `update.mjs`, com base no template como foi
  aplicado, e cada merge só entra com a sua aprovação. Num manifest sem commit, o `update.mjs` acha
  o commit pelos hashes gravados. Um arquivo que já existia antes de aplicar não tem hash gravado, e
  é mesclado numa base presumida: a versão que o boilerplate oferecia então. Sem base (nenhum commit
  dá esses hashes, ou a base não tem o arquivo), a comparação é à mão;
- **mudados só no projeto**: ficam como estão, nunca são tocados.

Você não precisa lembrar de olhar: ao abrir uma sessão do Claude Code, um hook compara o commit
gravado com a `main` do boilerplate, e o Claude avisa na primeira resposta quando há atualização.

O `/update` também oferece os módulos que você ainda não tem e abre um PR. As linhas que um módulo põe nas
tabelas do core, no lint, no `CODEOWNERS` e no CI chegam com esses arquivos, sem nada para juntar à
mão.

Versão major significa que reaplicar faria um projeto existente falhar nos próprios checks.

## Perguntas frequentes

**Por que as docs copiadas estão em português?** Foram escritas para times brasileiros, e os agentes
leem como está escrito. A estrutura não depende do idioma: traduza os arquivos de `.sdd/` e os
prompts de `.claude/` se o seu time trabalha em outra língua.

**Só funciona com o Claude Code?** Não. O `AGENTS.md` é a fonte única de instruções para qualquer
agente, e os slash commands são markdown que qualquer agente segue à mão. Os hooks são a única
proteção específica do Claude Code, e o `AGENTS.md` diz aos outros agentes o que eles barram.

**Por que não posso usar `eslint-disable`?** Porque regra que se cala uma linha por vez deixa de ser
regra. Uma exceção legítima muda a regra e a doc dela no mesmo PR, onde alguém revisa.

**Por que a descrição do commit em português e o tipo em inglês?** `feat(api):` continua legível
para as ferramentas, e a descrição é para o time. Mude no contrato se o seu time preferir outro
jeito.

## Contribuindo e segurança

Veja o [`CONTRIBUTING.md`](CONTRIBUTING.md). Vulnerabilidades devem ser reportadas em privado, como
descrito no [`SECURITY.md`](SECURITY.md).

## Licença

[MIT](LICENSE)
