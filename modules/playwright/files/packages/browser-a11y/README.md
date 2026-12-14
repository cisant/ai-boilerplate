# `@{{NPM_SCOPE}}/browser-a11y`

Checagem automática de acessibilidade no navegador: o axe roda na página como ela está, com as
regras de WCAG 2.2 AA, e o teste falha com a lista de violações. Com o módulo `web-next`, é a
checagem automática do `accessibility.md` §7.

| Exporta | O que faz |
|---|---|
| `expectAccessible(page)` | Roda o axe com as tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` e `wcag22aa` e lança um erro com uma linha por regra violada (id, impacto, ajuda e o link dela) e cada elemento que ela aponta. Chame depois que a página chegou ao estado a conferir |
| `WCAG_22_AA_TAGS` | As tags acima. Regras de boa prática que não são WCAG ficam de fora |
| `formatViolations(violations)` | A mensagem de falha, para quem roda o axe por conta própria |

## Rodar

Uma vez por máquina, instale o navegador que o Playwright usa (uns 300 MB):

```
pnpm --filter ./packages/browser-a11y exec playwright install chromium
```

Depois, `pnpm test:e2e`, ou `pnpm verify`, que o roda junto dos outros portões. No CI, o job
`playwright` instala o Chromium sozinho.

## Usar num app

Um app de `apps/` com testes Playwright próprios depende de `@playwright/test` e deste pacote, tem o
próprio `playwright.config.ts` e o script `test:e2e`, e chama o helper em cada tela:

```ts
import { expectAccessible } from '@{{NPM_SCOPE}}/browser-a11y';
import { test } from '@playwright/test';

test('a tela de entrada atende WCAG 2.2 AA', async ({ page }) => {
  await page.goto('/entrar');
  await expectAccessible(page);
});
```

A checagem automática pega mais ou menos um terço dos problemas: as passadas por teclado e com
leitor de tela continuam manuais.

## Prova

- `browser-a11y.spec.ts`, no Playwright e sem app: com `page.setContent`, uma página com imagem sem
  `alt` falha nomeando a regra e o elemento, e uma página limpa passa.
- `browser-a11y.rules.test.ts`, no Vitest com o piso de cobertura: o formato da mensagem.

O pacote é portão (`CODEOWNERS` e a lista `gate:human`): tirar uma tag ou engolir uma violação
afrouxa o que o CI barra.
