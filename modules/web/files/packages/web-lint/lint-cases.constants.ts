import type { ConformingLintCase, LintCase } from './lint-cases.types';

const RAW_HTML = 'Raw HTML is forbidden by default';
const PUBLIC_SECRET = 'never a secret or token';

// A cold ESLint loads typescript-eslint and builds the TS program; in CI that passes 5s
export const ESLINT_WARM_UP_TIMEOUT_MS = 60_000;

// The module's own rules have a case each. A rule of jsx-a11y-x or of the Next plugin has none: its
// plugin tests it. What is the module's is which apps get each plugin, proven by one case per plugin.
export const VIOLATION_CASES: LintCase[] = [
  // web-security.md §1, raw HTML and variables with a public prefix
  {
    fixture: 'web/components/raw-html-jsx.tsx',
    ruleId: 'web-security/no-raw-html',
    messageIncludes: RAW_HTML,
  },
  { fixture: 'web/lib/raw-html-props.ts', ruleId: 'web-security/no-raw-html', messageIncludes: RAW_HTML },
  { fixture: 'web/lib/raw-html-dom.ts', ruleId: 'web-security/no-raw-html', messageIncludes: RAW_HTML },
  { fixture: 'web/lib/raw-html-insert.ts', ruleId: 'web-security/no-raw-html', messageIncludes: RAW_HTML },
  {
    fixture: 'web/lib/raw-html-document-write.ts',
    ruleId: 'web-security/no-raw-html',
    messageIncludes: RAW_HTML,
  },
  {
    fixture: 'web/lib/public-secret-access.env.ts',
    ruleId: 'web-security/no-public-secret',
    messageIncludes: PUBLIC_SECRET,
  },
  {
    fixture: 'web/lib/public-secret-key.ts',
    ruleId: 'web-security/no-public-secret',
    messageIncludes: PUBLIC_SECRET,
  },
  // The Next plugin is on in an app that depends on next
  {
    fixture: 'web/components/next-image.tsx',
    ruleId: '@next/next/no-img-element',
    messageIncludes: '<Image />',
  },
  // spa/, an app without next, still gets the accessibility and web security rules
  { fixture: 'spa/components/a11y-content.tsx', ruleId: 'jsx-a11y-x/alt-text', messageIncludes: 'alt prop' },
  {
    fixture: 'spa/lib/public-secret-access.env.ts',
    ruleId: 'web-security/no-public-secret',
    messageIncludes: PUBLIC_SECRET,
  },
];

export const CONFORMING_CASES: ConformingLintCase[] = [
  { fixture: 'web/components/conforming.tsx' },
  { fixture: 'web/app/page.tsx' },
  { fixture: 'web/lib/conforming.env.ts' },
  // A plain <img> and <a> to an internal page, which the Next plugin fails: it is off without next
  { fixture: 'spa/components/conforming.tsx' },
];
