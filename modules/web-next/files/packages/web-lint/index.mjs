// Lint of the web-next module for the Next apps under apps/: accessibility (jsx-a11y-x), the Next
// plugin and the module's own web security rules. The root eslint.config.mjs pushes webStandards()
// after codeStandards(). It sets no rule the core sets, so it only adds.
import { join } from 'node:path';

import nextPlugin from '@next/eslint-plugin-next';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
import { defineConfig } from 'eslint/config';
import globals from 'globals';

import { asErrors } from './severity.mjs';
import { webSecurityPlugin } from './web-security-plugin.mjs';

const SOURCE_FILES = '**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}';

/**
 * @param {{ rootDir: string, appsDir?: string }} options
 *   rootDir: the repository root (pass `import.meta.dirname` from the root eslint.config.mjs).
 *   appsDir: the folder of the apps, relative to rootDir; each folder inside it is one Next app.
 */
export function webStandards({ rootDir, appsDir = 'apps' }) {
  return defineConfig({
    files: [`${appsDir}/${SOURCE_FILES}`],
    plugins: { 'jsx-a11y-x': jsxA11y, '@next/next': nextPlugin, 'web-security': webSecurityPlugin },
    // An app's code also runs in the browser; the Next rules on `location` look for these globals
    languageOptions: { globals: globals.browser },
    // The Next rules find each app's pages/ and app/ here, from wherever ESLint runs
    settings: { next: { rootDir: join(rootDir, appsDir, '*/') } },
    rules: {
      // accessibility.md
      ...asErrors(jsxA11y.configs.recommended.rules),
      // The Next plugin's own strictest set (core-web-vitals)
      ...asErrors(nextPlugin.configs['core-web-vitals'].rules),
      // These two tell the Pages Router by an `app/` anywhere in the absolute path, so they go silent
      // in a repository under a folder like `my-app/` or `/app`, and their proof would depend on
      // where the project lives. Both apply only to the Pages Router.
      '@next/next/no-head-element': 'off',
      '@next/next/no-before-interactive-script-outside-document': 'off',
      // web-security.md §1
      'web-security/no-raw-html': 'error',
      'web-security/no-public-secret': 'error',
    },
  });
}
