export const COMMIT_TYPES = [
  'feat',
  'fix',
  'docs',
  'style',
  'refactor',
  'perf',
  'test',
  'build',
  'ci',
  'chore',
  'revert',
];
export const HEADER_MAX_LENGTH = 100;
export const HEADER_PATTERN = new RegExp(`^(${COMMIT_TYPES.join('|')})(\\([a-z0-9./-]+\\))?!?: \\S`);
// `Refs: #42` (issue) or `Refs: some-slug` (demand without an issue, assisted mode)
export const REFS_FOOTER = /^Refs: (#\d+|[a-z0-9][a-z0-9-]*)$/m;
// Messages git writes itself, and the ones `git commit --fixup` prepares for an autosquash
export const GENERATED_PREFIXES = ['Merge ', 'Revert "', 'fixup! ', 'squash! ', 'amend! '];

export const MESSAGES = {
  header: `Cabeçalho fora do Conventional Commits. Formato: <tipo>(<escopo>): <descrição>, com tipo em ${COMMIT_TYPES.join(', ')}.`,
  headerLength: `Cabeçalho com mais de ${HEADER_MAX_LENGTH} caracteres.`,
  refs: 'Falta o rodapé Refs: #<issue> (ou Refs: <slug> sem issue), depois de uma linha em branco.',
  help: 'Exemplo:\n\n  feat(api): grava o evento de contato\n\n  Refs: #42\n\n(.sdd/EXECUTION-CONTRACT.md §5)',
};
