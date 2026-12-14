import { defineConfig, devices } from '@playwright/test';

import { BROWSER_PROJECT, RESULTS_DIR, SPEC_FILES } from './browser-a11y.constants';

export default defineConfig({
  testMatch: SPEC_FILES,
  // test.only would let the rest of the suite be skipped in CI (contract §2)
  forbidOnly: true,
  // Inside node_modules, so no gate reads it while pnpm verify runs the tests
  outputDir: RESULTS_DIR,
  reporter: 'list',
  projects: [{ name: BROWSER_PROJECT, use: { ...devices['Desktop Chrome'] } }],
});
