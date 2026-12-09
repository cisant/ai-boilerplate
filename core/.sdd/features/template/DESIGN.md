# `<slug>`: design

> Escrito e aprovado pelo dev **antes** de o `PLAN.md` ser executado. O design explica **como**; a
> decisão que sobrevive à demanda vira um [ADR](DECISIONS/ADR-template.md).

## Quando este documento é obrigatório

Quando a demanda:

- cria um módulo, serviço, pacote ou fronteira, ou muda um de lugar;
- muda um contrato consumido por outro módulo, app ou time;
- cria um modelo de dados persistido, ou muda o formato de um existente;
- adiciona uma dependência externa ou um protocolo de integração novo;
- muda autenticação, autorização ou o caminho de um dado pessoal;
- decide algo sobre uma pessoa sem intervenção humana (LGPD art. 20; exige também o RIPD de
  [`.sdd/lgpd/`](../../lgpd/README.md));
- tem meta do [`NON-FUNCTIONAL-REQUIREMENTS.md`](../../NON-FUNCTIONAL-REQUIREMENTS.md) que o design
  atual não atende de forma óbvia;
- é difícil de reverter (migração com perda, remoção de contrato, aprisionamento a fornecedor);
- é grande o bastante para que um começo errado saia caro.

Nenhum se aplica: apague este arquivo. A seção "Design" do `PLAN.md` basta, e design doc para
demanda pequena é teatro.

**Gatilho que exigiu este documento:** `<qual da lista acima>`

## 1. Problema e restrições

O que quebra hoje, para quem, e por que agora. Restrições fixas: prazo, plataforma, contratos
existentes, custo.

**Objetivos:**

**Fora do escopo** (não resolvido aqui, para o escopo não escorregar):

## 2. Metas em número

Números, não adjetivos. A base está no
[`NON-FUNCTIONAL-REQUIREMENTS.md`](../../NON-FUNCTIONAL-REQUIREMENTS.md); meta que não está lá é
pergunta para o dev.

| Requisito | Meta | Fonte |
|---|---|---|
| Latência (p95/p99) |  |  |
| Vazão e volume |  |  |
| Disponibilidade |  |  |
| Retenção e classe do dado |  |  |

**Construído para:** `<a escala assumida, e quando ela deixa de valer>`

## 3. Opções

Pelo menos duas. Documento com uma opção só é decisão disfarçada.

| Opção | A favor | Contra | Reversível? |
|---|---|---|---|
| **`<escolhida>`** |  |  |  |
| `<opção B>` |  |  |  |

**O que decidiu:**

## 4. Design

Componentes, responsabilidades, fronteiras e fluxo de dados. Diagrama vale mais que parágrafo.

```
<diagrama: módulos, sistemas externos, fluxos, protocolos>
```

| Componente | É dono de | Não é dono de |
|---|---|---|

**Contratos em cada fronteira** (formato, direção, semântica de erro, dono). Provedor antes do
consumidor ([`release.md`](../../knowledge/contexts/release.md) §4):

| Fronteira | Contrato | Provedor | Consumidor |
|---|---|---|---|

## 5. Dados

- **Modelo:** entidades novas ou alteradas, chaves, relações.
- **Dono:** um módulo por registro. Dois módulos escrevendo o mesmo registro é defeito de design.
- **Classe e retenção:** [`security.md`](../../knowledge/contexts/security.md) §4, e a linha nova no
  inventário do `MAP.md`.
- **Migração:** expandir, preencher, migrar, contrair
  ([`release.md`](../../knowledge/contexts/release.md) §3).
- **Padrões de acesso e índices:** [`scalability.md`](../../knowledge/contexts/scalability.md) §3.

## 6. Comportamento na falha

Uma linha por dependência que o design adiciona ou usa
([`resilience.md`](../../knowledge/contexts/resilience.md)).

| Dependência | Timeout | Retry (é seguro?) | Quando cai | Efeito no usuário |
|---|---|---|---|---|

**Falha no meio:** compensação, job durável ou inconsistência aceita.

## 7. Segurança

As ameaças novas desta superfície. Se a milestone tem threat model
([`threat-models/`](../../threat-models/README.md)), acrescente-as lá e cite aqui.

- **Autenticação e autorização:** como identidade e permissão são conferidas nesta superfície.
- **Segredos novos:**
- **Dependências novas:** justificativa (`code.md` §11).

## 8. Operação

- **Como saber que funciona:** SLI, métrica, painel
  ([`observability.md`](../../knowledge/contexts/observability.md)).
- **Logs, métricas e traces novos:**
- **Alertas:** sintoma, limiar, dono, ação.
- **Eventos auditados:**

## 9. Exposição e reversão

- **Feature flag:** nome, tipo, padrão, dono, validade; ou "não", com o porquê
  ([`release.md`](../../knowledge/contexts/release.md) §1).
- **Passos de exposição e critério de aborto:**
- **Caminho de rollback e duração esperada:**
- **Passos irreversíveis:** exigem ADR e aprovação expressa do dev.

## 10. Impacto no que existe

- **Contratos alterados:** aditivo, ou que quebra (consumidores migram antes).
- **Consumidores a atualizar:**
- **Docs a atualizar:** `MAP.md`, `knowledge/`, `NON-FUNCTIONAL-REQUIREMENTS.md`.
- **Dívida aceita de propósito:** vai para `MAP.md` → "Dívidas conhecidas".

## 11. Riscos e perguntas abertas

"Não sabemos" é resposta aceitável; "não pensamos nisso" não é.

| Risco ou pergunta | Impacto | Quem responde | Mitigação |
|---|---|---|---|

## Aprovação

- [ ] Metas em número.
- [ ] Pelo menos duas opções.
- [ ] Comportamento na falha definido para cada dependência.
- [ ] Ameaças da superfície nova registradas.
- [ ] Caminho de rollback definido.
- [ ] **Aprovado pelo dev** antes da execução.
- [ ] ADR aberto para a decisão.

Se a implementação divergir deste documento, atualize-o ou abra um ADR novo: o design não pode
virar ficção em silêncio.
