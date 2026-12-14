export type ConformingLintCase = {
  // Path under lint-fixtures/, where web/ stands for one Next app of apps/
  fixture: string;
};

export type LintCase = ConformingLintCase & {
  ruleId: string;
  messageIncludes: string;
};
