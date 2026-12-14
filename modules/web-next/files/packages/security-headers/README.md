# `@{{NPM_SCOPE}}/security-headers`

Os headers de segurança que o [`web-security.md`](../../.sdd/knowledge/contexts/web-security.md) §2
exige em toda resposta de um app Next: Content Security Policy com nonce por requisição, HSTS,
`X-Content-Type-Options: nosniff`, `Referrer-Policy` e proteção contra framing (`frame-ancestors`
na CSP e `X-Frame-Options`). Sem dependência.

| Função | O que faz |
|---|---|
| `createNonce()` | 16 bytes aleatórios do Web Crypto (nunca `Math.random`), em base64. Um por requisição |
| `buildSecurityHeaders({ nonce, origins })` | Função burra: recebe o nonce e as origens do app e devolve os headers, nome e valor |

A política que sai:

| Diretiva | Fontes |
|---|---|
| `default-src` | `'self'` |
| `script-src` | `'self'`, `'strict-dynamic'` e o nonce. Nunca `'unsafe-inline'` nem `'unsafe-eval'` |
| `style-src` | `'self'` e o nonce |
| `img-src` | `'self'`, `blob:`, `data:` |
| `font-src`, `connect-src`, `media-src`, `frame-src` | `'self'` |
| `object-src` | `'none'` |
| `base-uri`, `form-action` | `'self'` |
| `frame-ancestors` | `'none'` |
| `upgrade-insecure-requests` | ligada |

`origins` acrescenta origens do app **só na diretiva em que foram listadas**: `style-src`, `img-src`,
`font-src`, `connect-src`, `media-src` e `frame-src`. Cada origem é `https://` ou `wss://`, com
subdomínio curinga e porta opcionais, sem caminho. Qualquer outra coisa (um `http://`, uma palavra
como `'unsafe-inline'`, um `;`) lança erro, porque o navegador descartaria a parte malformada da
política sem avisar ninguém. O mesmo vale para um nonce que não veio do `createNonce()`.

`script-src` não recebe origem: com `'strict-dynamic'`, o navegador ignora lista de hosts ali. Script
de terceiro entra pelo `next/script`, que recebe o nonce.

## Como o app chama

No `proxy.ts` do app (o `middleware.ts` antes do Next 16). O app declara a dependência
(`"@{{NPM_SCOPE}}/security-headers": "workspace:*"`) e, como o pacote exporta TypeScript, o lista
em `transpilePackages` no `next.config`.

```ts
// apps/<app>/proxy.ts
import { type NextRequest, NextResponse } from 'next/server';
import { buildSecurityHeaders, createNonce } from '@{{NPM_SCOPE}}/security-headers';

import { env } from './env';

export function proxy(request: NextRequest) {
  const nonce = createNonce();
  const headers = buildSecurityHeaders({ nonce, origins: { 'connect-src': [env.API_ORIGIN] } });

  // O Next lê o nonce da CSP da requisição e o põe nos scripts e estilos que ele gera
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('Content-Security-Policy', headers['Content-Security-Policy']);
  requestHeaders.set('x-nonce', nonce);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
  return response;
}

// Tudo, menos os arquivos estáticos do build, que não renderizam HTML
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
```

As origens vêm do módulo de env do app (`code.md` §6), nunca de `process.env` no proxy. Um script
próprio lê o nonce com `(await headers()).get('x-nonce')` e o passa em `<Script nonce={nonce}>`.

## O que muda no app

- **Página com nonce é renderizada por requisição.** Página estática foi gerada no build, sem
  nonce, e os scripts dela seriam bloqueados. Chame `await connection()` (de `next/server`) na
  página, ou leia `headers()` no layout raiz. Cache estático, ISR e Partial Prerendering deixam de
  valer para essas páginas.
- **Estilo inline sem nonce é bloqueado**, inclusive o atributo `style` no HTML vindo do servidor. Use
  CSS em arquivo, CSS Modules ou uma biblioteca de CSS-in-JS que aceite nonce.
- **Em `next dev`**, o React usa `eval` para reconstruir no navegador a pilha de erro do servidor. A
  política não libera `'unsafe-eval'` nem em desenvolvimento: o console mostra a violação, e a
  produção não precisa dele.

Ficam fora deste pacote, cada um para issue própria quando pedido: a checagem de `Origin` (§2), o
`/.well-known/security.txt` (§2), logger e Sentry.
