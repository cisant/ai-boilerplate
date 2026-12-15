# Resiliência

Como o sistema se comporta quando uma dependência fica lenta, falha ou entrega a mesma coisa duas
vezes. Capacidade sob carga está em [`scalability.md`](scalability.md); detectar a falha, em
[`observability.md`](observability.md).

Princípio: **toda chamada que atravessa um processo vai dar timeout, errar, voltar lixo ou chegar
duas vezes.** Projete para isso. Uma dependência falhando não derruba funcionalidade sem relação com
ela, e falhar rápido é melhor que ficar pendurado.

## §1 Timeout

- **Toda chamada de saída tem timeout explícito**: HTTP, banco, cache, fila, trava, SDK de
  terceiro. "Infinito" por padrão é defeito.
- Orçamento de cima para baixo: o timeout de quem chama é menor que o tempo que sobra para quem o
  chamou, para a cadeia falhar antes da requisição do usuário.
- Timeout de conexão e de leitura separados onde o cliente permite.
- Os valores padrão por tipo de dependência ficam num único módulo de configuração, e o
  [`NON-FUNCTIONAL-REQUIREMENTS.md`](../../NON-FUNCTIONAL-REQUIREMENTS.md) diz o orçamento.

## §2 Retry

- Só em operação **idempotente** ou com chave de idempotência (§3). Repetir uma escrita que não é
  idempotente é como se cobra alguém duas vezes.
- **Backoff exponencial com jitter**, limite de tentativas e limite de tempo total. Intervalo fixo
  vindo de muitos clientes vira avalanche.
- **Não repita** o que nunca vai dar certo: erro de validação, de autorização, não encontrado,
  payload malformado.
- **Retry numa camada só**, e documente qual. Três camadas com três tentativas cada são 27
  chamadas.
- Retry aparece em log e métrica: retry silencioso esconde queda.

## §3 Idempotência

- Operação que cria, cobra ou muda estado visível fora do sistema é segura se executada duas vezes:
  chave natural, restrição de unicidade ou **chave de idempotência** enviada por quem chama e
  guardada com o resultado.
- Consumidor de fila assume entrega **pelo menos uma vez**: deduplica pelo ID da mensagem ou tem
  efeito naturalmente idempotente. Nunca assuma "exatamente uma vez".
- Webhook recebido: confere a assinatura, deduplica pelo ID do evento e responde rápido; o
  processamento é assíncrono.

## §4 Isolamento

- Dependência que continua falhando é **curto-circuitada** por um tempo (circuit breaker), em vez
  de consumir o timeout de cada requisição.
- Caminho crítico com pool ou limite de concorrência próprio por dependência (bulkhead): uma
  dependência lenta não esgota a capacidade compartilhada.
- A saúde de cada dependência é sinal medido, não inferido de reclamação de usuário.

## §5 Degradação

Para cada dependência que a demanda adiciona, o plano diz o que acontece quando ela cai:

| Estratégia | Quando |
|---|---|
| Servir cache antigo | O frescor é negociável |
| Valor padrão ou vazio | A funcionalidade é acessória e a página precisa funcionar |
| Enfileirar para depois | A escrita pode ser eventual |
| Falha explícita ao usuário | Corretude importa mais que disponibilidade (dinheiro, permissão) |

- Fallback é **visível**: logado e medido, nunca um vazio silencioso que parece dado real.
- **Nunca degrade para um caminho inseguro**: falha de autenticação ou permissão nega
  (`security.md` §2).

## §6 Falha parcial e concorrência

- Operação em vários passos que pode falhar no meio tem recuperação declarada: ação compensatória,
  job durável que repete até completar, ou janela de inconsistência aceita por escrito.
- **Escritas que precisam acontecer juntas vão numa transação.** O teste força a falha depois da
  primeira escrita e confere que nada ficou. Invariante de negócio (pagar uma vez, um cupom por
  pessoa) tem também a restrição no banco quando der (chave única), porque ela segura mesmo quando
  o código erra.
- Escrever em dois sistemas não é atômico. Se os dois precisam mudar, use outbox ou job durável para
  repetir o segundo.
- Escritores concorrentes no mesmo registro usam trava otimista (versão) ou trava com escopo.
  "Última escrita vence" é decisão, não padrão.
- Trava distribuída sempre com TTL e segura se quem a segura morrer. Nunca segure trava durante
  chamada externa.

## §7 Ciclo de vida do processo

- **Health check** separa vivo (liveness) de pronto (readiness). Pronto reflete as dependências
  críticas; vivo não, ou a plataforma reinicia em loop uma instância saudável durante a queda de
  uma dependência.
- **Desligamento gracioso**: para de aceitar trabalho, termina o que está em andamento até um
  limite, libera travas e conexões, e sai.
- A inicialização não assume que toda dependência já está de pé.

## Checklist

- [ ] Toda chamada de saída nova tem timeout dentro do orçamento de quem chama (§1).
- [ ] Retry só em operação idempotente, com backoff, jitter e limites, numa camada só (§2).
- [ ] Escrita ou consumidor novo idempotente; reentrega segura (§3).
- [ ] Comportamento com cada dependência nova fora do ar declarado e implementado (§5).
- [ ] Fallback logado e medido, nunca silencioso; falha de permissão nega (§5).
- [ ] Escritas que andam juntas numa transação, com teste que falha no meio; invariante de negócio
      com restrição no banco quando der (§6).
- [ ] Caminho de falha coberto por teste, não só o caminho feliz (`code.md` §9).
