import { expect, test } from '@playwright/test';

import { expectAccessible } from './index';

// No app needed: each test writes the page it checks with page.setContent
test.describe('expectAccessible', () => {
  const html = (body: string) =>
    `<!doctype html><html lang="en"><head><title>Check</title></head><body><main>${body}</main></body></html>`;
  const pixel = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';

  test('fails a page with an image without alt, naming the rule and the element', async ({ page }) => {
    await page.setContent(html(`<img src="${pixel}">`));
    await expect(expectAccessible(page)).rejects.toThrow(/- image-alt \(critical\)[^\n]*\n {4}img/);
  });

  test('passes a page that meets WCAG 2.2 AA', async ({ page }) => {
    await page.setContent(html(`<h1>Check</h1><img src="${pixel}" alt="A single pixel">`));
    await expect(expectAccessible(page)).resolves.toBeUndefined();
  });
});
