# Requisitos não funcionais

> Mantido por pessoas, como o brief. As metas em número que o sistema precisa cumprir, lidas antes
> de desenhar algo num caminho quente ([`features/template/DESIGN.md`](features/template/DESIGN.md))
> e usadas como régua ao verificar uma demanda
> ([`knowledge/contexts/scalability.md`](knowledge/contexts/scalability.md)).
>
> **Adjetivo não é requisito.** "Rápido", "escalável" e "alta disponibilidade" não dizem nada: cada
> linha é um número com unidade. Célula vazia é pergunta para o dev, nunca estimativa do agente
> (contrato §8).

## Desempenho

Latência sempre em percentil, nunca média.

| Superfície | Métrica | Meta | Medida onde |
|---|---|---|---|
| API, leitura | p95 |  |  |
| API, escrita | p99 |  |  |
| Job em lote | vazão |  |  |
| Primeira carga da interface |  |  |  |

## Carga e volume

| Dimensão | Hoje | Projeção (horizonte) |
|---|---|---|
| Requisições (média e pico) |  |  |
| Usuários ou sessões simultâneas |  |  |
| Maior tabela ou coleção |  |  |
| Crescimento |  |  |
| Relação pico e média, e quando o pico acontece |  |  |

Um design diz para quais destes números foi construído, para quem vier depois saber quando ele
deixa de valer.

## Disponibilidade e recuperação

| Requisito | Meta |
|---|---|
| Disponibilidade por jornada crítica |  |
| Janela de manutenção planejada |  |
| **RPO** (perda máxima de dados aceitável) |  |
| **RTO** (tempo máximo fora do ar aceitável) |  |
| Frequência de backup |  |
| Última restauração testada: data, RTO e RPO medidos |  |
| Próxima restauração testada |  |

Backup que nunca foi restaurado não é backup. O teste segue o playbook
[`teste-de-restauracao.md`](knowledge/playbooks/teste-de-restauracao.md), que atualiza estas linhas.

## SLI e SLO

Uma linha por jornada crítica. Os alertas saem daqui, não são inventados à parte
([`knowledge/contexts/observability.md`](knowledge/contexts/observability.md) §4).

| Jornada | SLI (o que "funcionando" quer dizer, medido) | SLO | Orçamento de erro |
|---|---|---|---|

## Limites

| Limite | Valor | Aplicado onde |
|---|---|---|
| Tamanho máximo de requisição |  |  |
| Tamanho máximo de página |  |  |
| Rate limit (por identidade e por origem) |  |  |
| Upload: tamanho máximo e tipos aceitos |  |  |
| Timeout por dependência |  |  |
| Concorrência de jobs e filas |  |  |{{MODULE_LIMIT_ROWS}}

## Retenção

Por classe de dado (`security.md` §4). O mecanismo que aplica cada linha precisa existir.

| Dado | Classe | Retenção | Aplicada por |
|---|---|---|---|
| Logs | interno |  |  |
| Registros de auditoria | interno |  |  |
| Backups | herda |  |  |{{MODULE_RETENTION_ROWS}}

## Compatibilidade

| Requisito | Valor |
|---|---|
| Navegadores, clientes e versões de sistema suportados |  |
| Meta de acessibilidade |  |
| Idiomas, locais e fusos |  |
| Comportamento offline ou com rede ruim |  |

## Segurança e conformidade

| Requisito | Valor |
|---|---|
| Regulação aplicável (LGPD e outras) |  |
| Autenticação (MFA, duração de token e sessão) |  |
| Auditoria |  |
| Prazo para corrigir vulnerabilidade, por severidade |  |

## Custo

| Dimensão (infra, chamadas a terceiros, armazenamento) | Limite |
|---|---|{{MODULE_COST_ROWS}}

## Lacunas conhecidas

Metas que o sistema **não** cumpre hoje: requisito, valor real, impacto e o que falta. Esconder uma
lacuna aqui é garantir que ela apareça em produção.
