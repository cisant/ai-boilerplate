# Chamadas HTTP de saída

Acrescenta ao núcleo, [`security.md`](security.md), o contrato do módulo que busca URL pelo
servidor.

**Lint:** toda chamada HTTP de saída passa por um único módulo de busca segura do projeto, um
arquivo `*.http.ts` ([`code.md`](code.md) §7). Fora dele, o lint barra o `fetch` global (também
por `globalThis.fetch`) e o import de `http`, `https`, `http2`, `undici`, `axios`, `got`, `ky` e
`node-fetch`. O teste do módulo (`*.http.test.ts`) também pode usá-los, para subir um servidor
local. SDK de um provedor com host fixo (o do modelo, o do CRM) não é chamada para URL de fora e
continua permitido.

## Contrato mínimo do módulo `*.http.ts`

Quem chama passa a URL e a lista de destinos da integração; o módulo recusa antes de abrir conexão,
sem cair num ramo permitido (`security.md` §2, "falhe fechado"):

- **Lista de hosts e esquemas permitidos**, nunca de proibidos: `https:` por padrão, host
  comparado depois de canonicalizar a URL (`security.md` §1), porta da lista, URL com usuário e
  senha recusada.
- **Faixas privadas bloqueadas depois de resolver o DNS**: loopback, privadas (RFC 1918),
  link-local (inclusive `169.254.169.254`, a metadata da nuvem), CGNAT, `0.0.0.0/8`, multicast e
  os equivalentes IPv6 (`::1`, `fc00::/7`, `fe80::/10`, IPv4 mapeado em IPv6). Todos os endereços
  que o nome resolve são conferidos, e a conexão vai **para o endereço conferido**, não para uma
  segunda resolução (senão o DNS troca o endereço entre a conferência e a conexão).
- **Sem redirect automático** (`redirect: 'manual'`). Se a integração precisa seguir redirect, o
  módulo confere cada salto de novo pelas duas regras acima, com um número máximo de saltos, e não
  repassa credencial nem cookie a outro host.
- **Timeout** em toda chamada (`resilience.md` §1).
- **Limite de tamanho da resposta**, contado nos bytes lidos do corpo, não no `Content-Length`
  declarado: passou do limite, a leitura é abortada e a chamada falha.
- Nenhuma credencial que a chamada não precisa.

O teste do módulo cobre o caminho negado de cada regra: host fora da lista, nome que resolve para
endereço privado, redirect para endereço privado, timeout e resposta acima do limite.

## Checklist

- [ ] URL vinda de fora buscada pelo servidor só pelo módulo `*.http.ts`, com lista de hosts
      permitidos.
- [ ] Faixas privadas conferidas depois do DNS, sem redirect automático, com timeout e limite de
      resposta, cada regra com o teste do caminho negado.
