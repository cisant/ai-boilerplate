# Contrato de execução

As regras deste repositório. Leia inteiro. Onde as coisas estão: [`MAP.md`](MAP.md).

**Idioma.**

- **Inglês:** todo identificador (função, tipo, arquivo e pasta de código, rota, chave), comentário
  no código, tipo e escopo do commit, nome de branch e slug de demanda.
- **Português do Brasil:** documentação, `.sdd/`, ADRs, relatórios de revisão, descrição do
  commit, corpo do PR e **todo texto que o usuário final lê**, sem travessão.

## 1. Leitura mínima

Sempre: `AGENTS.md`, este arquivo, `MAP.md` e `PROJECT-BRIEF.md`. O `CLAUDE.md` já os carrega.

Depois, **só por gatilho**:

- Vai tocar código → [`knowledge/contexts/code.md`](knowledge/contexts/code.md) e
  [`knowledge/contexts/security.md`](knowledge/contexts/security.md), e os outros contextos cujo
  gatilho a tarefa casa na tabela de [`knowledge/README.md`](knowledge/README.md).
- A demanda casa com um gatilho de design → o molde
  [`features/template/DESIGN.md`](features/template/DESIGN.md) e
  [`NON-FUNCTIONAL-REQUIREMENTS.md`](NON-FUNCTIONAL-REQUIREMENTS.md).
- A demanda casa com um gatilho de playbook → [`knowledge/playbooks/README.md`](knowledge/playbooks/README.md),
  depois o playbook.
- A demanda toca uma decisão de plataforma → o ADR em [`DECISIONS/`](DECISIONS/README.md).
- Primeira demanda de uma milestone → o threat model dela em [`threat-models/`](threat-models/README.md).
- **Sempre, antes de planejar:** `ls .sdd/features/`. Se um slug é sobre o seu assunto, leia o
  mais recente sobre o assunto.

Não varra `.sdd/` nem o código. Abra um arquivo porque um gatilho disparou.

Por último, sempre: `ls .sdd/local/` e leia tudo o que houver. Vazio é o caso normal.

## 2. Portões absolutos

Valem nos dois modos (§3).

- Entregue o que foi pedido. Nada a mais, nada a menos.
- Ambiguidade, premissa ausente ou conflito entre documentos: pergunte. Não assuma.
- Plano aprovado antes de qualquer artefato e de qualquer código. No modo assistido, a aprovação
  vem na conversa. No modo autônomo, **a issue com `status:ready` é a aprovação**, e o `PLAN.md`
  não pode sair do que a issue pede.
- Dependência externa ausente: ofereça mock, contorno ou espera. O dev escolhe.
- **Escrita git.** Lista fechada, que não cresce:
  - **Sem pedir, nos dois modos:** criar a branch da demanda a partir da `main` atualizada,
    commitar nela, dar push nela e abrir o PR.
  - **Merge:** só pelo §3.2, passo 10. No modo assistido o merge é do dev.
  - **Nunca:** push direto na `main`, push forçado, `--no-verify`, reescrever histórico publicado,
    apagar branch de outra pessoa, mexer em issue ou PR que não é da demanda.
  - O hook [`.githooks/pre-push`](../.githooks/pre-push) e o hook do Claude Code
    ([`.claude/hooks/guard.mjs`](../.claude/hooks/guard.mjs)) recusam push na `main`, mas só onde
    estão ativos. Eles não substituem esta regra.
- **Nunca afrouxe um portão para passar:** nada de `.skip`, `.only`, regra de lint desligada,
  limite de cobertura reduzido, severidade de scanner baixada, isenção de CVE sem motivo, guarda
  de bootstrap recolocada na CI.
- **Nunca altere produção**, nem quando pedido: diga onde está o comando e deixe o dev rodar. Ler
  é permitido.
- Ações de alto risco, sempre com autorização expressa do dev naquele turno:

  | Ação | Por quê |
  |---|---|
  | Promover deploy, mudar domínio ou variável de ambiente de produção | Afeta usuários reais |
  | Abrir `.env`/`.env.*` (exceto `.env.example`) | Segredos |
  | Mudar `.github/workflows/`, `.claude/`, `.githooks/` ou este contrato | São os próprios portões |
  | Adicionar ou mudar servidor MCP (`.mcp.json`, `claude mcp add`) | Código que roda com o acesso do agente (`security.md` §7) |
  | Adicionar dependência nova | Superfície de ataque (justificativa no PR, `code.md` §11) |
  | Migração destrutiva ou operação de dados em ambiente compartilhado | Perda de dados |
  | Publicar comentário ou review em PR **de outra demanda** | Ação externa |

- Preferência local (`.sdd/local/`) **vence onde este repositório deixa a escolha em aberto**:
  prefixo de branch, nível de explicação, ordem de um relatório. Não sobrescreve requisito deste
  arquivo. Num conflito, siga este arquivo e diga o porquê em uma linha.

## 3. Ciclo de uma demanda

### 3.1 Modo assistido

1. **Plano.** Leia o que os gatilhos do §1 indicam. Apresente o plano no formato do molde
   `PLAN.md` e **pare** até a aprovação.
2. **Artefatos e branch.** Aprovado: crie a branch e `.sdd/features/<AAAA-MM-DD>-<slug>/` com
   `PLAN.md` e `RECORD.md` vazio.
3. **Execução.** Na ordem do plano. Divergiu: pare e pergunte. Os auxiliares de `.sdd/features/`
   vão em commit próprio, nunca junto de código (§5).
4. **Validação.** Rode o §6 e preencha o `RECORD.md` com o resultado real.
5. **PR.** Push da branch e PR aberto pelo agente, no template do repositório.
6. **Revisão** humana no PR. Uma revisão por agente, se o dev quiser, roda em outra sessão
   (`/review`).
7. **Merge e fechamento** são do dev.

### 3.2 Modo autônomo (`/next`)

**Pré-requisitos.** O modo autônomo só existe quando o repositório tiver `pnpm verify`
implementado, o CI rodando o check agregador `ci-ok` em todo PR e o brief ("Forma de trabalho")
com os aprovadores e o orçamento por issue. Enquanto faltar um deles, `/next` recusa e diz qual
falta.

**Limites.** O modo autônomo roda sem ninguém olhando e lê issues que terceiros escrevem:

- **Quem aprova.** Só entra na fila a issue cujo último `status:ready` foi posto por um aprovador
  do brief, e cujo texto não mudou depois disso. Um terceiro não aprova a própria issue. O `/next`
  confere as duas coisas antes de pegar a issue e pula a que falhar, sem mexer nela.
- **Orçamento por issue.** Tempo de relógio desde o passo 1 e custo de modelo (quando a ferramenta
  o informa), com os tetos do brief. Estourou um deles: pare e chame um humano.
- **Credenciais.** O `gh` do agente usa um token *fine-grained* só deste repositório e com prazo de
  validade: escrita em Contents, Issues e Pull requests; leitura em Commit statuses e Actions.
  Nunca Administration (apaga o repositório e mexe na proteção da `main`), nunca o token pessoal
  do dev. Confira uma vez que `gh pr checks` responde com esse token: a API de Checks tem lacuna
  conhecida com token *fine-grained*, e check ausente impede o merge do passo 10.
- **Onde roda.** Em ambiente isolado (container, devcontainer ou sessão remota), sem credencial de
  produção e com a saída de rede limitada ao GitHub, ao registro de pacotes e à API do modelo.
- **Permissões.** O `.claude/settings.json` libera sem perguntar só a escrita git deste contrato
  (§2): `git switch main`, `git pull --ff-only`, push, `gh pr create`, `gh pr merge`,
  `gh issue edit`, `gh issue comment`, `gh issue create`, e as leituras de
  `.claude/scripts/next-check.mjs`. A trava continua nos `deny` e no hook `guard.mjs`: push na
  `main`, push forçado e `--no-verify` seguem bloqueados; `gh pr merge --admin` é bloqueado; e
  `gh pr merge` pede confirmação quando a `main` não exige `ci-ok` no GitHub.
- **Merge só atrás da proteção.** O `/next` faz merge só quando a proteção da `main` (ou um
  ruleset) exige o check `ci-ok`, inclusive para admins: assim o GitHub recusa um merge vermelho
  mesmo que o agente erre. Sem isso, a issue para em `status:awaiting-approval` com o PR aberto.

**O loop.** Uma sessão nova por issue: o `/next` trata uma issue e termina, para o contexto não
crescer de uma issue para a outra. O loop roda fora da sessão, de preferência no ambiente isolado
acima, e para quando a última linha da resposta não é `NEXT: CONTINUE`:

```sh
for run in $(seq 1 20); do
  out=$(claude -p --permission-mode acceptEdits "/next") || break
  printf '%s\n' "$out"
  [ "$(printf '%s\n' "$out" | tail -n 1)" = 'NEXT: CONTINUE' ] || break
done
```

Antes do primeiro giro, abra `claude` uma vez na pasta do projeto e aceite a confiança na pasta:
sem isso, o `claude -p` ignora o `allow` do `.claude/settings.json` e o `/next` para no passo 0. O
`--permission-mode acceptEdits` libera a escrita de arquivos, que o `-p` recusa sem perguntar; os
comandos continuam presos ao `allow`, e o `guard.mjs` confere cada escrita.

Sem terminal, o `/loop /next` do Claude Code também serve, mas reaproveita a sessão: prefira o
loop de shell.

**A fila.** Issues do GitHub com `status:ready`. Uma issue está **disponível** quando tem
`status:ready`, não tem ninguém atribuído e todas as issues de "Blocked by #N" estão fechadas.
Épicos não levam rótulo `status:` e nunca entram na fila.

**O ciclo:**

1. **Pegar.** A disponível da menor milestone aberta. Atribua-se e troque `status:ready` por
   `status:in-progress`.
2. **Planejar.** Escreva o `PLAN.md` a partir da issue: os critérios de aceite viram a tabela
   "Critérios de aceite", cada um com o teste que o verifica. **Escreva os testes dos critérios
   antes do código**: eles nascem da issue, não da implementação.
3. **Branch** `<tipo>/<numero>-<slug>` a partir da `main` atualizada.
4. **Executar.** Commits pequenos (§5). Auxiliares em commit próprio.
5. **Validar.** Rode o §6. Falhou: corrija e rode de novo, **até 3 tentativas** pela mesma falha.
6. **Auditar.** `/auditar` no escopo da entrega. Corrija Alta e Média; o que exigir decisão vai
   para "Pare e chame um humano".
7. **Registrar.** Preencha o `RECORD.md` com a evidência de cada critério.
8. **PR** no template, com `Closes #<n>`.
9. **CI.** Espere `ci-ok` no tip do PR (`gh pr checks <pr> --watch`). Falhou: corrija na mesma
   branch e volte ao passo 5.
10. **Merge.**
    - Issue com `gate:human`: troque `status:in-progress` por `status:awaiting-approval`, comente
      o que o dev precisa ver e **não faça merge**.
    - Sem `gate:human`, com a `main` exigindo `ci-ok` no GitHub e com `ci-ok` verde em
      `gh pr checks <pr>`: squash merge. Check pendente, ausente ou vermelho impede o merge. Sem a
      proteção, siga como `gate:human`.
11. **Fechamento de milestone.** Foi a última issue da milestone: feche o threat model com o
    checklist do que foi atendido, crie as issues da próxima milestone como `status:draft` e uma
    issue de planejamento com `gate:human`. Nada vira `status:ready` sem aprovação do dev.
12. **Fim da sessão.** Uma issue por sessão: a próxima é do próximo giro do loop.

**Pare e chame um humano** (comente na issue com a pergunta, troque o rótulo por
`status:blocked`, tire sua atribuição e encerre a sessão) quando:

- a issue for ambígua ou tocar uma pergunta aberta do brief;
- um critério de aceite não puder ser verificado por máquina;
- a execução precisar sair do que a issue pede;
- a mesma falha persistir depois de 3 tentativas;
- o orçamento da issue estourar;
- o `/auditar` apontar algo que exige decisão;
- for preciso qualquer ação de alto risco do §2.

**`gate:human`.** Obrigatório quando a demanda toca: login, tokens ou sessão; pagamento; dado
pessoal sensível; baseline visual; dependência nova; ou um dos portões, os arquivos que mudam o que
o agente faz e o que o CI e o lint barram: `.github/`, `.claude/`, `.githooks/`, `AGENTS.md`,
`CLAUDE.md`, `.mcp.json`, `.sdd/EXECUTION-CONTRACT.md`, `.sdd/REVIEW-CONTRACT.md`,
`.sdd/knowledge/`, `.semgrep/`, `eslint.config.mjs`, `packages/eslint-config/`. Todo portão está no
`.github/CODEOWNERS`, e um teste confere.

**Rótulos.** `status:` draft, ready, in-progress, blocked, awaiting-approval · `gate:human` ·
`type:` feature, chore, security, docs, infra. Rótulos `area:` são do projeto (`MAP.md`).

## 4. Artefatos

Por demanda, em `.sdd/features/<AAAA-MM-DD>-<slug>/`. **Toda demanda, inclusive hotfix e
documentação.** A data é a do início. Copie os arquivos de [`features/template/`](features/template/PLAN.md).

| Arquivo | Quando | Contém |
|---|---|---|
| `PLAN.md` | toda demanda | O que será feito, critérios de aceite e como cada um é verificado |
| `RECORD.md` | toda demanda | O que foi feito, no passado, com a evidência de cada critério |
| `DESIGN.md` | a demanda casa com um gatilho do molde [`DESIGN.md`](features/template/DESIGN.md) | O design aprovado **antes** do `PLAN.md` ser executado |
| `VALIDATION.md` | a demanda muda comportamento que só se prova rodando (tela, fluxo, API) | Roteiro escrito antes e o que foi observado de fato |
| `DECISIONS/ADR-<AAAA-MM-DD>-<slug>.md` | a mudança tomou uma decisão que sobrevive a ela | Decisão, alternativas, consequências |

**Onde vai um ADR:** uma demanda **sem relação** com esta erraria por não saber dele? Sim →
[`DECISIONS/`](DECISIONS/README.md). Não → `DECISIONS/` da própria demanda.

**Nunca registre estado vivo no `.sdd/`:** nome de branch, hash de commit, número de PR, quem está
em quê, `Status:` ou lista de pendências. O estado vivo é lido de onde vive: issues e PRs
(`gh issue list`, `gh pr list`), commits por `git log --grep "Refs: #<n>"`.

Dívida que sobrevive à entrega vai para `MAP.md` → "Dívidas conhecidas".

## 5. Execução

- **Uma demanda = uma branch = um PR.**
- **PR que se revisa de uma vez:** até umas 400 linhas de código e 8 arquivos, sem contar
  auxiliares de `.sdd/features/`, lockfile e código gerado. Maior que isso: divida a demanda em
  entregas menores (contrato do provedor, depois implementação, depois consumidor), cada uma com
  seu PR. Quando não dá para dividir, o PR diz por quê. Agente gera diff grande sem esforço; a
  revisão humana é o gargalo.
- Branch `<tipo>/<numero>-<slug>` (`feat/`, `fix/`, `chore/`, `docs/`), nunca direto na `main`.
- **Commit:** Conventional Commits, tipo e escopo em inglês, descrição em pt-BR, rodapé
  `Refs: #<numero>`. Ex.: `feat(api): grava o evento de contato` + linha em branco +
  `Refs: #42`. O hook [`.githooks/commit-msg`](../.githooks/commit-msg) confere o formato.
- **Auxiliar em commit próprio.** `PLAN.md`, `RECORD.md`, `VALIDATION.md` e afins nunca entram num
  commit com código: o revisor lê o código pelos commits dele, e no diff do GitHub os auxiliares
  chegam recolhidos (`.gitattributes`, `linguist-generated`). O ADR fica fora do recolhimento.
- Rastreie o caminho nos dois sentidos antes de mudar algo compartilhado: quem ele usa e **todo**
  quem o usa.
- Achou um defeito pré-existente sem relação com a demanda: não corrija. Modo assistido: avise o
  dev em uma linha. Modo autônomo: abra uma issue `status:draft` descrevendo o defeito.
- Mudou comportamento, comando ou padrão: corrija `knowledge/` e `MAP.md` no mesmo PR.

## 6. Validação

| Comando | Quando | O que faz |
|---|---|---|
| `pnpm verify` | **toda** entrega | lint, formatação, typecheck, testes, testes do ferramental, links da documentação, Unicode oculto e build |
| `pnpm test:coverage` | mexeu em código de pacote ou app | testes com o piso de cobertura (`code.md` §9) |

Os módulos aplicados acrescentam linhas a esta tabela (e2e, validação real, Lighthouse). Rode com o
Node do `.nvmrc` e o pnpm do `packageManager` (`MAP.md` → "Como executar").

**Antes de dizer que terminou:** os comandos acima verdes, os checklists de `code.md`,
`security.md` e dos contextos acionados percorridos contra o diff, e `/auditar` no escopo da
entrega.

- Testes unitários ficam ao lado do código (`*.test.ts`).
- Não apague nem enfraqueça teste para a validação passar.
- Critério de aceite sem teste que o exercite **não tem evidência**.
- Nunca "passou" sem rodar. Não rodou: diga o quê e por quê.

## 7. Armadilhas

Estas quebram em silêncio. O detalhe está em [`knowledge/contexts/security.md`](knowledge/contexts/security.md).

- **Autorização é do servidor.** Esconder um botão não protege nada.
- **Segredo nunca no cliente, no log nem no repositório.** Variável com prefixo público vai para o
  bundle.
- **Dado pessoal** nunca em URL, query string, log, analytics ou mensagem de erro.
- **Entrada externa é validada com Zod na fronteira**, sem type guard escrito à mão.
- **Provedor fake nunca liga em produção**: o schema de env recusa.
- **Sem `any`.** Tipo real, `unknown` com narrowing, ou genérico.

## 8. O que este projeto não tem

**Ausências deliberadas.** Liste aqui o que o projeto decidiu não ter, para ninguém propor de novo
nem tratar como dívida. Meta que não existe é pergunta para o dev, nunca estimativa.

## 9. Revisão

`/review` tem dois arquivos: [`../.claude/commands/review.md`](../.claude/commands/review.md) (os
passos) e [`REVIEW-CONTRACT.md`](REVIEW-CONTRACT.md) (o contrato). A revisão roda numa sessão que
não escreveu o código. A revisão automática no CI é opcional e desligada por padrão (ADR de adoção
do boilerplate em `DECISIONS/`).
