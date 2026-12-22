# Playbook: lançamento de site público

**Gatilho.** Vai pôr um site público no ar, trocar o domínio ou a estrutura de URLs dele, ou uma
página sumiu da busca.

As regras estão em [`seo.md`](../contexts/seo.md). Aqui fica a ordem, e o que só se confere com o
site no ar.

## Quem roda

O agente prepara o código e faz as leituras (`curl`). Domínio, DNS, variável de ambiente e deploy de
produção seguem o contrato §2. As contas do Search Console e do Bing Webmaster Tools são de uma
pessoa: o agente diz o passo e espera.

## Dados deste projeto

Preencha na primeira execução e mantenha atualizado.

| Dado | Valor |
|---|---|
| Host de produção (com ou sem `www`) |  |
| Hosts que redirecionam para ele |  |
| Hosts de preview e staging |  |
| Variável que diz o ambiente do deploy |  |
| Uma URL por tipo de página (home, listagem, detalhe) |  |
| Quem tem acesso ao Search Console e ao Bing Webmaster Tools |  |

## Antes do deploy

1. **Política de robôs de IA:** o ADR existe em `DECISIONS/`, e o `robots.txt` diz o mesmo que ele
   (`seo.md` §5). Falta o ADR: pergunte ao dev, com o molde.
2. **Validação do `seo.md` §7** verde em uma página de cada tipo, com o build de produção.
3. **O site substitui outro?** Liste as URLs antigas (sitemap antigo, Search Console, log) e mapeie
   cada uma para a nova com redirecionamento permanente. O que não tem equivalente responde 404 ou
   410, não vai para a home. Guarde a lista: ela é o roteiro do passo 6.

## Com o site no ar

Rode contra o host de produção logo depois do deploy, e de novo depois de mudar domínio, CDN ou
variável de ambiente. O teste do repositório não vê a variável errada em produção; só isto vê.

4. **Produção é indexável.** Em uma URL de cada tipo:
   - `curl -sS -D - https://<host>/<caminho>`: 200, sem `X-Robots-Tag: noindex` e sem meta
     `robots` com `noindex`; a canônica é a própria URL, no host de produção; título, `<h1>` e texto
     principal estão no HTML.
   - `curl -sS https://<host>/robots.txt`: sem `Disallow: /` para `*`, com a linha `Sitemap:` de
     produção.
   - `curl -sS https://<host>/sitemap.xml`: 200, só URLs do host de produção.

   Falhou: é incidente do lançamento. Corrija antes de seguir; quanto mais tempo no ar, mais páginas
   saem do índice.
5. **Preview e staging não são:** `curl -sS -D - -o /dev/null https://<host de preview>/` mostra
   `X-Robots-Tag: noindex` ou pede login.
6. **Um endereço só:** `curl -sS -o /dev/null -w '%{http_code} %{redirect_url}\n' <url>` com `http://`,
   com o outro host e com cada URL antiga do passo 3. Cada uma responde 301 ou 308 direto para a
   final. Uma URL inventada responde 404.
7. **Os robôs liberados passam pelo firewall:** repita o `curl` do passo 4 com
   `-A 'OAI-SearchBot'` e com os outros que o ADR libera. 403 ou página de desafio é regra da CDN.
   200 aqui não garante o robô real, que a CDN reconhece também pelo IP: confira no log depois.
8. **Dados estruturados e compartilhamento:** uma URL de cada tipo no
   [Rich Results Test](https://search.google.com/test/rich-results), sem erro, e o link colado numa
   conversa mostra título, descrição e imagem.

## Nos buscadores (uma pessoa)

9. **Google Search Console:** verifique o domínio por DNS, envie o sitemap e peça a indexação da
   home. "Inspeção de URL" mostra o que o Google leu.
10. **Bing Webmaster Tools:** dá para importar do Search Console. Envie o sitemap. O índice do Bing
    também alimenta o Copilot.
11. **IndexNow, opcional:** avisa o Bing e outros buscadores participantes, entre os quais o Google
    não está, quando uma URL muda. Vale em site que publica muito. A chave é um arquivo público na
    raiz, não um segredo.

## Depois

12. **Em uma semana e em um mês:** no Search Console, o relatório de páginas (indexadas, excluídas
    por `noindex`, soft 404, redirecionamento) e o de Core Web Vitals, que precisa de semanas de
    visita real. Compare com a meta de `NON-FUNCTIONAL-REQUIREMENTS.md`.
13. **Visitas de assistentes** aparecem no analytics do projeto, se ele tem um (`seo.md` §5).

## Uma página sumiu da busca

Confira nesta ordem, na URL de produção: `noindex` (header e meta), `robots.txt`, código de
resposta, canônica apontando para outra, conteúdo ausente no HTML. Depois, "Inspeção de URL" no
Search Console. Corrigida a causa, uma pessoa pede a indexação de novo; a volta leva de dias a
semanas.

## Registro

- O `RECORD.md` da demanda guarda a saída dos passos 4 a 7, com a data.
- Passo que estava errado aqui é corrigido neste playbook no mesmo PR.
