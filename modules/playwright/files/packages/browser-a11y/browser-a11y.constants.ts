// The axe rule tags of WCAG 2.2 level AA, cumulative: A and AA of 2.0, 2.1 and 2.2. Best-practice
// rules are not WCAG and stay out.
export const WCAG_22_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] as const;

export const SPEC_FILES = '*.spec.ts';
export const RESULTS_DIR = 'node_modules/.cache/playwright';
export const BROWSER_PROJECT = 'chromium';

export const MESSAGES = {
  violations: (count: number) =>
    `${count} accessibility violation${count === 1 ? '' : 's'} of WCAG 2.2 AA (accessibility.md):`,
  noImpact: 'no impact given',
};
