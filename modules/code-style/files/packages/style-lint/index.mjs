// Lint of the code-style module: the house style of code.md (control flow, file layout, error
// messages, Zod schemas, dates, money and text). The root eslint.config.mjs pushes styleStandards()
// after codeStandards(). The core sets none of these rules, so the block only adds.
import { defineConfig } from 'eslint/config';

import {
  CONSTANT_SELECTORS,
  ERROR_MESSAGE_SELECTORS,
  FUNCTION_SELECTORS,
  TYPE_SELECTORS,
  ZOD_OBJECT_SELECTORS,
} from './selectors.mjs';
import { DATE_SELECTORS, MONEY_SELECTORS, TEXT_SELECTORS } from './value-selectors.mjs';

// §12 applies to every TypeScript file, types and constants included
const VALUE_SELECTORS = [...DATE_SELECTORS, ...MONEY_SELECTORS, ...TEXT_SELECTORS];

const TS_FILES = ['**/*.{ts,tsx,mts,cts}'];
const CONSTANT_FILES = ['**/*.constants.ts', '**/*.content.ts'];
const TYPE_FILES = ['**/*.types.ts', '**/*.d.ts'];
// Files whose whole content is the tool's config object
const CONFIG_FILES = ['**/*.config.{ts,mts,cts}'];

export function styleStandards() {
  return defineConfig(
    // §2 control flow
    {
      rules: {
        'no-else-return': ['error', { allowElseIf: false }],
        'no-nested-ternary': 'error',
        'no-param-reassign': 'error',
        'prefer-const': 'error',
      },
    },
    // §3 to §6 and §12
    {
      files: TS_FILES,
      rules: {
        '@typescript-eslint/consistent-type-imports': 'error',
        'no-restricted-syntax': [
          'error',
          ...CONSTANT_SELECTORS,
          ...TYPE_SELECTORS,
          ...ERROR_MESSAGE_SELECTORS,
          ...VALUE_SELECTORS,
        ],
      },
    },
    // Each block below redefines no-restricted-syntax for its files.
    {
      files: CONSTANT_FILES,
      rules: {
        'no-restricted-syntax': [
          'error',
          ...TYPE_SELECTORS,
          ...FUNCTION_SELECTORS,
          ...ZOD_OBJECT_SELECTORS,
          ...VALUE_SELECTORS,
        ],
        '@typescript-eslint/naming-convention': [
          'error',
          { selector: 'variable', modifiers: ['const', 'global'], format: ['UPPER_CASE'] },
        ],
      },
    },
    {
      files: TYPE_FILES,
      rules: {
        'no-restricted-syntax': ['error', ...CONSTANT_SELECTORS, ...FUNCTION_SELECTORS, ...VALUE_SELECTORS],
      },
    },
    {
      files: CONFIG_FILES,
      rules: { 'no-restricted-syntax': ['error', ...TYPE_SELECTORS] },
    },
  );
}
