---
description: Confirma o mapa com evidência e prepara o GitHub (rótulos e proteção da main), logo depois de aplicar o boilerplate ou quando o mapa estiver desatualizado
argument-hint: <inicial | revisao>
---

Use logo depois de aplicar o boilerplate (`inicial`) ou quando o `MAP.md` estiver desatualizado
(`revisao`). O objetivo é manter o contexto mínimo para as próximas sessões trabalharem com
segurança, não documentar tudo.

## Passos

1. Leia `AGENTS.md`, contrato, brief, `MAP.md`, `DECISIONS/` e `.sdd/local/` por último.
2. Inspecione **só em leitura**: `package.json` da raiz, dos apps e dos pacotes, `turbo.json`,
   `.github/workflows/`, `.env.example`, os testes e os `RECORD.md` recentes. Não abra `.env` nem
   `.env.*` (exceto `.env.example`).
3. Identifique, com caminho de arquivo:
   - apps e pacotes, e se respeitam `knowledge/contexts/`;
   - comandos **realmente definidos** nos `package.json`, e se batem com o §6 do contrato e com
     `.claude/settings.json`;
   - se os pré-requisitos do modo autônomo (contrato §3.2) existem;
   - divergências entre código, `MAP.md`, `knowledge/`, ADRs e `RECORD.md`;
   - se a "Próxima restauração testada" do `NON-FUNCTIONAL-REQUIREMENTS.md` já passou
     ([playbook](../../.sdd/knowledge/playbooks/teste-de-restauracao.md));
   - os domínios de documentação que faltam no `allow` do `.claude/settings.json` (contrato §3.2,
     "Permissões", `WebFetch`): um para cada tecnologia dos `package.json` e do ADR de stack, cada
     módulo aplicado e cada serviço das "Integrações" do `MAP.md` e das issues abertas (hospedagem,
     banco, autenticação, APIs). Confirme o host abrindo a documentação oficial, porque ela pode
     redirecionar para outro. O que você não souber qual é, pergunte;
   - no modo `inicial`: placeholders que sobraram (`rg '\{\{[A-Z_]+\}\}'`), seções do brief vazias,
     metas vazias do `NON-FUNCTIONAL-REQUIREMENTS.md` e o inventário "Dados pessoais" do `MAP.md`;
   - no modo `inicial`: se o módulo `code-style` foi aplicado (campo `modules` do
     `.boilerplate.json`) e se já existe em `DECISIONS/` um ADR de padrão de estilo próprio.
4. **No modo `inicial`, entreviste o dev** sobre o que o repositório não responde, numa rodada
   agrupada (não uma pergunta por vez): se trata dado pessoal ou
   sensível, e quais; se toma decisão automatizada sobre pessoas (crédito, preço, aprovação,
   moderação, perfil); quem é o encarregado (LGPD art. 41) e onde o contato dele aparece no
   produto; volume e tráfego de hoje e se já existem metas de latência e disponibilidade;
   ambientes e quem promove deploy; e, quando o módulo `code-style` não foi aplicado e não há ADR
   de padrão próprio, **"nosso padrão ou o seu"**: o padrão de estilo do kit (as regras marcadas
   "módulo `code-style`" no `code.md`: lint de estilo, hook `commit-msg` e piso de cobertura de 80%)
   ou o que o projeto já segue. O do kit entra pelo [`/update`](update.md), com o `code-style`
   escolhido no passo 4 dele: ele reusa os parâmetros e as recusas gravados no `.boilerplate.json` e
   confere a base, o que o instalador rodado de novo à mão não faz.
   Para o próprio, um ADR em `DECISIONS/` diz qual é e onde ele é conferido. O produto (o que é,
   para quem, fluxo principal) **não** é pergunta daqui: é do [`/brainstorm`](brainstorm.md), que
   roda depois deste comando, e também pergunta a stack do app e do banco. Seções de
   produto vazias no brief vão ao relatório como "preencher com o `/brainstorm`", não como lacuna.
   - **Como perguntar:** com a ferramenta interativa de perguntas (no Claude Code, a de múltipla
     escolha, que sempre oferece "Outro"). Sem ela, uma mensagem com as perguntas numeradas.
   - **Cada pergunta traz a sua recomendação:** a opção que você sugere, primeira e marcada como
     recomendada, com a evidência do repositório em que se apoia (caminho de arquivo), ou "sem
     evidência, palpite pelo tipo de projeto". A recomendação é proposta, não valor: só vira
     resposta se o dev a escolher.
   - **Espere as respostas** antes do passo 5: o mapa e os requisitos registram o que o dev
     respondeu, e sem as respostas ficariam com palpite.
   - **Sem ninguém para responder** (`claude -p`, sessão sem dev): pare aqui e diga que o
     `/bootstrap inicial` precisa do dev. Não siga só com lacunas.
   - **Nunca invente um valor.** Lacuna só existe para pergunta **feita** que o dev respondeu não
     saber ou pulou, e cita a pergunta. "O repositório não responde" é motivo para perguntar,
     nunca para registrar lacuna. Célula vazia é honesta; palpite vira premissa de toda demanda
     seguinte.
5. Rode só o que é barato e seguro (`pnpm verify`).
6. **No modo `inicial`, o GitHub** (cada item é ação externa: liste e peça aprovação antes):
   - Rótulos do contrato §3.2: `gh label create <nome> --color <cor> --description <texto>` para os
     que faltam (`gh label list`). O `gate:assisted`:
     `gh label create gate:assisted --color f9a03f --description "Só no modo assistido, com o dev na sessão: o /next não pega"`.
     Só com o módulo `audit` aplicado (`modules` do `.boilerplate.json`), também o `audit:required`:
     `gh label create audit:required --color 1d76db --description "Passa pelo /auditar antes do PR (módulo audit)"`.
   - Proteção da `main`: `gh api repos/{owner}/{repo}/branches/main/protection` para ver o que
     existe. Se o plano permitir (repositório público ou plano pago), exija o check `ci-ok`, PR
     antes do merge e histórico linear. Se a API responder 403, registre em `MAP.md` → "Dívidas
     conhecidas" que a trava é só local.
   - Varredura de segredos e alertas de dependência do GitHub: confira se estão ligados.
   - Reporte privado de vulnerabilidade, que o `SECURITY.md` manda usar:
     `gh api repos/{owner}/{repo}/private-vulnerability-reporting` para ver, `-X PUT` para ligar.
7. Antes de editar qualquer arquivo, entregue um relatório com **Evidências**, **Hipóteses**,
   **Lacunas para o dev** (no modo `inicial`, só as do passo 4, cada uma com a pergunta feita) e
   **Plano de preenchimento** (arquivos que serão alterados). Os domínios de documentação vão numa
   lista à parte, cada um com a tecnologia ou o serviço que o pede, para o dev aprovar um a um.
8. **Pare e espere aprovação.** Para os domínios, ela é a autorização do contrato §2 para mudar o
   `.claude/settings.json`.
9. Aprovado: siga a faixa da demanda (contrato §4), com a pasta em `.sdd/features/` criada antes de
   editar quando a faixa a pede. Depois, atualize `MAP.md` (`PLANEJADO` → `IMPLEMENTADO` com
   caminho, ou correção; linha que descreve um app inteiro vira uma por módulo, como diz "Apps e
   pacotes"), o §6 do contrato se os comandos mudaram, e `knowledge/` só onde o código
   provou que estava errado. Ponha no `allow` só os domínios aprovados, um
   `WebFetch(domain:<host>)` por host, e lembre o dev de abri-los também na rede do ambiente isolado,
   se ele a limita (contrato §3.2, "Onde roda"). No modo `inicial`, também o
   `NON-FUNCTIONAL-REQUIREMENTS.md`, o inventário "Dados pessoais" e o cabeçalho do `.sdd/lgpd/REGISTRO.md` com as respostas da
   entrevista, e só com elas, e o ADR de padrão próprio, se o dev escolheu o dele.
10. No modo `inicial`, termine dizendo o próximo passo. Se o dev escolheu o padrão do kit, é o
    [`/update`](update.md) com o `code-style`, depois que estas mudanças estiverem na `main` (ele
    parte de uma árvore limpa e tem issue e PR próprios), e só então o
    [`/brainstorm`](brainstorm.md). Senão, é direto o `/brainstorm`, que preenche o produto no brief
    e cria as primeiras issues.
