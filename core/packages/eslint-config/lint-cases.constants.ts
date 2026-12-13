import type { ConformingLintCase, LintCase } from './lint-cases.types';

const RESTRICTED_SYNTAX = 'no-restricted-syntax';
const OUTBOUND = 'Outbound HTTP goes through';
const ENV = 'Read env only in the env module';

// A cold ESLint loads typescript-eslint and builds the TS program; in CI that passes 5s
export const ESLINT_WARM_UP_TIMEOUT_MS = 60_000;

export const VIOLATION_CASES: LintCase[] = [
  { fixture: 'else-return.ts', ruleId: 'no-else-return', messageIncludes: 'else' },
  { fixture: 'nested-ternary.ts', ruleId: 'no-nested-ternary', messageIncludes: 'ternary' },
  { fixture: 'module-constant.ts', ruleId: RESTRICTED_SYNTAX, messageIncludes: 'Module constant goes to' },
  { fixture: 'loose-type.ts', ruleId: RESTRICTED_SYNTAX, messageIncludes: 'Type goes to' },
  { fixture: 'error-message.ts', ruleId: RESTRICTED_SYNTAX, messageIncludes: 'Error message goes to' },
  { fixture: 'explicit-any.ts', ruleId: '@typescript-eslint/no-explicit-any', messageIncludes: 'any' },
  {
    fixture: 'floating-promise.ts',
    ruleId: '@typescript-eslint/no-floating-promises',
    messageIncludes: 'Promise',
  },
  { fixture: 'console-log.ts', ruleId: 'no-console', messageIncludes: 'console' },
  { fixture: 'eval-call.ts', ruleId: 'no-eval', messageIncludes: 'eval' },
  { fixture: 'loose-equality.ts', ruleId: 'eqeqeq', messageIncludes: '===' },
  {
    fixture: 'non-exhaustive-switch.ts',
    ruleId: '@typescript-eslint/switch-exhaustiveness-check',
    messageIncludes: 'closed',
  },
  { fixture: 'eslint-disable.ts', ruleId: null, messageIncludes: 'noInlineConfig' },
  {
    // The disable comment is ignored, so the rule it tried to silence still fires
    fixture: 'eslint-disable.ts',
    ruleId: RESTRICTED_SYNTAX,
    messageIncludes: 'Module constant goes to',
  },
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
  { fixture: 'outbound-fetch.ts', ruleId: 'no-restricted-globals', messageIncludes: OUTBOUND },
  { fixture: 'outbound-global-this.ts', ruleId: 'no-restricted-properties', messageIncludes: OUTBOUND },
  { fixture: 'outbound-import.ts', ruleId: 'no-restricted-imports', messageIncludes: OUTBOUND },
  { fixture: 'env-access.ts', ruleId: 'no-restricted-properties', messageIncludes: ENV },
  { fixture: 'env-destructure.ts', ruleId: 'no-restricted-properties', messageIncludes: ENV },
  { fixture: 'env-import.ts', ruleId: 'no-restricted-imports', messageIncludes: ENV },
  {
    // The outbound module lifts only the outbound group: reading env there still fails
    fixture: 'env-in-outbound.http.ts',
    ruleId: 'no-restricted-properties',
    messageIncludes: ENV,
  },
];

export const CONFORMING_CASES: ConformingLintCase[] = [
  { fixture: 'conforming.ts' },
  { fixture: 'conforming.constants.ts' },
  { fixture: 'conforming.types.ts' },
  { fixture: 'conforming-values.ts' },
  { fixture: 'conforming-outbound.http.ts' },
  { fixture: 'conforming.env.ts' },
];
