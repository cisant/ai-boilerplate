# SEO e GEO

O que faz uma página pública ser achada: por buscador (SEO) e por assistente de IA que responde
citando fontes (GEO). Quase todo erro daqui é silencioso: a página abre, os testes passam e o site
só não aparece. Por isso o que conta é a resposta que o servidor entrega, não o código (§7).

**Página indexável** é a que deve aparecer na busca. Área logada, resultado de busca interna,
carrinho e página de agradecimento não são: levam `noindex`. `noindex` e `robots.txt` não protegem
nada; o que não é público exige login (`security.md` §2).

Este módulo acompanha o `web`: semântica, título, texto alternativo e layout já estão no
`accessibility.md`, e aqui fica só o que a busca acrescenta. O que é de um framework fica na seção
dele, no fim.

## §1 Rastreio e indexação

- **`noindex` fora de produção, nunca em produção.** Preview e staging respondem
  `X-Robots-Tag: noindex` em tudo, ou ficam atrás de login. A decisão sai de um valor só do módulo
  de env (`code.md` §6), o ambiente do deploy, e não do `NODE_ENV`, que também é `production` num
  preview. Os dois lados têm teste: produção sem `noindex`, os outros com.
- **`Disallow` não é `noindex`.** Uma página bloqueada no `robots.txt` ainda aparece na busca se
  alguém aponta para ela, e o robô nunca lê o `noindex` que está nela. Para tirar da busca, deixe
  rastrear e responda `noindex`.
- **`robots.txt`** aponta o sitemap com URL absoluta e não bloqueia o CSS, o JavaScript nem as
  imagens de que a página precisa para renderizar. Ele nunca responde 5xx: o Google para de
  rastrear o site.
- **`sitemap.xml`** sai da mesma lista de onde saem as rotas públicas, nunca de uma cópia à mão: só
  URL canônica, indexável e que responde 200. `lastmod` é a data da última mudança do conteúdo; sem
  essa data, omita o campo, porque data de build ensina o buscador a ignorá-lo. Acima de 50 mil URLs
  ou 50 MB sem compressão, divida em vários com um índice.
- **URL canônica** em toda página indexável, absoluta, no host de produção e apontando para ela
  mesma. Parâmetro de rastreio, ordenação e filtro apontam para a versão sem eles. Nunca aponte
  todas as páginas para a home.
- **Um endereço por página:** um host só (`www` ou sem), HTTPS e uma convenção de barra final, com
  redirecionamento permanente dos outros. Nenhum recurso da página carrega por HTTP.
- **Slug** curto, legível e estável. O que muda ganha redirecionamento permanente (301 ou 308) do
  antigo direto para o atual, sem cadeia, e os links internos passam a usar o novo.
- **Página que não existe responde 404** (ou 410), nunca 200 com "não encontrado" nem
  redirecionamento para a home. O mesmo vale para item apagado e para slug desconhecido numa rota
  dinâmica.
- **Toda página indexável é alcançável por um link** (`<a href>`) de outra página, não só pelo
  sitemap. Link interno quebrado é defeito da demanda que apagou ou renomeou o destino.

## §2 Conteúdo da página

- **`<title>`** único por página, com o que a pessoa procura no começo e a marca no fim. O buscador
  corta pela largura da tela, não por contagem: 50 a 60 caracteres costumam caber.
- **Meta description** única por página, que resume o que há nela, com uns 150 a 160 caracteres.
  Lista de palavras-chave não ajuda, e a meta tag `keywords` é ignorada.
- **Títulos, texto alternativo e texto de link:** `accessibility.md` §1 e §4. O `<h1>` diz o mesmo
  assunto do `<title>`.
- **Idioma:** com mais de um, cada versão tem URL própria e lista todas as versões, ela inclusive,
  em `hreflang` com URL absoluta, mais o `x-default`. Sem o link de volta, o buscador ignora o par.
  A canônica de cada versão aponta para ela mesma, não para o idioma principal.

## §3 Dados estruturados e compartilhamento

- **JSON-LD** (schema.org) do tipo que a página é: `Organization` e `WebSite` na home, `Article`,
  `Product`, `BreadcrumbList`, `LocalBusiness`. Ele descreve o que está visível na página: preço,
  nota ou autor que o leitor não vê é violação da política do buscador. Avaliação inventada, nunca.
- **Tipo sem resultado rico não é erro.** O `FAQPage`, por exemplo, deixou de gerar resultado rico
  no Google em 2026. Use-o só onde há perguntas e respostas de fato, sem prometer destaque.
- **O JSON-LD escapa `<` como `\u003c`** depois do `JSON.stringify`. Um `</script>` dentro de um
  nome ou de um comentário fecharia a tag e viraria XSS. Isso não abre exceção à regra de HTML cru
  do `web-security.md` §1: o JSON entra como texto do `<script>`, e §6 mostra como no Next.
- **Open Graph e Twitter Card** por página: título, descrição, URL canônica e imagem de 1200×630 com
  URL absoluta e texto alternativo. O robô da rede social não executa JavaScript nem faz login.
- **Ícones:** favicon quadrado, acima de 48×48, em URL estável e liberada no `robots.txt`, mais o
  `apple-touch-icon`.

## §4 Desempenho e renderização

- **Conteúdo, links, metadados e JSON-LD estão no HTML que o servidor entrega** (SSR ou geração
  estática). O Google executa JavaScript, com atraso; a maioria dos robôs de IA não executa. O que
  só aparece depois de um clique ou de uma chamada do navegador não existe para eles.
- **Core Web Vitals** no percentil 75 dos usuários reais, com a meta na linha de
  [`NON-FUNCTIONAL-REQUIREMENTS.md`](../../NON-FUNCTIONAL-REQUIREMENTS.md) → "Limites". O Lighthouse
  mede uma carga em laboratório: serve para achar a causa, não para dizer que a meta foi cumprida.
- **Imagens** no tamanho em que aparecem (`srcset` e `sizes`), em AVIF ou WebP, com `width` e
  `height` para não empurrar o conteúdo. Lazy só fora da primeira dobra; a imagem do LCP carrega sem
  lazy e com prioridade alta.
- **A versão de celular é a que o buscador indexa:** mesmo conteúdo, metadados e dados estruturados
  do desktop, com `<meta name="viewport">` sem travar o zoom. O layout em tela estreita é o do
  `accessibility.md` §5; alvo de toque tem pelo menos 24×24 px.

## §5 Respostas de IA (GEO)

- **Que robôs de IA leem o site é decisão do dev, em ADR.** Copie o molde
  [`robos-de-ia-template.md`](../../DECISIONS/robos-de-ia-template.md), que separa os de treino dos
  de busca e diz o que se perde ao bloquear cada um. Sem o ADR, pergunte; não bloqueie nem libere
  por conta própria. O firewall ou a CDN pode barrar um robô que o `robots.txt` libera: confira os
  dois.
- **Texto que se cita sozinho:** a resposta direta na primeira frase da seção, a pergunta da pessoa
  como título, lista e tabela em HTML, número com a fonte ao lado. Autor e datas de publicação e de
  atualização visíveis, e a atualização só muda quando o conteúdo muda.
- **Uma entidade, um nome:** marca, produto e autor escritos igual no site inteiro, no JSON-LD e nos
  perfis oficiais, ligados por `sameAs` na `Organization`.
- **`llms.txt`** na raiz: um `# Nome`, um resumo em citação e listas de links em markdown para as
  páginas que importam. É uma proposta, sem adoção confirmada pelos grandes buscadores, e o Google
  diz que o ignora. Custa pouco se sair da mesma lista do sitemap; não conte com ele, e não
  mantenha um à mão que vá ficar velho.
- **Medir as visitas:** o ChatGPT acrescenta `utm_source=chatgpt.com` ao link; nos outros, o
  referrer (`perplexity.ai`, `gemini.google.com`, `claude.ai`, `copilot.microsoft.com`). Parte chega
  sem referrer, então o número é um piso. Ferramenta de analytics é terceiro que recebe dado
  pessoal: ADR, base legal e consentimento seguem o `security.md` §4 e o aviso de privacidade.

## §6 Next.js

Vale para o App Router.

- **Metadata API:** `metadata` ou `generateMetadata` em cada página, com `metadataBase` no layout
  raiz vindo do módulo de env. Sem ele, a imagem de compartilhamento sai com outra origem.
  - `alternates.canonical` vai em cada página. No layout raiz, todas as páginas o herdariam e
    diriam ser a home.
  - A junção é rasa: `openGraph` definido na página substitui o do layout inteiro. Repita o que é
    comum a partir de uma constante.
- **`app/sitemap.ts` e `app/robots.ts`** são gerados no build e ficam em cache. Conteúdo que muda
  sem deploy pede `revalidate` ou revalidação na publicação. `generateSitemaps` divide em vários
  arquivos, mas não cria o índice: liste cada um no `robots.ts`.
- **`noindex` por ambiente** sai no header `X-Robots-Tag`, em `headers()` do `next.config` ou no
  `proxy.ts`. O valor lido no build fica congelado nele: se o projeto constrói uma vez e promove o
  mesmo artefato de staging para produção, use o `proxy.ts`, que lê o ambiente a cada requisição.
  O `robots.ts` não serve para isso (§1).
- **404:** `notFound()` antes de a resposta começar. Chamado depois que um `<Suspense>` ou um
  `loading.tsx` já começou o streaming, a resposta sai com 200 e só um `noindex` injetado. Confira o
  registro antes, na página ou no `generateMetadata`.
- **Redirecionamento permanente:** `redirects()` com `permanent: true` ou `permanentRedirect()`,
  que respondem 308. O `redirect()` é temporário.
- **Metadados no streaming:** numa página renderizada por requisição, o `generateMetadata` lento
  pode chegar depois do `<head>`, no corpo. O Next espera por ele só para os robôs que conhece
  (`htmlLimitedBots`). Se um robô que importa ficou de fora, `htmlLimitedBots: /.*/` desliga o
  streaming de metadados; definir a opção troca a lista padrão, não soma a ela.
- **Imagem:** `next/image`, com `preload` (o antigo `priority`) só na imagem do LCP e `alt` sempre.
  `opengraph-image.tsx`, ou o arquivo de imagem ao lado da rota, gera as tags com URL absoluta.
- **`llms.txt`:** rota `app/llms.txt/route.ts` que lê a lista do sitemap, ou arquivo em `public/`.
- **JSON-LD** num Server Component, como texto do `<script>` nativo, sem `dangerouslySetInnerHTML`:

  ```tsx
  // The "<" escape keeps a "</script>" inside the data from closing the tag
  const serializeJsonLd = (data: object) => JSON.stringify(data).replaceAll('<', '\\u003c');

  export const JsonLd = ({ data }: { data: object }) => (
    <script type="application/ld+json">{serializeJsonLd(data)}</script>
  );
  ```

  Ele é dado, não código: não usa `next/script` nem o nonce da CSP.

## §7 Validação

Confira na resposta do servidor, com o build de produção (`next start`, no Next): o `pnpm dev`
muda o cache, o streaming e o HTML. Em demanda que cria ou muda página pública, o roteiro do
`VALIDATION.md` leva estas linhas, por tipo de página:

| Caso | Como chegar | Esperado |
|---|---|---|
| Página indexável, sem JavaScript | `curl -sS -D - <url>` | 200; o texto principal no HTML; um `<title>`, uma description e um `<h1>`, próprios da página; canônica absoluta no host de produção; JSON-LD que o `JSON.parse` aceita |
| Página indexável em produção | A mesma resposta, com o ambiente de produção | Nenhum `noindex`, nem em meta nem em `X-Robots-Tag` |
| Fora de produção | A mesma URL, com o ambiente de preview | `X-Robots-Tag: noindex` |
| Página que não existe | `curl -sS -o /dev/null -w '%{http_code}' <url inventada>` | 404 |
| `robots.txt` e `sitemap.xml` | `curl` de cada um | 200; só URLs de produção; a página nova no sitemap |

Com o módulo `playwright`, as linhas viram o teste da demanda (`playwright.md` §2), com `request.get`
para a resposta crua e `page` para o que se vê. O tipo de dado estruturado se confere no Rich
Results Test, que aceita o código colado, sem publicar a página.

## Checklist

- [ ] Página nova indexável: canônica própria, no sitemap e alcançável por link; a que não é,
      `noindex` (§1).
- [ ] `noindex` decidido pelo ambiente do deploy, com teste dos dois lados (§1).
- [ ] Slug mudado com redirecionamento permanente direto; página inexistente responde 404 (§1).
- [ ] Título e description próprios; `hreflang` recíproco se há mais de um idioma (§2).
- [ ] JSON-LD do tipo certo, só com o que a página mostra, com `<` escapado; Open Graph com imagem
      absoluta (§3).
- [ ] Conteúdo no HTML do servidor; imagem com dimensões, e a do LCP sem lazy (§4).
- [ ] Política de robôs de IA em ADR, e o `robots.txt` igual a ela (§5).
- [ ] As linhas do §7 conferidas na resposta do servidor.
