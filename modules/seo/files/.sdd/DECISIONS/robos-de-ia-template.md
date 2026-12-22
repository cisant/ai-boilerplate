# ADR-aaaa-mm-dd-robos-de-ia: `<que robôs de IA leem o site>`

> Molde. Copie para `ADR-<AAAA-MM-DD>-robos-de-ia.md` nesta pasta, preencha com o dev e apague esta
> citação. A escolha é de negócio: o agente monta a tabela e pergunta, não decide.

**Escopo:** `robots.txt`, as regras de robô do firewall ou da CDN e o `llms.txt` de `<site>`.

## O que foi decidido

Os nomes mudam: confira cada um na documentação do dono antes de preencher.

| Grupo | Robôs | O que se perde ao bloquear | Decisão |
|---|---|---|---|
| **Treino** de modelos | `GPTBot` (OpenAI), `ClaudeBot` (Anthropic), `Applebot-Extended` (Apple), `CCBot` (Common Crawl), `Meta-ExternalAgent` (Meta, que também o usa para indexar) | O conteúdo novo fica fora do treino. Os donos não ligam este bloqueio à presença na busca deles, salvo o da Meta | `<liberar ou bloquear>` |
| **Treino e respostas do Gemini** | `Google-Extended` (Google) | O conteúdo sai do treino e das respostas com fonte do Gemini. Não muda a presença nem a posição na busca do Google | `<liberar ou bloquear>` |
| **Busca com citação** | `OAI-SearchBot` (ChatGPT), `Claude-SearchBot` (Claude), `PerplexityBot` (Perplexity) | O site sai das respostas do assistente, ou aparece menos nelas, com o link | `<liberar ou bloquear>` |
| **Visita pedida por uma pessoa** | `ChatGPT-User`, `Claude-User`, `Perplexity-User` | O assistente não abre a página quando alguém pede. `ChatGPT-User` e `Perplexity-User` podem ignorar o `robots.txt`: bloqueio de verdade é no firewall | `<liberar ou bloquear>` |

`Google-Extended` e `Applebot-Extended` não são robôs que visitam o site: são nomes que só o
`robots.txt` usa. Eles não aparecem no log, e o firewall não os vê.

**Respostas de IA dentro da busca** (AI Overviews e AI Mode do Google, Copilot do Bing) usam o índice
do próprio buscador. Bloquear `Googlebot` ou `Bingbot` tira o site da busca inteira; o controle é
outro: no Google, a opção do Search Console para o site ou `nosnippet` por página; no Bing,
`noarchive` ou `nocache` por página. Decisão: `<deixar como está ou restringir, e onde>`.

## Que problema resolve

`<o que o site quer: ser citado e receber visita, proteger conteúdo pago ou licenciado, custo de
tráfego de robô>`

## Alternativas consideradas

- **Bloquear todos:** `<rejeitada ou não, por quê>`. Tira o site também das respostas com link.
- **Liberar todos:** `<rejeitada ou não, por quê>`
- **Liberar busca e visita, bloquear treino:** `<rejeitada ou não, por quê>`

## Por que esta

## Consequências

- O `robots.txt` é um pedido: robô que não o respeita só para no firewall. Conteúdo que não pode ser
  lido fica atrás de login (`security.md` §2).
- O que já foi coletado antes do bloqueio não volta.
- Robô novo não está na lista. Rever em `<data ou evento>`.

## Referências

- OpenAI: <https://developers.openai.com/api/docs/bots>
- Anthropic: <https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler>
- Perplexity: <https://docs.perplexity.ai/guides/bots>
- Google: <https://developers.google.com/search/docs/fundamentals/gen-ai-controls>
- Apple: <https://support.apple.com/en-us/119829>
- Common Crawl: <https://commoncrawl.org/ccbot>
- Meta: <https://developers.facebook.com/docs/sharing/webmasters/web-crawlers>
