import { MESSAGES } from './browser-a11y.constants';
import type { ViolationReport } from './browser-a11y.types';

const describeViolation = ({ id, impact, help, helpUrl, nodes }: ViolationReport): string => {
  const targets = nodes.map(({ target }) => `    ${target.join(' ')}`);
  return [`- ${id} (${impact ?? MESSAGES.noImpact}): ${help} ${helpUrl}`, ...targets].join('\n');
};

/** The failure message for the violations axe found: one line per rule, then each element it flags. */
export function formatViolations(violations: readonly ViolationReport[]): string {
  return [MESSAGES.violations(violations.length), ...violations.map(describeViolation)].join('\n');
}
