# Release e rollback

Como uma mudança chega ao usuário com segurança: feature flags, exposição gradual, migração de
esquema e dados, evolução de contrato e como desfazer. Promover deploy em produção é do dev, ou do
agente com autorização expressa do dev naquele turno; no modo autônomo, nunca (contrato §2).

Princípios: **deploy não é release**, o código sobe antes de o comportamento aparecer quando a
mudança é arriscada ou parcial. **Toda mudança é reversível**; a que não é exige ADR e aprovação
expressa do dev. **Antigo e novo convivem** durante a janela em que os dois estão no ar, e essa
janela sempre existe: **expanda antes de contrair**.

## §1 Feature flags

**Use flag** quando a mudança é grande, arriscada, precisa de exposição gradual, precisa ser
desligável em produção ou chega incompleta em várias demandas. **Não use** em mudança trivial: flag
é dívida com custo.

Toda flag declara, ao nascer:

| Campo | Significado |
|---|---|
| Nome | Descreve o comportamento, com namespace |
| Tipo | Release (temporária), kill switch operacional, permissão ou experimento |
| Padrão | O valor seguro, normalmente **desligada** |
| Dono | Quem a remove |
| Validade | Data ou versão até a qual some (só flag de release) |

- **Avalie a flag uma vez, o mais alto possível**, e passe a decisão adiante. Flag lida em vinte
  lugares não se testa.
- **Os dois ramos funcionam** e os dois têm teste.
- **Flag não é permissão.** Autorização é decidida no servidor (`security.md` §2); flag esconde
  interface, não protege dado.
- Rollout completo: remova a flag e o ramo morto. Flag de release vencida vai para `MAP.md` →
  "Dívidas conhecidas".

## §2 Exposição gradual

- Mudança arriscada sai aos poucos (interno, pequena porcentagem, todos), com **janela de
  observação** definida em cada passo.
- Antes de começar, o plano diz o **critério de aborto**: que métrica, em que limiar, dispara o
  rollback ([`observability.md`](observability.md) §4).
- O kill switch é testado antes de ser preciso, não durante o incidente.

## §3 Migração de esquema e dados: expandir e contrair

1. **Expandir:** a coluna, tabela ou campo novo entra **anulável ou com padrão**. Deploy. O código
   antigo segue funcionando.
2. **Preencher (backfill):** em lotes limitados, que podem recomeçar e são idempotentes, fora do
   caminho da requisição ([`scalability.md`](scalability.md) §3).
3. **Migrar leitura e escrita:** o código novo escreve nos dois (ou lê o novo com fallback para o
   antigo) até o dado estar completo. Deploy.
4. **Contrair:** remova o campo antigo e o código de compatibilidade **numa release posterior**,
   quando nada mais o lê.

- Migração só para frente e idempotente: rodar de novo é seguro.
- **Nenhum passo destrutivo na mesma release do código que para de usar o campo.** Apagar coluna é
  sempre release própria, depois.
- Migração longa ou que trava tabela grande tem estratégia que não bloqueia escrita, conferida com
  volume de produção, não com a tabela de desenvolvimento.
- Migração irreversível exige backup com restauração já testada
  ([`../playbooks/teste-de-restauracao.md`](../playbooks/teste-de-restauracao.md)) e ADR antes de
  rodar. Rodar uma destrutiva em ambiente compartilhado é ação de alto risco (contrato §2).
- Correção de dados segue o playbook do projeto ([`../playbooks/README.md`](../playbooks/README.md)),
  revisada como código, nunca improvisada por incidente.

## §4 Evolução de contrato

- **Mudança aditiva é segura**: campo opcional novo, rota nova, tipo de evento novo.
- **Mudança que quebra** (remover ou renomear campo, estreitar tipo, mudar semântica ou status)
  exige versão ou caminho paralelo, consumidores migrados antes, ADR, e o `knowledge/` atualizado
  no mesmo PR.
- **Provedor antes do consumidor** ao introduzir; **consumidor antes da remoção** ao descontinuar.
- O tipo do consumidor espelha o contrato do provedor: gerado do schema quando houver pipeline, ou
  espelhado à mão com a fonte citada num comentário no ponto de integração. Um teste de contrato
  por acordo entre provedor e consumidor.
- Descontinuação tem data anunciada e é observável (log ou métrica no caminho antigo), para provar
  que ninguém usa antes de remover.

## §5 Rollback

- **Antes do merge:** a branch da demanda é só da demanda; desfazer é um commit novo nela (ou
  descartar a branch). Reescrever histórico já publicado é proibido (contrato §2).
- **Depois do merge:** PR de revert (`git revert <sha do merge>`), nunca push forçado na `main`.
  O revert desfaz também o que a demanda mudou em `knowledge/` e `MAP.md`.
- **Comportamento em produção:** o primeiro recurso é desligar a flag; o revert vem depois, com
  calma.
- Migração já aplicada não se desfaz com revert de código: a reversão dela é o passo 4 adiado do §3,
  ou uma migração nova para frente.
- O `RECORD.md` da demanda revertida diz o que foi revertido e por quê.

## Checklist

- [ ] Mudança arriscada atrás de flag, ou o risco de sair sem flag declarado no plano (§1).
- [ ] Flag nova com dono e validade; os dois ramos com teste (§1).
- [ ] Mudança arriscada com passos de exposição e critério de aborto (§2).
- [ ] Migração em expandir e contrair; nenhum passo destrutivo nesta release (§3).
- [ ] Backfill em lotes, idempotente e fora da requisição (§3).
- [ ] Contrato mudado de forma aditiva, ou consumidores migrados antes, com ADR (§4).
- [ ] Caminho de rollback conhecido (§5).
