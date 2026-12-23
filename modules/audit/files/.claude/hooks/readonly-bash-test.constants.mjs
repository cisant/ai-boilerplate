import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HOOKS_DIR = dirname(fileURLToPath(import.meta.url));
export const READONLY_BASH = join(HOOKS_DIR, 'readonly-bash.mjs');
export const AUDITOR_AGENT = join(dirname(HOOKS_DIR), 'agents', 'auditor-padroes.md');
// The auditor frontmatter keeps its hook command on one single-quoted YAML line.
export const AGENT_HOOK_COMMAND_PATTERN = /^\s*command: '(.+)'$/m;

// Isolates the temporary repository from the developer's global git config
export const GIT_ENV = {
  ...process.env,
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'Hook Test',
  GIT_AUTHOR_EMAIL: 'hook-test@example.invalid',
  GIT_COMMITTER_NAME: 'Hook Test',
  GIT_COMMITTER_EMAIL: 'hook-test@example.invalid',
};

export const READ_ONLY_COMMANDS = [
  'git status --porcelain',
  'git diff --name-only main...HEAD',
  'git diff --stat HEAD~1',
  'git log --oneline -5 --format="%h %s"',
  'git show HEAD:package.json',
  'git ls-files packages',
  "git diff main...HEAD -- 'packages/*.ts'",
  'git diff main...HEAD -- .env.example',
  'git grep -n checkAuditorCommand',
  "git grep -n -e 'pnpm lint' -- '*.mjs'",
  'git grep -l --cached TODO',
  'git grep -n -e foo --or -e bar',
  'git grep --no-untracked foo',
  'pnpm lint',
  'pnpm typecheck',
  'pnpm run lint',
  'npm run lint',
  'npm run typecheck',
  'yarn lint',
  'yarn run typecheck',
  'bun run lint',
];

export const BLOCKED_COMMANDS = {
  'out of the list': [
    '',
    'git commit -m x',
    'git push origin feat/x',
    'git checkout main',
    'git -C ../other log',
    'pnpm install',
    'pnpm test',
    'pnpm lint --fix',
    'pnpm --filter @acme/web run lint',
    'rm file.ts',
    'cat package.json',
    'find . -delete',
    'curl https://example.com',
    'node script.mjs',
  ],
  'any other script or form of a package manager': [
    'npm run verify',
    'npm run build',
    'npm run lint -- --fix',
    'npm run lint --prefix ../other',
    'npm --prefix ../other run lint',
    'npm run lint typecheck',
    'npm run',
    'npm lint',
    'npm install',
    'npm test',
    'npm exec eslint',
    "npm 'run lint'",
    'npx eslint .',
    'pnpm run lint --fix',
    'pnpm exec eslint .',
    'yarn add x',
    'yarn lint --fix',
    'bun lint',
    'bun run script.ts',
  ],
  'chaining, redirection and substitution': [
    'git status; rm x',
    'git status && rm x',
    'git diff | sh',
    'git diff > out.txt',
    'git log $(touch x)',
    'git log `touch x`',
    'git log "$(touch x)"',
    'git status\nrm x',
    'git status &',
    'git status "unclosed',
    'npm run lint && rm x',
    '. "$NVM_DIR/nvm.sh"; nvm use; pnpm lint',
  ],
  'expansions the shell does after the check': [
    'git diff --{output=x,stat}',
    'git diff --outp*',
    'git log =(touch x)',
    'git show ~/.ssh/id_rsa',
    'git diff ${HOME}',
  ],
  'options that write or run a program': [
    'git diff --output=x',
    'git diff --output x',
    "git diff '--output=x'",
    'git diff --ext-diff',
  ],
  'paths outside the repository': [
    'git diff --no-index a b',
    'git diff /etc/passwd x',
    'git diff ../other/file x',
    'git grep KEY -- ../other',
  ],
  '.env files': [
    'git show HEAD:.env',
    'git diff -- .env.local',
    'git log -- packages/.ENV',
    'git grep KEY -- .env',
  ],
  // Also abbreviated or clustered
  'git grep options that read outside the index or run a pager': [
    'git grep --untracked KEY',
    'git grep --untr KEY',
    'git grep --no-index KEY',
    'git grep --no-ind KEY',
    'git grep -O KEY',
    'git grep -Oless KEY',
    'git grep -iO KEY',
    'git grep --open-files-in-pager KEY',
    'git grep --open=less KEY',
  ],
};

// A repository where git grep finds the tracked symbol and never the secrets beside it
export const GREP_SECRET = 'SECRET_VALUE';
export const GREP_SYMBOL = 'trackedSymbol';
export const GREP_REPO_FILES = [
  { path: 'tracked.mjs', content: `export const ${GREP_SYMBOL} = 1;\n`, tracked: true },
  { path: '.gitignore', content: '.env\n', tracked: true },
  { path: '.env', content: `${GREP_SECRET}=1\n`, tracked: false },
  { path: 'untracked.mjs', content: `// ${GREP_SECRET}\n`, tracked: false },
];
