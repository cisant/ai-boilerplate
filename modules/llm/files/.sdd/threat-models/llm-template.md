# Threat model M`<n>` · `<nome da milestone>` · feature com modelo de linguagem

> Use no lugar do [`template.md`](template.md) quando a milestone traz uma feature que chama um
> modelo. As seções de ativos, atores e fechamento são as do molde geral; aqui ficam as fronteiras e
> as ameaças próprias de LLM ([`llm.md`](../knowledge/contexts/llm.md)). Linha que não se aplica fica
> com "não se aplica" e o porquê, nunca apagada.

## A feature

| Pergunta | Resposta |
|---|---|
| O que o modelo faz e para quem |  |
| Provedor, modelo e versão fixa (ADR) |  |
| Que conteúdo de fora o modelo lê (documento, web, e-mail, saída de tool) |  |
| Que tools ele chama, e quais são destrutivas ou externas |  |
| Que dado pessoal entra no prompt (`security.md` §4) |  |
| Onde a saída vai parar (tela, banco, outra chamada, e-mail) |  |
| Decide algo sobre uma pessoa? (RIPD, art. 20) |  |

## Ativos

| Ativo | Por que importa |
|---|---|

## Atores

Além dos do molde geral: o autor de qualquer conteúdo que o modelo lê (documento, página, e-mail),
que escreve instruções para o modelo sem nunca falar com o produto.

## Fronteiras de confiança

| Fronteira | O que atravessa | Controle |
|---|---|---|
| Usuário → prompt | Texto do usuário | Tamanho máximo, rate limit por `userId` (por minuto e por dia), orçamento (`llm.md` §5) |
| Conteúdo de fora → prompt | Documento, página, saída de tool | Tratado como dado; roteiro de injeção no eval (§1, §6) |
| Saída do modelo → aplicação | Texto, JSON, argumentos de tool | Zod, escape, autorização (§2, §3) |
| Aplicação → provedor | Prompt com dado pessoal | ADR de terceiro, projeção mínima (§4) |

## Ameaças e mitigações

Uma linha por ameaça que se aplica, com a issue que mitiga e o teste ou eval que prova.

| # | Ameaça (OWASP LLM) | Nesta feature | Mitigação | Issue |
|---|---|---|---|---|
| L1 | Injeção de prompt, direta e indireta |  |  |  |
| L2 | Vazamento de dado sensível (prompt, resposta, log, cache) |  |  |  |
| L3 | Cadeia de suprimentos (modelo, provedor, SDK) |  |  |  |
| L4 | Envenenamento de dado (fonte de RAG, exemplos, ajuste) |  |  |  |
| L5 | Saída tratada sem validação (HTML, SQL, shell, URL) |  |  |  |
| L6 | Agência excessiva (tool com escopo amplo, ação sem confirmação) |  |  |  |
| L7 | Vazamento do prompt de sistema |  |  |  |
| L8 | Fraqueza de embeddings e busca vetorial (acesso entre usuários) |  |  |  |
| L9 | Desinformação (resposta errada tomada como fato) |  |  |  |
| L10 | Consumo sem limite (custo, negação de serviço) |  |  |  |
| L11 | Uso fora do propósito (a feature usada como chat genérico; fora do OWASP, mas custo e promessa do produto) |  |  |  |

## Pontos em aberto

Numerados. Cada um vira pergunta para o dev ou issue.

## Fechamento

| # | Atendida? | Evidência (teste, eval, check, arquivo) |
|---|---|---|
