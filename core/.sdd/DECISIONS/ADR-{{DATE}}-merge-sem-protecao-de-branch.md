# ADR-{{DATE}}-merge-sem-protecao-de-branch: o `/next` faz merge sem proteção de branch só por opt-in, conferido por script e hook

**Escopo:** o passo "Merge" do `/next`, `.claude/scripts/next-check.mjs` e `.claude/hooks/guard.mjs`.

Refina a decisão herdada do [ADR de adoção do boilerplate](ADR-{{DATE}}-adocao-do-boilerplate.md)
("O loop `/next` faz squash merge quando [...] a `main` exige `ci-ok` no GitHub"): aquele continua
sendo o padrão; este abre uma exceção que só uma pessoa liga.

## O que foi decidido

- **Padrão inalterado.** Sem proteção da `main` (ou ruleset) exigindo `ci-ok`, o `/next` não faz
  merge: a issue para em `status:awaiting-approval` com o PR aberto.
- **Opt-in explícito, por pessoa.** A linha `- Merge sem proteção de branch: sim` em "Forma de
  trabalho" do `PROJECT-BRIEF.md`, lida da `main` do GitHub por `next-check.mjs` (como a de
  Aprovadores), nunca de uma cópia local nem de argumento do agente. Sem a linha, com `não` ou com
  duas linhas, vale o padrão.
- **Conferência antes do merge, pelo script** (`next-check.mjs merge <pr>`), lida numa só resposta
  do GitHub para o head do PR:
  - o check `ci-ok` como check run com conclusão `success` no SHA exato do head;
  - nenhum check falhando ou pendente nesse SHA (check pulado por guarda de bootstrap conta como
    passado);
  - nenhum `gate:human` nem `gate:assisted` no PR nem na issue;
  - o PR aberto, fora de rascunho, para a `main`, fechando exatamente uma issue deste repositório;
  - essa issue com o último `status:ready` posto por um aprovador do brief e sem edição depois.
- **Merge travado no SHA conferido:** `gh pr merge <pr> --squash --delete-branch
  --match-head-commit <sha>`. Um push depois da conferência muda o head, e o GitHub recusa o merge.
- **O hook aceita só esse formato.** `guard.mjs` reconhece um único `gh pr merge` com número do PR,
  `--squash`, `--match-head-commit` com SHA completo e no máximo `--delete-branch`, e roda
  `next-check.mjs merge <pr> <sha>`. Só com a conferência verde para aquele SHA ele deixa o merge
  passar sem perguntar. Qualquer outro formato, ou a conferência recusada, pede confirmação como
  antes. `--admin` continua bloqueado.

## Que problema resolve

No GitHub Free, repositório privado não tem proteção de branch nem ruleset. O `next-check.mjs
protection` recusava sempre, o hook pedia confirmação em todo merge, e o `/next` nunca fazia merge,
nem de issue aprovada com a CI verde. O loop autônomo parava em cada PR esperando uma pessoa, o que
anula o modo autônomo para esses projetos.

## Alternativas consideradas

- **Manter a recusa:** rejeitada como única opção, porque deixa o modo autônomo sem o passo de merge
  em todo repositório privado no plano gratuito. Continua sendo o padrão.
- **Tornar o repositório público ou pagar um plano com proteção:** é a saída que preserva a
  garantia do GitHub e o boilerplate continua recomendando. Nem sempre é possível (código privado,
  custo), e a decisão é do projeto.
- **Merge sem proteção conferindo só `gh pr checks`:** rejeitada. O agente leria a CI e faria o
  merge em dois passos, com uma janela em que um push novo entraria sem CI; e a conferência ficaria
  no texto do `/next`, sem teste.
- **Liberar pelo hook sem a linha do brief:** rejeitada. Afrouxar um portão é decisão de pessoa,
  registrada onde o agente não decide sozinho.

## Por que esta

A conferência que o GitHub fazia passa para um script testado (`next-check.test.mjs`) que lê o
estado do GitHub e o brief da `main`, e o hook (`guard.test.mjs`) não deixa o merge sair por outro
caminho. `--match-head-commit` fecha a janela entre a conferência e o merge: o GitHub só aceita o
merge do SHA que foi conferido. Quem não liga o opt-in não muda nada.

## Consequências

- **Risco aceito.** Sem o GitHub barrar, a garantia é o script mais o hook. Eles valem só onde o
  hook está ativo: um agente sem o ferramental do Claude Code, ou uma pessoa com o token do agente,
  faz merge vermelho sem que nada impeça. O CI não protege a `main` nesse caso; a proteção volta a
  ser só processo.
- Um defeito no script ou no hook deixa passar o que o GitHub recusaria. Por isso a mudança em
  `.claude/` é portão (`gate:human`) e cada caso novo do merge tem teste.
- Check de outra origem com o nome `ci-ok` não conta como commit status (qualquer um com escrita em
  statuses posta um); conta só como check run, que só um GitHub App cria. Um workflow alterado no
  próprio PR poderia produzir um `ci-ok` falso; mudança em `.github/` é portão e o hook pede
  confirmação antes de editá-lo.
- A API de Checks tem lacuna conhecida com token *fine-grained* (contrato §3.2, "Credenciais"): se
  o `gh` não ler os checks, a conferência recusa e o merge não acontece.
- Ligar o opt-in é editar o brief na `main` por PR revisado. Desligar é apagar a linha ou trocar o
  valor.

## Referências

- `.sdd/EXECUTION-CONTRACT.md` §3.2, "Merge sem proteção, só por opt-in".
- `.sdd/knowledge/contexts/security.md` §7.
- `.claude/commands/next.md`, passos 0 e 12.
- `.claude/scripts/next-check.mjs` (`merge-opt-in`, `merge`) e `.claude/hooks/guard.mjs`.
