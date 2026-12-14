import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    // *.spec.ts run in the browser, under Playwright (pnpm test:e2e)
    include: ['*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['*.ts'],
      // index.ts drives the browser and is proved by browser-a11y.spec.ts, under Playwright
      exclude: ['*.test.ts', '*.spec.ts', '*.types.ts', '*.config.ts', 'index.ts'],
      // Floor for every package (.sdd/knowledge/contexts/code.md §9). Raise it, never lower it.
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
