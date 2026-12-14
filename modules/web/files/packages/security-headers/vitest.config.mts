import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['*.ts'],
      exclude: ['*.test.ts', '*.types.ts', 'index.ts'],
      // Floor for every package (.sdd/knowledge/contexts/code.md §9). Raise it, never lower it.
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
