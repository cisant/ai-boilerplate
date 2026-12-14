import type { ConformingLintCase, LintCase } from './lint-cases.types';

const SEMANTICS = 'web/components/a11y-semantics.tsx';
const KEYBOARD = 'web/components/a11y-keyboard.tsx';
const FORMS = 'web/components/a11y-forms.tsx';
const CONTENT = 'web/components/a11y-content.tsx';
const ASSETS = 'web/components/next-assets.tsx';
const PAGE = 'web/pages/about.tsx';
const DOCUMENT = 'web/pages/_document.tsx';
const NAVIGATION = 'web/lib/navigation.ts';
const RAW_HTML = 'Raw HTML is forbidden by default';
const PUBLIC_SECRET = 'never a secret or token';

// A cold ESLint loads typescript-eslint and builds the TS program; in CI that passes 5s
export const ESLINT_WARM_UP_TIMEOUT_MS = 60_000;

// Each rule the module turns on has a case here; a test fails when one is missing
export const VIOLATION_CASES: LintCase[] = [
  // accessibility.md §1, structure and semantics
  { fixture: SEMANTICS, ruleId: 'jsx-a11y-x/aria-role', messageIncludes: 'valid, non-abstract ARIA role' },
  { fixture: SEMANTICS, ruleId: 'jsx-a11y-x/aria-props', messageIncludes: 'invalid ARIA attribute' },
  { fixture: SEMANTICS, ruleId: 'jsx-a11y-x/aria-proptypes', messageIncludes: 'must be a boolean' },
  {
    fixture: SEMANTICS,
    ruleId: 'jsx-a11y-x/aria-unsupported-elements',
    messageIncludes: 'does not support ARIA',
  },
  { fixture: SEMANTICS, ruleId: 'jsx-a11y-x/role-has-required-aria-props', messageIncludes: 'aria-checked' },
  { fixture: SEMANTICS, ruleId: 'jsx-a11y-x/role-supports-aria-props', messageIncludes: 'is not supported' },
  { fixture: SEMANTICS, ruleId: 'jsx-a11y-x/no-redundant-roles', messageIncludes: 'redundant' },
  {
    fixture: SEMANTICS,
    ruleId: 'jsx-a11y-x/no-interactive-element-to-noninteractive-role',
    messageIncludes: 'non-interactive roles',
  },
  {
    fixture: SEMANTICS,
    ruleId: 'jsx-a11y-x/no-noninteractive-element-to-interactive-role',
    messageIncludes: 'interactive roles',
  },
  {
    fixture: SEMANTICS,
    ruleId: 'jsx-a11y-x/heading-has-content',
    messageIncludes: 'Headings must have content',
  },
  { fixture: SEMANTICS, ruleId: 'jsx-a11y-x/scope', messageIncludes: '<th>' },
  // §5, in the semantics fixture: nothing blinks
  { fixture: SEMANTICS, ruleId: 'jsx-a11y-x/no-distracting-elements', messageIncludes: '<marquee>' },
  {
    fixture: KEYBOARD,
    ruleId: 'jsx-a11y-x/aria-activedescendant-has-tabindex',
    messageIncludes: 'aria-activedescendant',
  },
  { fixture: 'web/app/layout.tsx', ruleId: 'jsx-a11y-x/html-has-lang', messageIncludes: 'lang prop' },
  // accessibility.md §2, keyboard and focus
  {
    fixture: KEYBOARD,
    ruleId: 'jsx-a11y-x/click-events-have-key-events',
    messageIncludes: 'keyboard listener',
  },
  { fixture: KEYBOARD, ruleId: 'jsx-a11y-x/mouse-events-have-key-events', messageIncludes: 'onFocus' },
  { fixture: KEYBOARD, ruleId: 'jsx-a11y-x/interactive-supports-focus', messageIncludes: 'must be tabbable' },
  {
    fixture: KEYBOARD,
    ruleId: 'jsx-a11y-x/no-noninteractive-element-interactions',
    messageIncludes: 'Non-interactive elements',
  },
  { fixture: KEYBOARD, ruleId: 'jsx-a11y-x/no-static-element-interactions', messageIncludes: 'non-native' },
  { fixture: KEYBOARD, ruleId: 'jsx-a11y-x/no-noninteractive-tabindex', messageIncludes: 'tabIndex' },
  { fixture: KEYBOARD, ruleId: 'jsx-a11y-x/tabindex-no-positive', messageIncludes: 'positive' },
  { fixture: KEYBOARD, ruleId: 'jsx-a11y-x/no-access-key', messageIncludes: 'access key' },
  { fixture: KEYBOARD, ruleId: 'jsx-a11y-x/no-autofocus', messageIncludes: 'autoFocus' },
  // accessibility.md §3, forms
  { fixture: FORMS, ruleId: 'jsx-a11y-x/label-has-associated-control', messageIncludes: 'form label' },
  { fixture: FORMS, ruleId: 'jsx-a11y-x/autocomplete-valid', messageIncludes: 'autocomplete' },
  // accessibility.md §4, content and media
  { fixture: CONTENT, ruleId: 'jsx-a11y-x/alt-text', messageIncludes: 'alt prop' },
  { fixture: CONTENT, ruleId: 'jsx-a11y-x/img-redundant-alt', messageIncludes: 'Redundant alt' },
  { fixture: CONTENT, ruleId: 'jsx-a11y-x/anchor-has-content', messageIncludes: 'Anchors must have content' },
  { fixture: CONTENT, ruleId: 'jsx-a11y-x/anchor-is-valid', messageIncludes: 'valid, navigable address' },
  { fixture: CONTENT, ruleId: 'jsx-a11y-x/iframe-has-title', messageIncludes: 'unique title' },
  { fixture: CONTENT, ruleId: 'jsx-a11y-x/media-has-caption', messageIncludes: 'captions' },
  // The Next plugin: scripts, styles, fonts and images
  { fixture: ASSETS, ruleId: '@next/next/inline-script-id', messageIncludes: 'must specify an `id`' },
  { fixture: ASSETS, ruleId: '@next/next/next-script-for-ga', messageIncludes: 'GoogleTagManager' },
  { fixture: ASSETS, ruleId: '@next/next/no-sync-scripts', messageIncludes: 'Synchronous scripts' },
  { fixture: ASSETS, ruleId: '@next/next/no-unwanted-polyfillio', messageIncludes: 'Polyfill.io' },
  { fixture: ASSETS, ruleId: '@next/next/no-css-tags', messageIncludes: 'stylesheets' },
  { fixture: ASSETS, ruleId: '@next/next/google-font-display', messageIncludes: 'font-display' },
  { fixture: ASSETS, ruleId: '@next/next/google-font-preconnect', messageIncludes: 'preconnect' },
  { fixture: ASSETS, ruleId: '@next/next/no-img-element', messageIncludes: '<Image />' },
  {
    fixture: 'web/components/next-head.tsx',
    ruleId: '@next/next/no-script-component-in-head',
    messageIncludes: 'next/head',
  },
  // The Next plugin: pages, the document and the app router
  { fixture: PAGE, ruleId: '@next/next/no-document-import-in-page', messageIncludes: 'next/document' },
  { fixture: PAGE, ruleId: '@next/next/no-typos', messageIncludes: 'getStaticProps' },
  { fixture: PAGE, ruleId: '@next/next/no-page-custom-font', messageIncludes: 'Custom fonts' },
  { fixture: PAGE, ruleId: '@next/next/no-html-link-for-pages', messageIncludes: '<Link />' },
  { fixture: DOCUMENT, ruleId: '@next/next/no-head-import-in-document', messageIncludes: 'next/head' },
  { fixture: DOCUMENT, ruleId: '@next/next/no-title-in-document-head', messageIncludes: '<title>' },
  { fixture: DOCUMENT, ruleId: '@next/next/no-duplicate-head', messageIncludes: 'multiple instances' },
  { fixture: DOCUMENT, ruleId: '@next/next/no-styled-jsx-in-document', messageIncludes: 'styled-jsx' },
  {
    fixture: 'web/app/dashboard/page.tsx',
    ruleId: '@next/next/no-async-client-component',
    messageIncludes: 'Client Components',
  },
  {
    fixture: NAVIGATION,
    ruleId: '@next/next/no-location-assign-relative-destination',
    messageIncludes: 'location.assign',
  },
  {
    fixture: NAVIGATION,
    ruleId: '@next/next/no-assign-module-variable',
    messageIncludes: 'variable `module`',
  },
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
