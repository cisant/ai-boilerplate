// Shared lint for every app and package. The project's root eslint.config.mjs calls codeStandards()
// once; ESLint finds that root config walking up from each file. Each rule enforces a section of
// `.sdd/knowledge/contexts/code.md` on correctness or security; the house style is the code-style
// module's. A module (web, api, db, code-style) adds its own blocks after these.
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

import { ENV, OUTBOUND, restrictApis } from './restricted-apis.mjs';

const TS_FILES = ['**/*.{ts,tsx,mts,cts}'];
const JS_FILES = ['**/*.{js,jsx,mjs,cjs}'];
// The one outbound module (security.md §9) and its test, which needs a local server
const HTTP_MODULE_FILES = ['**/*.http.ts', '**/*.http.test.ts'];
// The one module that reads process.env and validates it at boot (code.md §6)
const ENV_MODULE_FILES = ['**/env.ts', '**/*.env.ts'];

/**
 * @param {{ rootDir: string, ignores?: string[] }} options
 *   rootDir: the repository root (pass `import.meta.dirname` from the root eslint.config.mjs).
 *   ignores: extra paths to skip, on top of the build outputs.
 */
export function codeStandards({ rootDir, ignores = [] }) {
  return defineConfig(
    js.configs.recommended,
    tseslint.configs.recommendedTypeChecked,
    // No eslint-disable anywhere: a legitimate exception changes the rule and code.md in the same PR.
    // Ignored inline config is reported as a warning, which --max-warnings 0 fails.
    { linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'error' } },
    {
      languageOptions: {
        parserOptions: { projectService: true, tsconfigRootDir: rootDir },
      },
    },
    // §2 correctness, §7 security, §8 logs
    {
      rules: {
        'no-console': 'error',
        eqeqeq: ['error', 'always'],
        'no-eval': 'error',
        'no-new-func': 'error',
      },
    },
    // §3 types and §2 async correctness
    {
      files: TS_FILES,
      rules: {
        '@typescript-eslint/no-explicit-any': 'error',
        '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
        '@typescript-eslint/no-floating-promises': 'error',
        '@typescript-eslint/no-misused-promises': 'error',
        '@typescript-eslint/switch-exhaustiveness-check': 'error',
        // security.md §9 and code.md §6
        ...restrictApis(OUTBOUND, ENV),
      },
    },
    // Each owner module lifts only its own group
    { files: HTTP_MODULE_FILES, rules: restrictApis(ENV) },
    { files: ENV_MODULE_FILES, rules: restrictApis(OUTBOUND) },
    // Plain JS (tooling scripts, configs) has no type information
    { files: JS_FILES, extends: [tseslint.configs.disableTypeChecked] },
    { files: JS_FILES, languageOptions: { globals: globals.node } },
    globalIgnores([
      '**/node_modules/**',
      '**/dist/**',
      '**/coverage/**',
      '**/.turbo/**',
      '**/.next/**',
      // Deliberately broken files that prove each rule fires (the lint test lints them on purpose)
      '**/lint-fixtures/**',
      // Annotated test code of the Semgrep rules, violations on purpose
      '.semgrep/**',
      // Other Claude Code sessions' worktrees: another branch's files, linted in their own session
      '.claude/worktrees/**',
      ...ignores,
    ]),
  );
}
