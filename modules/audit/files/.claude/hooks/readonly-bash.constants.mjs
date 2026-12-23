// What the auditor may run through Bash. Reading a file goes through the Read tool, which the project
// guard and the `deny` rules already cover; searching text goes through git grep, which reads only
// tracked files and so never an ignored .env.
export const GIT_READ_SUBCOMMANDS = ['status', 'diff', 'show', 'log', 'ls-files', 'grep'];

// --output writes a file; --ext-diff runs an external program; --no-index reads files outside git
// (an .env, say), around the deny rules. Git rejects abbreviated long options, so the match is exact.
export const GIT_BLOCKED_OPTIONS = ['--output', '--ext-diff', '--no-index'];
export const GIT_BLOCKED_OPTION_PREFIX = '--output=';

// git grep options that read untracked files or files outside git, or run a pager. Unlike git diff,
// git grep takes an unambiguous abbreviation (`--untr`), so a prefix of these counts, and `-O` also
// works inside a cluster of short options (`-iO`).
export const GIT_GREP_BLOCKED_LONG_OPTIONS = ['--untracked', '--no-index', '--open-files-in-pager'];
export const GIT_GREP_PAGER_SHORT_OPTION = 'O';

// Absolute path, ~, or a .. segment (also as an option value, `--x=/a` or `-O/a`). With a path
// outside the repository, git diff switches to --no-index on its own.
export const OUTSIDE_REPOSITORY_PATTERN = /(^|=|^-[A-Za-z])[/~]|(^|[/=])\.\.(\/|$)/;

// A secrets file named directly, except .env.example. Case-insensitive: macOS file systems are.
export const ENV_FILE_PATTERN = /(^|[/:=]|^-[A-Za-z])\.env(?!\.example$)(\.|$)/i;

// A line break separates commands and, after a backslash, joins argument pieces the check would
// see apart (`--out\<newline>put`).
export const LINE_BREAK_PATTERN = /[\n\r]/;

// The only package scripts the auditor runs, exactly as written here: one more word (a flag, a filter,
// a second script) is refused, whatever the manager.
export const READ_SCRIPTS = ['lint', 'typecheck'];
// How each package manager runs a script. The form without `run` stays out where the manager has none
// (npm) or may take the name for a command of its own (bun).
export const SCRIPT_RUNNERS = ['pnpm', 'pnpm run', 'npm run', 'yarn', 'yarn run', 'bun run'];
export const PACKAGE_MANAGERS = [...new Set(SCRIPT_RUNNERS.map((runner) => runner.split(' ')[0]))];

// Outside quotes, each of these chains, redirects or substitutes a command, or is expanded by the
// shell after this check (braces and globs: `--{output=x,stat}` becomes `--output=x`).
export const SHELL_SPECIAL_CHARS = [
  ';',
  '&',
  '|',
  '<',
  '>',
  '(',
  ')',
  '$',
  '`',
  '{',
  '}',
  '*',
  '?',
  '[',
  ']',
];

export const MESSAGES = {
  prefix: 'Bloqueado: o auditor é somente leitura.',
  allowed: 'Comando de leitura do auditor.',
  empty: 'Comando vazio ou ausente.',
  shell: 'Encadeamento, redirecionamento, expansão ou substituição de comando não é permitido.',
  gitSubcommand: (subcommand) => `git ${subcommand} fora da lista: só ${GIT_READ_SUBCOMMANDS.join(', ')}.`,
  gitOption: (option) => `A opção ${option} não é permitida ao auditor.`,
  outsidePath: (path) => `Caminho fora do repositório não é permitido: ${path}.`,
  envFile: (path) => `Arquivo .env não é lido pelo auditor: ${path}.`,
  script: `Do gerenciador de pacotes, só os scripts ${READ_SCRIPTS.join(' e ')}, sem argumentos (\`pnpm lint\`, \`npm run lint\`).`,
  program: (program) =>
    `${program} fora da lista. Para ler arquivo, use Read; para buscar texto, \`git grep\`; para listar arquivos, \`git ls-files\`.`,
};
