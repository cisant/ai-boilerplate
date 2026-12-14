export type ConformingLintCase = {
  // Path under lint-fixtures/, which stands for apps/: web/ is a Next app, spa/ an app without next
  // (each one's package.json says which)
  fixture: string;
};

export type LintCase = ConformingLintCase & {
  ruleId: string;
  messageIncludes: string;
};
