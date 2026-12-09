# Escalabilidade e desempenho

Como o sistema se comporta quando crescem a carga, o volume de dados e a concorrência. A falha sob
estresse (timeout, retry, degradação) está em [`resilience.md`](resilience.md); a medição, em
[`observability.md`](observability.md). Os números do projeto estão em
[`../../NON-FUNCTIONAL-REQUIREMENTS.md`](../../NON-FUNCTIONAL-REQUIREMENTS.md).

Os módulos aplicados acrescentam a parte da stack deles (plano de consulta do banco, orçamento de
bundle).

## §1 Dimensione antes de construir

- Demanda que toca um caminho quente diz, no `PLAN.md`, a carga e o volume de dados esperados.
  "Funciona com 10 linhas" não é design.
- Pergunte quanto a operação custa com 10 e 100 vezes o volume de hoje. A resposta não pode ser
  "linearmente pior para sempre".
- **Latência é meta em percentil** (p95, p99), nunca média. Meta que não existe no
  `NON-FUNCTIONAL-REQUIREMENTS.md` é pergunta para o dev, nunca estimativa.
- Otimize o que foi medido. Sem otimização especulativa, e sem ignorar a medição.

## §2 Sem estado na instância

- A instância não guarda em memória estado de requisição que outra instância precise: sessão,
  trava, contador, upload em andamento e cache que precisa ser coerente ficam em infraestrutura
  compartilhada.
- Sem depender de roteamento fixo (sticky) sem ADR.
- Cache em memória do processo só onde divergência entre instâncias é aceitável, com o TTL e o
  porquê ao lado.
- Job agendado é seguro rodando em N instâncias (trava com TTL ou guarda idempotente). Nunca
  assuma "só existe uma".

## §3 Acesso a dados

O defeito de escala mais comum é um padrão de consulta, não um algoritmo.

- **Sem N+1.** Carregar uma lista e consultar item a item é defeito: agrupe ou junte. Vale para
  banco, cache e chamada a outro serviço.
- **Toda lista é paginada e limitada.** Nada de "buscar tudo". Cursor (keyset) em vez de offset
  para conjuntos grandes ou profundos.
- **Coluna usada em filtro, ordenação ou junção em escala tem índice**, criado na mesma demanda da
  consulta e conferido no plano de execução do banco, não por intuição.
- Selecione só as colunas necessárias.
- Trabalho em lote é dividido em blocos de tamanho limitado, com progresso que sobrevive a um
  reinício.
- **Transação curta:** nenhuma chamada externa, interação do usuário ou cálculo longo dentro dela.
- Migração que trava tabela grande segue [`release.md`](release.md) §3.

## §4 Cache

Só depois de conhecer o padrão de acesso. Toda entrada de cache responde quatro perguntas; sem
resposta, não faça cache.

| Pergunta | Resposta obrigatória |
|---|---|
| Chave | Formato exato e namespace |
| TTL | Quanto tempo, e por que o dado velho é tolerável |
| Invalidação | Que escrita invalida, e onde isso roda |
| Escopo | Por usuário, por tenant ou global |

- **Dado autorizado nunca em chave sem o escopo de quem pode ler.** Colisão de escopo vaza dado
  (`security.md` §2).
- TTL curto com invalidação explícita, em vez de TTL longo com esperança.
- Chave quente tem proteção contra estouro (single-flight ou expiração com jitter).
- Cache não é fonte de verdade: o sistema funciona, mais lento, com o cache vazio. Teste esse
  caminho.

## §5 Trabalho assíncrono

- O que é lento, pode ser repetido ou não é necessário para a resposta sai do caminho da requisição
  (fila ou job).
- Consumidor de fila é idempotente e aguenta reentrega ([`resilience.md`](resilience.md) §3).
- Fila com concorrência limitada e destino de mensagens mortas (dead-letter).
- Produtor sobrevive a consumidor lento: sem buffer ilimitado em memória.

## §6 Limites de recurso

- Toda chamada externa tem timeout ([`resilience.md`](resilience.md) §1).
- Pool de conexões, threads e workers dimensionado e limitado; esgotamento é observável.
- Payload grande e exportação em stream, nunca o arquivo ou o resultado inteiro em memória.
- Nenhum acumulador sem limite num processo de vida longa.

## §7 Medir

- Caminho quente é instrumentado antes de alguém afirmar que é rápido
  ([`observability.md`](observability.md) §3).
- Teste de carga quando a demanda muda um caminho quente, um modelo de dados em escala ou um job em
  lote, contra a meta, no percentil da meta, com volume realista. Benchmark em tabela vazia não
  prova nada.
- O número medido vai para o `RECORD.md`, nunca "pareceu rápido".

## Checklist

- [ ] Carga e volume do caminho tocado declarados no plano (§1).
- [ ] Nenhum estado de requisição na memória da instância; job seguro em N instâncias (§2).
- [ ] Nenhum N+1 novo; toda lista nova paginada e limitada (§3).
- [ ] Consulta nova com índice, conferido no plano de execução (§3).
- [ ] Cache novo com chave, TTL, invalidação e escopo declarados (§4).
- [ ] Trabalho lento fora da requisição, com concorrência limitada (§5).
- [ ] Caminho quente instrumentado e número medido no `RECORD.md` (§7).
