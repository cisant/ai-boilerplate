export const SKIPPED_DIRECTORIES = ['node_modules', '.git', '.turbo', 'dist', 'coverage', '.next'];
export const SKIPPED_PATHS = [
  // Past demands are history: a link that was true when the record was written stays as it was
  /^\.sdd\/features\/\d{4}-\d{2}-\d{2}-/,
  // Other Claude Code sessions' worktrees: another branch's files, not this tree's
  /^\.claude\/worktrees\//,
  // Scratch files outside Git, such as a PR body whose links are relative to the repository on GitHub
  /^tmp\//,
];
export const MARKDOWN_LINK = /\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
// CLAUDE.md imports: a line that is only `@path`
export const CLAUDE_IMPORT = /^@(\S+)$/gm;
export const EXTERNAL_TARGET = /^(?:[a-z][a-z0-9+.-]*:|#)/i;

export const MESSAGES = {
  ok: (count) => `Links da documentação: ${count} conferidos, todos apontam para arquivos que existem.\n`,
  broken: 'Links da documentação que apontam para arquivo inexistente:',
  fix: 'Corrija o link ou o caminho no mesmo PR (.sdd/EXECUTION-CONTRACT.md §5).',
};
