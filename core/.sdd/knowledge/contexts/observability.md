# Observabilidade

Uma funcionalidade não está pronta quando funciona: está pronta quando dá para saber, em produção,
que ela funciona. O logger, o `no-console` e a lista de redação estão em
[`code.md`](code.md) §8; o que nunca pode aparecer num log, em [`security.md`](security.md) §4.

Princípios: **instrumente a demanda que você entrega**, no mesmo PR, não num ticket depois. "Está
quebrado e onde?" se responde sem deploy. Log que ninguém lê e alerta que ninguém atende são
desperdício, e o segundo faz mal.

## §1 Log estruturado

- Registro chave e valor (`code.md` §8), consultável por campo, nunca prosa interpolada.
- Todo log leva o **contexto padrão**: ID de correlação, serviço, ambiente, versão e o
  *identificador* de quem agiu (nunca o dado pessoal dele).
- Níveis com significado:

  | Nível | Para | Alerta |
  |---|---|---|
  | `error` | A operação falhou e alguém precisa saber | sim |
  | `warn` | Degradou, se recuperou ou está perto de um limite | só tendência |
  | `info` | Evento de negócio ou de ciclo de vida relevante | não |
  | `debug` | Diagnóstico, desligado em produção | não |

- **Logue a falha uma vez, na fronteira que a trata.** Logar o mesmo erro em cada camada triplica o
  ruído e esconde a origem.

## §2 Correlação

- O ID de correlação nasce na entrada e **se propaga** por todo salto: chamada interna, mensagem de
  fila, job e requisição de saída.
- Trabalho assíncrono carrega o ID da requisição que o agendou.
- Onde houver tracing, um span envolve cada chamada externa e cada passo interno caro, com o nome da
  dependência como atributo.

## §3 Métricas

Em termos do que o usuário sente.

- **Superfície de requisição (RED):** taxa, proporção de erro e duração em percentil, nunca média.
- **Recursos (USE):** uso, saturação e erros de pools, filas, memória e conexões.
- **Sinais de negócio:** os contadores que mostram um fluxo quebrado antes dos erros (pedidos
  feitos, logins bem-sucedidos, mensagens processadas).
- **Saúde de cada dependência:** latência, erro, timeout, retries e estado do circuit breaker
  ([`resilience.md`](resilience.md) §4).
- **Cardinalidade limitada:** ID de usuário, e-mail ou texto livre nunca viram label de métrica.

## §4 SLI, SLO e alertas

- Cada jornada crítica tem um **SLI** (o que "funcionando" quer dizer, medido) e um **SLO** (a
  meta), no [`NON-FUNCTIONAL-REQUIREMENTS.md`](../../NON-FUNCTIONAL-REQUIREMENTS.md).
- **Alerte no sintoma, não na causa**: quando o usuário é afetado (queima do SLO, erro, latência),
  não a cada pico de CPU.
- Todo alerta diz **o que quebrou, de quem é e o que fazer**. Alerta sem ação é apagado, não
  silenciado.
- Alerta que dispara e é ignorado por rotina é risco de queda: conserte o alerta ou o sistema.

## §5 Diagnóstico

- Cada serviço tem um painel que responde: está de pé, está rápido, está errando, e qual dependência
  é a culpada.
- Caminho quente novo aparece no painel antes de a demanda ser dada como pronta.

## §6 Auditoria

- Evento relevante para segurança ou dinheiro é auditado com quem, o quê, sobre o quê, quando e o
  resultado: autenticação, mudança de permissão, leitura privilegiada, mutação financeira,
  exportação e exclusão de dados.
- Registro de auditoria é **só de acréscimo**, com retenção própria (`security.md` §4), e nunca cai
  em amostragem de log.

## Checklist

- [ ] Caminho de falha novo loga `error` uma vez, com contexto, na fronteira que trata (§1).
- [ ] ID de correlação propagado por tudo o que é novo: chamada, job, mensagem (§2).
- [ ] Chamada externa nova medida (latência, erro) e, onde houver tracing, com span (§2, §3).
- [ ] Caminho quente novo com duração em p95/p99 (§3).
- [ ] Nenhum dado sensível em log, evento ou label de métrica (§3, `security.md` §4).
- [ ] Jornada nova visível ao usuário com SLI declarado (§4).
- [ ] Evento novo de segurança ou dinheiro auditado (§6).
