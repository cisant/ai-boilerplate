# ADR-{{DATE}}-adocao-do-boilerplate: o projeto parte do boilerplate {{BOILERPLATE_VERSION}}

**Escopo:** o repositório inteiro.

## O que foi decidido

O projeto adota o núcleo do boilerplate na versão `{{BOILERPLATE_VERSION}}`, com os módulos
`{{MODULES}}`. Os padrões, portões e contratos copiados valem como decisões deste projeto. Mudar
um deles é decisão nova, registrada em ADR próprio.

## Que problema resolve

Cada projeto redescobria e reescrevia os mesmos padrões (lint, CI de segurança, hooks, processo de
demanda, revisão independente), com lacunas diferentes em cada um. Partir de uma base testada
elimina essa variação e deixa claro o que é padrão e o que é decisão local.

## Decisões herdadas que pedem atenção

- **Revisão por IA no CI fica desligada** (`.github/workflows/ai-review.yml`, variável
  `AI_REVIEW_ENABLED`). O job põe conteúdo de PR, que é entrada não confiável, diante de um agente
  com permissão de comentar e um segredo OAuth. Ligar é decisão deste projeto, com ADR próprio que
  aceite o risco. A revisão independente local (`/review`) vale desde o primeiro dia.
- **O loop `/next` faz squash merge** quando `ci-ok` está verde, a `main` exige `ci-ok` no GitHub
  e a issue não tem `gate:human` nem `gate:assisted`. O `gh pr merge` roda sem pedir confirmação em
  `.claude/settings.json`; o hook `guard.mjs` pede quando o merge não está travado no SHA que
  `next-check.mjs merge` conferiu, ou quando a conferência recusa. Um projeto
  que prefira merge sempre humano devolve `gh pr merge` para `ask`, muda o passo "Merge" do
  `/next` e registra aqui. Sem proteção de branch, o merge só existe com o opt-in do brief, no
  caminho conferido do ADR [`merge sem proteção de branch`](ADR-{{DATE}}-merge-sem-protecao-de-branch.md).
- **Commits:** tipo e escopo em inglês, descrição em pt-BR, rodapé `Refs:`.
- **Dependências:** versões exatas, release com pelo menos 7 dias (`minimumReleaseAge`), scripts
  de instalação bloqueados (`allowBuilds`).

## Alternativas consideradas

- **Começar do zero e copiar trechos de projetos anteriores:** rejeitada, foi o que gerou as
  lacunas que o boilerplate fecha.

## Consequências

- Atualizações do boilerplate entram por PR comparando a versão `{{BOILERPLATE_VERSION}}` com a
  nova (`CHANGELOG.md` do boilerplate).
- O que este projeto mudar nos arquivos copiados passa a ser dele; registre o motivo aqui ou em
  ADR próprio.

## Referências

- `.sdd/MAP.md`, seção "Ferramental e portões".
