import { describe, expect, test } from 'vitest';

import { formatViolations } from './browser-a11y.rules';
import type { ViolationReport } from './browser-a11y.types';

describe('formatViolations', () => {
  const imageAlt: ViolationReport = {
    id: 'image-alt',
    impact: 'critical',
    help: 'Images must have alternative text',
    helpUrl: 'https://dequeuniversity.com/rules/axe/4.14/image-alt',
    nodes: [{ target: ['main > img'] }, { target: ['#logo'] }],
  };

  test('names each rule with its impact and help, then each element it flags', () => {
    expect(formatViolations([imageAlt])).toBe(
      [
        '1 accessibility violation of WCAG 2.2 AA (accessibility.md):',
        '- image-alt (critical): Images must have alternative text https://dequeuniversity.com/rules/axe/4.14/image-alt',
        '    main > img',
        '    #logo',
      ].join('\n'),
    );
  });

  test('counts every rule and says when axe gives no impact', () => {
    const label: ViolationReport = {
      id: 'label',
      impact: null,
      help: 'Form elements must have labels',
      helpUrl: 'https://dequeuniversity.com/rules/axe/4.14/label',
      nodes: [{ target: ['iframe', 'input'] }],
    };
    const message = formatViolations([imageAlt, label]);
    expect(message.split('\n')[0]).toBe('2 accessibility violations of WCAG 2.2 AA (accessibility.md):');
    expect(message).toContain('- label (no impact given): Form elements must have labels');
    expect(message).toContain('    iframe input');
  });
});
