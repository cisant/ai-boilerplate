// Public API of the package
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { WCAG_22_AA_TAGS } from './browser-a11y.constants';
import { formatViolations } from './browser-a11y.rules';

export { WCAG_22_AA_TAGS } from './browser-a11y.constants';
export { formatViolations } from './browser-a11y.rules';
export type { Violation, ViolationReport } from './browser-a11y.types';

/**
 * Runs axe on the page as it is now, with the WCAG 2.2 AA rules, and throws with the list of
 * violations when there is any. Call it after the page reached the state to check.
 */
export async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags([...WCAG_22_AA_TAGS]).analyze();
  if (violations.length > 0) throw new Error(formatViolations(violations));
}
