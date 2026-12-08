export type ConformingLintCase = {
  fixture: string;
};

export type LintCase = ConformingLintCase & {
  // null for messages ESLint itself reports, such as an ignored eslint-disable comment
  ruleId: string | null;
  messageIncludes: string;
};
