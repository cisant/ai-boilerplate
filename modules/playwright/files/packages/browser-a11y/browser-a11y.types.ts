import type AxeBuilder from '@axe-core/playwright';

export type AxeResults = Awaited<ReturnType<AxeBuilder['analyze']>>;

export type Violation = AxeResults['violations'][number];

/** What the failure message shows of a violation: the rule, its impact and help, and where it is. */
export type ViolationReport = Pick<Violation, 'id' | 'impact' | 'help' | 'helpUrl'> & {
  nodes: readonly Pick<Violation['nodes'][number], 'target'>[];
};
