# Mapa

Onde as coisas estão. As regras estão em [`EXECUTION-CONTRACT.md`](EXECUTION-CONTRACT.md).

> Cada linha tem um estado. **`IMPLEMENTADO`** vem com o caminho do arquivo que prova. **`PLANEJADO`**
> é hipótese de projeto, tirada de um ADR ou do brief, não evidência do repositório. O
> [`/bootstrap`](../.claude/commands/bootstrap.md) troca `PLANEJADO` por `IMPLEMENTADO` com caminho,
> ou corrige a linha.

## O produto

**{{PROJECT_NAME}}**: uma ou duas frases sobre o que é e para quem. O resto está no
[`PROJECT-BRIEF.md`](PROJECT-BRIEF.md).

## Onde procurar

| Você precisa de… | Abra |
|---|---|
| As regras (inclusive os limites do modo autônomo) | [`EXECUTION-CONTRACT.md`](EXECUTION-CONTRACT.md) |
| O ciclo do modo autônomo e como rodar o loop | [`../.claude/commands/next.md`](../.claude/commands/next.md) e [`README.md`](README.md) |
| O que o produto quer e o que está em aberto | [`PROJECT-BRIEF.md`](PROJECT-BRIEF.md) |
| Uma decisão de plataforma já tomada | [`DECISIONS/`](DECISIONS/README.md) |
| Padrões de código (o que o lint garante e o checklist de entrega) | [`knowledge/contexts/code.md`](knowledge/contexts/code.md) |
| Requisitos de segurança, LGPD e checklist | [`knowledge/contexts/security.md`](knowledge/contexts/security.md) |
| Autenticação, chamada de saída, upload, decisão automatizada, escalabilidade, resiliência, observabilidade, release e rollback | [`knowledge/README.md`](knowledge/README.md) (contexto por gatilho) |
| As metas em número (latência, volume, SLO, retenção, limites) | [`NON-FUNCTIONAL-REQUIREMENTS.md`](NON-FUNCTIONAL-REQUIREMENTS.md) |
| Quando uma demanda precisa de design doc, e o molde | [`features/template/DESIGN.md`](features/template/DESIGN.md) |
| Uma receita para demanda recorrente | [`knowledge/playbooks/README.md`](knowledge/playbooks/README.md) |
| Como reportar vulnerabilidade, responder a incidente, escrever postmortem, testar restauração | [`../SECURITY.md`](../SECURITY.md) e [`knowledge/playbooks/`](knowledge/playbooks/README.md) |
| O threat model de uma milestone | [`threat-models/`](threat-models/README.md) |
| Registro de tratamento, RIPD, encarregado e aviso de privacidade (LGPD) | [`lgpd/`](lgpd/README.md) |
| O que uma demanda passada decidiu e entregou | `features/<AAAA-MM-DD>-<slug>/` (`ls` é a linha do tempo) |
| A próxima demanda, quem está em quê | Issues do GitHub (`gh issue list`), nunca esta pasta |{{MODULE_LOOKUP_ROWS}}

## Apps e pacotes

Uma linha curta por módulo do app (`apps/<app>/<módulo>`), em ordem de caminho: onde fica e para que
serve. A linha do app só diz o que vale para ele inteiro. Função, regra de negócio e teste ficam no
código, não aqui: linha que descreve tudo muda em toda demanda e faz conflitar os PRs abertos ao mesmo
tempo. A linha só muda quando o caminho ou a responsabilidade muda.

| Caminho | Responsabilidade | Estado |
|---|---|---|
| `packages/tsconfig` | TypeScript estrito compartilhado (`base.json`) | IMPLEMENTADO |
| `packages/eslint-config` | Regras de código de correção e segurança (`index.mjs`, `restricted-apis.mjs`), com a prova de cada regra própria em `lint-fixtures/` e `eslint-config.test.ts`. O padrão de estilo é do módulo `code-style` (`code.md`) | IMPLEMENTADO |{{MODULE_PACKAGE_ROWS}}

## Ferramental e portões

| Caminho | O que faz | Estado |
|---|---|---|
| `eslint.config.mjs` | Lint único da raiz, `codeStandards()` mais os blocos dos módulos | IMPLEMENTADO |
| `.github/workflows/ci.yml` | CI em PR e na `main`: `detect` (guardas de bootstrap), lint, formatação, typecheck, testes com cobertura, `pnpm audit`, Semgrep, gitleaks, os jobs dos módulos aplicados (cada um atrás de uma guarda do `detect`) e o agregador `ci-ok` | IMPLEMENTADO |
| `.github/workflows/ai-review.yml` | Revisão por IA no CI, desligada até a variável `AI_REVIEW_ENABLED` valer `true`. Só começa com o `ci-ok` verde no mesmo commit | IMPLEMENTADO (desligado) |
| `.github/scripts/` | `wait-for-ci.mjs`: segura a revisão por IA até o `ci-ok` do commit terminar, e a reprova se ele não ficar verde. `review-verdict.mjs`: transforma a primeira linha do relatório da revisão no resultado do check | IMPLEMENTADO |
| `.githooks/` | `pre-push` recusa push na `main` (com o módulo `code-style`, também o `commit-msg`). Ativados pelo `prepare` | IMPLEMENTADO |
| `.claude/` | Permissões, domínios de documentação que o `WebFetch` abre (contrato §3.2) e servidores MCP aprovados por nome (`settings.json`), hook `hooks/guard.mjs` (também mantém `ls` e `rg` dentro do projeto, pergunta só pela forma de `git fetch` e `gh api` que escreve ou roda programa, com as regras em `hooks/guard-reads.rules.mjs`, pergunta por todo `pnpm install` que não seja `pnpm install --frozen-lockfile`, em `hooks/guard-install.rules.mjs`, e barra os comandos destrutivos do CLI do Prisma por qualquer caminho, `security.md` §7; numa branch sem o arquivo, o registro dele só deixa passar `git status`, `git pull --ff-only` e `git switch <branch>`), hook `hooks/node-env.mjs` (no início da sessão, põe no `PATH` o Node instalado que atende ao `.nvmrc` e ao `engines`, ou diz o que instalar), hook `hooks/boilerplate-update.mjs` (no início da sessão, compara o `commit` do `.boilerplate.json` com a `main` do boilerplate e, se o core ou um módulo do projeto mudou, pede ao agente que avise o dev), leituras do modo autônomo (`scripts/next-check.mjs`: proteção da `main`, aprovadores do brief, conta do agente, aprovação da issue e recusa da que tem `gate:assisted`, com quem fica a issue que duas contas pegaram, comentários dos aprovadores, opt-in de merge sem proteção e a conferência do PR antes do merge), `scripts/collapse-prints.mjs` (recolhe os prints no diff do PR, contrato §5), `/next`, `/review`, `/bootstrap`, `/brainstorm`, `/update` (traz as mudanças do boilerplate desde a aplicação, com o `.boilerplate.json`) | IMPLEMENTADO |
| `.semgrep/` | Regras próprias de SAST, rodadas pelo job `semgrep` do CI. O boilerplate as prova contra código anotado no CI dele | IMPLEMENTADO |
| `.gitleaks.toml` | Configuração do gitleaks: regras padrão, só o manifesto `.boilerplate.json` liberado (`security.md` §5) | IMPLEMENTADO |
| `scripts/check-doc-refs.mjs` | Falha se um link da documentação aponta para arquivo que não existe | IMPLEMENTADO |
| `scripts/check-licenses.mjs` | Falha se um pacote instalado em qualquer parte do workspace (raiz, `packages/*`, `apps/*`) tem licença fora de `.github/license-policy.json` (`security.md` §5) | IMPLEMENTADO |
| `scripts/check-unicode.mjs` | Falha se um arquivo de texto tem caractere invisível ou bidirecional (`security.md` §7) | IMPLEMENTADO |
| `scripts/next-loop.mjs` | Loop do modo autônomo (`pnpm next:loop`): uma sessão `claude -p` por issue, com o teto de tempo e custo do contrato §3.2 e `NEXT_LOOP_UNATTENDED=1`, que faz o `guard.mjs` segurar texto de terceiros (`README.md`, "Rodar o modo autônomo") | IMPLEMENTADO |
| `.github/renovate.json` | Atualização de dependências, Actions e imagens, sem automerge | IMPLEMENTADO |
| Tarefa de raiz `test:tooling` | Testes de hooks, scripts e `.gitattributes` com `node:test` | IMPLEMENTADO |

## Stack

IMPLEMENTADO (`package.json` da raiz e de cada pacote, versões exatas): Node 22 (`.nvmrc`,
`engines`) · pnpm do `packageManager` · Turborepo · TypeScript estrito · ESLint com
typescript-eslint (regras com tipo) · Prettier · Vitest com `@vitest/coverage-v8`.

## Como executar

```
nvm use                      # Node do .nvmrc (no Claude Code, o hook node-env.mjs já o põe no PATH se estiver instalado)
corepack enable              # pnpm do packageManager
pnpm install                 # também ativa os hooks de .githooks/ (script prepare)
pnpm dev                     # sobe os apps em desenvolvimento (a validação real do contrato §6 usa)
pnpm verify                  # §6, os scripts do projeto que o CI roda: lint, formatação, typecheck, testes com cobertura, ferramental, docs, Unicode, licenças, build
pnpm test:coverage           # testes com os thresholds de cobertura de cada pacote
pnpm test:e2e                # testes de navegador e ponta a ponta que um módulo traga (também no verify)
pnpm format                  # aplica o Prettier
pnpm format:check            # confere a formatação sem mudar arquivo (também no verify)
```

## Ambientes

| Ambiente | Onde | Quem promove |
|---|---|---|
| Produção | PLANEJADO | o dev; o agente só com autorização expressa do dev no turno, nunca no modo autônomo (contrato §2) |

## Integrações

| Item | Configuração | Sensibilidade | Observações |
|---|---|---|---|

## Dados pessoais

Inventário exigido pelo `security.md` §4. Campo pessoal novo entra aqui no mesmo PR.

| Campo | Classe | Onde vive | Quem acessa | Retenção e mecanismo de exclusão |
|---|---|---|---|---|

## Dívidas conhecidas

- **Proteção da `main` no GitHub.** Em repositório público, ou privado em plano pago, configure a
  proteção exigindo o check `ci-ok` (o `/bootstrap` faz isso com `gh api`). Até lá, o push direto
  na `main` só é barrado pelos hooks locais, e só onde estão ativos, e o `/next` só faz merge com o
  opt-in do brief, pelo caminho conferido (ADR "merge sem proteção de branch").
