import type { ConformingLintCase, LintCase } from './lint-cases.types';

const OUTBOUND = 'Outbound HTTP goes through';
const ENV = 'Read env only in the env module';

// A cold ESLint loads typescript-eslint and builds the TS program; in CI that passes 5s
export const ESLINT_WARM_UP_TIMEOUT_MS = 60_000;

export const VIOLATION_CASES: LintCase[] = [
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
    ruleId: 'no-console',
    messageIncludes: 'console',
  },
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
  { fixture: 'conforming-outbound.http.ts' },
  { fixture: 'conforming.env.ts' },
];
