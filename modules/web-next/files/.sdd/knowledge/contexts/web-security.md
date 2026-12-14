# Segurança da web

Acrescenta a [`security.md`](security.md) o que é próprio do navegador e de um app Next. O que vale
para qualquer código (entrada validada na fronteira, autorização no servidor, segredos, sessão,
chamadas de saída) continua lá e não se repete aqui.

O lint do módulo (`packages/web-lint`) roda nos apps de `apps/`, com a prova em
[`packages/web-lint/lint-fixtures/`](../../../packages/web-lint/web-lint.test.ts). As regras
próprias estão na linha **Lint:** de cada seção. O plugin do Next (`@next/next/*`, no conjunto
`core-web-vitals`) também vale nos apps: barra, entre outros, script de terceiro síncrono, polyfill
servido por terceiro e `<a>` para página interna.

## §1 Saída e renderização

- **Escape depende do contexto**: HTML, atributo, URL, script e estilo têm cada um o seu. Use o
  escape do framework; nunca o contorne.
- **HTML cru é proibido por padrão** (`dangerouslySetInnerHTML` e afins). Se uma demanda precisar
  mesmo, a entrada passa por sanitizador mantido, e a exceção muda a regra do lint e esta seção no
  mesmo PR, com o porquê e aprovação na revisão (`eslint-disable` não funciona).
- **URL vinda de fora tem o esquema conferido** antes de virar link ou redirect (nada de
  `javascript:`), depois de canonicalizada (`security.md` §1).
- Validação no cliente é conforto de quem usa, nunca controle: o servidor valida de novo
  (`security.md` §1 e §2).
- **Variável com prefixo público (`NEXT_PUBLIC_`) vai para o bundle**: nunca segredo nem token
  (`security.md` §3).

**Lint:** `web-security/no-raw-html` (`dangerouslySetInnerHTML` no JSX ou num objeto de props,
atribuição a `innerHTML` ou `outerHTML`, `insertAdjacentHTML`, `document.write`) e
`web-security/no-public-secret` (nome `NEXT_PUBLIC_` com `SECRET`, `TOKEN`, `PASSWORD`, `PASSWD`,
`PRIVATE`, `CREDENTIAL` ou `SERVICE_ROLE`, como identificador ou string). O lint só lê nomes: um
segredo num nome neutro continua sendo julgamento.

## §2 CSRF, CORS e headers

- **Requisição que muda estado nunca é `GET`.** Mudança de estado autenticada por cookie exige
  controle anti-CSRF (token, ou `SameSite` estrito mais checagem de `Origin`).
- **CORS** com lista explícita de origens. Nunca reflita o `Origin` recebido, nunca `*` com
  credenciais.
- **Headers de segurança** em toda resposta do projeto: HSTS, Content Security Policy,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy` e proteção contra framing. No Next, o lugar
  é o `proxy` do app (o `middleware` antes do Next 16), que chama o
  [`packages/security-headers`](../../../packages/security-headers/README.md): `createNonce()` uma
  vez por requisição e `buildSecurityHeaders()` com o nonce e as origens do app. A CSP nunca libera
  `'unsafe-inline'` nem `'unsafe-eval'` em `script-src`; origem de fora entra só na diretiva que
  precisa dela.
- **`/.well-known/security.txt`** (RFC 9116) com `Contact` apontando para o reporte do
  [`SECURITY.md`](../../../SECURITY.md) e um `Expires` de no máximo um ano, renovado antes de
  vencer.

## §3 Sessão no navegador

Os detalhes de cookie que o `security.md` §8 deixa para o módulo:

- Cookie de sessão `HttpOnly`, `Secure` e o `SameSite` mais estrito que o fluxo permitir.
- Token de sessão nunca em `localStorage` nem em variável de ambiente pública (vai para o bundle).

## Checklist

- [ ] Nenhum HTML cru novo; URL vinda de fora com esquema conferido (§1).
- [ ] Nenhum segredo em variável `NEXT_PUBLIC_` (§1).
- [ ] Rota nova que muda estado protegida contra CSRF; CORS igual ou mais estreito (§2).
- [ ] Headers de segurança presentes na resposta nova (§2).
- [ ] Sessão só em cookie `HttpOnly` e `Secure` (§3).
