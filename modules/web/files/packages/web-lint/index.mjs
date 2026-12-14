// Lint of the web module for the apps under apps/: accessibility (jsx-a11y-x) and the module's own
// web security rules in every app, and the Next plugin only in the apps that depend on next. The root
// eslint.config.mjs pushes webStandards() after codeStandards(). It sets no rule the core sets, so it
// only adds.
import { join } from 'node:path';

import nextPlugin from '@next/eslint-plugin-next';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
import { defineConfig } from 'eslint/config';
import globals from 'globals';

import { findNextApps } from './next-apps.mjs';
import { asErrors } from './severity.mjs';
import { webSecurityPlugin } from './web-security-plugin.mjs';

const SOURCE_FILES = '**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}';

/** The Next plugin's block for one Next app, matching only that app's files. */
const nextAppBlock = ({ rootDir, appsDir, app }) => ({
  files: [`${appsDir}/${app}/${SOURCE_FILES}`],
  plugins: { '@next/next': nextPlugin },
  // The Next rules find the app's pages/ and app/ here, from wherever ESLint runs
  settings: { next: { rootDir: join(rootDir, appsDir, app, '/') } },
  rules: {
    // The Next plugin's own strictest set (core-web-vitals)
    ...asErrors(nextPlugin.configs['core-web-vitals'].rules),
    // These two tell the Pages Router by an `app/` anywhere in the absolute path, so they go silent
    // in a repository under a folder like `my-app/` or `/app`, and their proof would depend on
    // where the project lives. Both apply only to the Pages Router.
    '@next/next/no-head-element': 'off',
    '@next/next/no-before-interactive-script-outside-document': 'off',
  },
});

/**
 * @param {{ rootDir: string, appsDir?: string }} options
 *   rootDir: the repository root (pass `import.meta.dirname` from the root eslint.config.mjs).
 *   appsDir: the folder of the apps, relative to rootDir; each folder inside it is one app.
 */
export function webStandards({ rootDir, appsDir = 'apps' }) {
  const nextApps = findNextApps(join(rootDir, appsDir));
  return defineConfig(
    {
      files: [`${appsDir}/${SOURCE_FILES}`],
      plugins: { 'jsx-a11y-x': jsxA11y, 'web-security': webSecurityPlugin },
      // An app's code also runs in the browser; the Next rules on `location` look for these globals
      languageOptions: { globals: globals.browser },
      rules: {
        // accessibility.md
        ...asErrors(jsxA11y.configs.recommended.rules),
        // web-security.md §1
        'web-security/no-raw-html': 'error',
        'web-security/no-public-secret': 'error',
      },
    },
    ...nextApps.map((app) => nextAppBlock({ rootDir, appsDir, app })),
  );
}
