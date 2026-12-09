# Segurança da web

Acrescenta ao `security.md` do core o que é próprio de navegador. A implementação (CSP com nonce,
checagem de Origin, headers) é a do módulo.

## §1 Saída e renderização

- **Escape depende do contexto**: HTML, atributo, URL, script e estilo têm cada um o seu. Use o
  escape do framework; nunca o contorne.
- **HTML cru é proibido por padrão** (`dangerouslySetInnerHTML` e afins). Se uma demanda precisar
  mesmo, a entrada passa por sanitizador mantido, com comentário do porquê e aprovação na revisão.
- **URL vinda de fora tem o esquema conferido** antes de virar link ou redirect (nada de
  `javascript:`).
- O cliente nunca monta HTML, SQL nem comando para mandar a uma camada confiável: a camada
  confiável valida de qualquer jeito.

## §2 CSRF, CORS e headers

- **Requisição que muda estado nunca é `GET`.** Mudança de estado autenticada por cookie exige
  controle anti-CSRF (token, ou `SameSite` estrito mais checagem de `Origin`).
- **CORS** com lista explícita de origens. Nunca reflita o `Origin` recebido, nunca `*` com
  credenciais.
- **Headers de segurança** em toda resposta do projeto: HSTS, Content Security Policy,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy` e proteção contra framing.
- **`/.well-known/security.txt`** (RFC 9116) com `Contact` apontando para o reporte do
  `SECURITY.md` e um `Expires` de no máximo um ano, renovado antes de vencer.

## §3 Sessão no navegador

- Cookie de sessão `HttpOnly`, `Secure` e o `SameSite` mais estrito que o fluxo permitir.
- Token de sessão nunca em `localStorage` nem em variável de ambiente pública (vai para o bundle).

## Checklist

- [ ] Nenhum HTML cru novo; URL vinda de fora com esquema conferido (§1).
- [ ] Rota nova que muda estado protegida contra CSRF; CORS igual ou mais estreito (§2).
- [ ] Headers de segurança presentes na resposta nova (§2).
- [ ] Sessão só em cookie `HttpOnly` e `Secure` (§3).
