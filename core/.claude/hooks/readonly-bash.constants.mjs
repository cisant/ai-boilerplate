export const READ_ONLY_GIT = [
  'status',
  'diff',
  'show',
  'log',
  'ls-files',
  'rev-parse',
  'merge-base',
  'blame',
  'grep',
];

export const READ_ONLY_PROGRAMS = [
  'rg',
  'grep',
  'ls',
  'wc',
  'head',
  'tail',
  'cat',
  'sort',
  'uniq',
  'jq',
  'pwd',
];

// find is read-only until one of these runs or writes something
export const FIND_ACTIONS = [
  '-exec',
  '-execdir',
  '-ok',
  '-okdir',
  '-delete',
  '-fprint',
  '-fprint0',
  '-fprintf',
  '-fls',
];

// Scripts from package.json that only read (contract §6)
export const READ_ONLY_SCRIPTS = ['lint', 'lint:root', 'typecheck', 'format:check', 'check:doc-refs'];
export const PNPM_FLAGS_WITH_VALUE = ['--filter', '-F', '--dir', '-C'];

// Switching to the Node of .nvmrc before running the read-only scripts
export const NVM_SETUP = [/^export$/, /^\.$/, /^source$/, /^nvm$/];
export const NVM_ARGUMENTS = /^(NVM_DIR=\S+|\S*nvm\.sh|use|--silent|>\/dev\/null)$/;

// Redirection, command substitution and process substitution can write or hide a second command
export const UNSAFE_SHELL = /[<>`]|\$\(/;

export const MESSAGE =
  'Bloqueado: o auditor é somente leitura. Comandos permitidos: git status, diff, show, log, ls-files, rev-parse, merge-base, blame, grep; rg, grep, ls, cat, head, tail, wc, sort, uniq, jq, find sem ações; pnpm lint, typecheck, format:check, check:doc-refs.';
