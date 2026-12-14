# Playwright

O navegador que o projeto escolheu. Serve a dois usos: a validação real do `/next` (passo 8,
contrato §6), que segue o roteiro do `VALIDATION.md`, guarda o print de cada caso de interface e
roda o axe na mesma página; e os testes de tela do app, que rodam no `pnpm test:e2e`, no
`pnpm verify` e no job `playwright` do CI. O que conferir de acessibilidade está no
`accessibility.md` do módulo `web`.

## §1 Ligar num app

O Playwright é dependência do app, nunca do núcleo nem de um pacote. Enquanto nenhum app o tem, o
projeto não instala navegador, o `pnpm verify` não roda teste de tela e o CI não liga o job.

- **Dependências** em `apps/<app>/package.json`: `@playwright/test` e `@axe-core/playwright`,
  versões exatas, como dependência nova (`code.md` §11: o PR diz por quê, e a demanda leva
  `gate:human`).
- **Script** `"test:e2e": "playwright test"` no app: o `pnpm test:e2e` da raiz e o `pnpm verify`
  o rodam.
- **`apps/<app>/playwright.config.ts`**: o job `playwright` do CI liga quando existe um
  `apps/*/playwright.config.*`, instala o Chromium e roda o `pnpm test:e2e`.

  ```ts
  import { defineConfig, devices } from '@playwright/test';

  export default defineConfig({
    testDir: 'e2e',
    // test.only would let the rest of the suite be skipped in CI (contract §2)
    forbidOnly: true,
    // Inside node_modules, so no gate reads it while pnpm verify runs the tests
    outputDir: 'node_modules/.cache/playwright',
    reporter: 'list',
    use: { baseURL: 'http://localhost:3000' },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
    // Reuses the pnpm dev that /next starts; in CI, starts it
    webServer: { command: 'pnpm dev', url: 'http://localhost:3000', reuseExistingServer: true },
  });
  ```

- **Licença.** `axe-core` (que o `@axe-core/playwright` traz) e o próprio `@axe-core/playwright`
  são MPL-2.0, fora da lista de `.github/license-policy.json`, e o `pnpm check:licenses` reprova
  até o projeto registrar a exceção (`security.md` §5), uma entrada por pacote em `exceptions`:

  ```json
  {
    "package": "@axe-core/playwright",
    "reason": "MPL-2.0, copyleft per file: used unmodified, only in the browser tests of apps/<app>, never shipped in an app bundle"
  }
  ```

  O mesmo para `axe-core`, se a política ainda não a tem (com o módulo `web`, que a traz para o
  lint, já tem). A lista de licenças permitidas não muda. `.github/` é portão (contrato §2): o dev
  aprova.
- **Chromium, uma vez por máquina** (cerca de 300 MB):
  `pnpm --filter ./apps/<app> exec playwright install chromium`. Com um app com Playwright, o
  `pnpm verify` roda os testes de tela e precisa dele; sem ele, o Playwright falha dizendo o comando.
  Não pule o teste por falta de navegador: `pnpm verify` verde sem os testes de tela não prova
  nada. No CI, o job instala o Chromium sozinho.

## §2 A validação real do `/next`

O roteiro do `VALIDATION.md`, escrito no commit do plano, vira o teste da demanda no app:
`apps/<app>/e2e/<slug>.spec.ts`, um `test` por linha do roteiro, com o número da linha no título.

1. **Cada teste** chega à tela como diz "Como chegar", grava o print em
   `.sdd/features/<AAAA-MM-DD>-<slug>/prints/<#>.png`, confere o "Esperado" com uma asserção (o
   texto, a classe ou o token, o estado, o elemento presente ou ausente) e roda o axe na mesma
   página. O print vem antes das asserções, para existir também quando o esperado falha.
2. **Rode** com o `pnpm dev` em segundo plano (passo 8) e `pnpm test:e2e`. O `webServer` da
   configuração reaproveita o servidor que já está no ar.
3. **Registre** em "Execução" o que o teste viu de fato e o print de cada linha. Teste que falha é
   o observado divergindo do esperado: falha do passo 7, com a mesma contagem de tentativas.
4. **Commit.** `VALIDATION.md` e prints em commit próprio. Antes do commit de código, tire do teste
   as linhas do print: ele fica como regressão da demanda (asserções e axe), e o `pnpm verify` não
   reescreve os prints commitados a cada rodada.

```ts
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// The axe rule tags of WCAG 2.2 level AA, cumulative: A and AA of 2.0, 2.1 and 2.2
const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
// Validation only: out before the code commit, with the screenshot below
const PRINTS = '../../.sdd/features/2026-12-14-save-button/prints';

test('1: the save button uses the primary color', async ({ page }) => {
  await page.goto('/settings');
  await page.screenshot({ path: `${PRINTS}/1.png`, fullPage: true });

  await expect(page.getByRole('button', { name: 'Salvar' })).toHaveClass(/bg-primary/);
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
  expect(violations).toEqual([]);
});
```

O caminho do print é relativo à pasta do app, de onde o `pnpm test:e2e` roda o Playwright.

## §3 Testes de tela

- **Todo teste de tela roda o axe** com as tags de WCAG 2.2 AA (o trecho do §2) depois que a página
  chegou no estado a conferir. A checagem automática pega mais ou menos um terço dos problemas: as
  passadas por teclado e por leitor de tela continuam à mão.
- **Busque por papel e nome acessível** (`getByRole`), não por classe ou `data-testid`: o teste
  confere o contrato de acessibilidade junto com o comportamento.
- **Nada de `test.only` nem `.skip` para passar** (contrato §2). O `forbidOnly` recusa o primeiro
  no CI.
- **O print da validação é evidência da demanda, não referência.** Comparar com um print guardado
  (`toHaveScreenshot`) é baseline visual, `gate:human` (contrato §3.2), e fica fora deste módulo.

## Checklist

- [ ] App com Playwright: dependências exatas no app, `test:e2e`, `playwright.config.ts` e a
      exceção de licença de `@axe-core/playwright` (e de `axe-core`, se faltar) com o motivo (§1).
- [ ] Demanda que muda tela: um teste por linha do roteiro, com print em `prints/` e axe na mesma
      página; o print sai do teste antes do commit de código (§2).
- [ ] Teste de tela com axe nas tags de WCAG 2.2 AA e busca por papel e nome (§3).
