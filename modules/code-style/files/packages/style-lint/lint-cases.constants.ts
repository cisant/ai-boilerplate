import type { ConformingLintCase, LintCase } from './lint-cases.types';

const RESTRICTED_SYNTAX = 'no-restricted-syntax';

// A cold ESLint loads typescript-eslint and builds the TS program; in CI that passes 5s
export const ESLINT_WARM_UP_TIMEOUT_MS = 60_000;

export const VIOLATION_CASES: LintCase[] = [
  { fixture: 'else-return.ts', ruleId: 'no-else-return', messageIncludes: 'else' },
  { fixture: 'nested-ternary.ts', ruleId: 'no-nested-ternary', messageIncludes: 'ternary' },
  { fixture: 'param-reassign.ts', ruleId: 'no-param-reassign', messageIncludes: 'parameter' },
  { fixture: 'prefer-const.ts', ruleId: 'prefer-const', messageIncludes: 'const' },
  {
    fixture: 'type-import.ts',
    ruleId: '@typescript-eslint/consistent-type-imports',
    messageIncludes: 'type',
  },
  { fixture: 'module-constant.ts', ruleId: RESTRICTED_SYNTAX, messageIncludes: 'Module constant goes to' },
  { fixture: 'loose-type.ts', ruleId: RESTRICTED_SYNTAX, messageIncludes: 'Type goes to' },
  { fixture: 'error-message.ts', ruleId: RESTRICTED_SYNTAX, messageIncludes: 'Error message goes to' },
  {
    fixture: 'function-in-constants.constants.ts',
    ruleId: RESTRICTED_SYNTAX,
    messageIncludes: 'declare no function',
  },
  {
    fixture: 'function-in-constants.constants.ts',
    ruleId: '@typescript-eslint/naming-convention',
    messageIncludes: 'UPPER_CASE',
  },
  {
    fixture: 'zod-without-satisfies.constants.ts',
    ruleId: RESTRICTED_SYNTAX,
    messageIncludes: 'Object Zod schema declares its type',
  },
  { fixture: 'date-from-string.ts', ruleId: RESTRICTED_SYNTAX, messageIncludes: 'Date from a string' },
  { fixture: 'date-local-parts.ts', ruleId: RESTRICTED_SYNTAX, messageIncludes: 'Date from a string' },
  { fixture: 'date-local-getter.ts', ruleId: RESTRICTED_SYNTAX, messageIncludes: 'Date from a string' },
  { fixture: 'money-float.types.ts', ruleId: RESTRICTED_SYNTAX, messageIncludes: 'Money is never a float' },
  { fixture: 'money-parse-float.ts', ruleId: RESTRICTED_SYNTAX, messageIncludes: 'Money is never a float' },
  { fixture: 'text-case-compare.ts', ruleId: RESTRICTED_SYNTAX, messageIncludes: 'Compare text' },
];

export const CONFORMING_CASES: ConformingLintCase[] = [
  { fixture: 'conforming.ts' },
  { fixture: 'conforming.constants.ts' },
  { fixture: 'conforming.types.ts' },
  { fixture: 'conforming-values.ts' },
];
