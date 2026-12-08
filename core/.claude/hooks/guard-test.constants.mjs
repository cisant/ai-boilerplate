import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HOOKS_DIR = dirname(fileURLToPath(import.meta.url));
export const GUARD = join(HOOKS_DIR, 'guard.mjs');
export const READONLY_BASH = join(HOOKS_DIR, 'readonly-bash.mjs');

// Isolates the temporary repositories from the developer's global git config
export const GIT_ENV = {
  ...process.env,
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'Hook Test',
  GIT_AUTHOR_EMAIL: 'hook-test@example.invalid',
  GIT_COMMITTER_NAME: 'Hook Test',
  GIT_COMMITTER_EMAIL: 'hook-test@example.invalid',
};

// Run from a feature branch, so only the refspec can make these reach main
export const BLOCKED_ON_FEATURE_BRANCH = [
  'git push origin main',
  'git push origin HEAD:main',
  'git push origin feat/x:main',
  'git push origin feat/x:refs/heads/main',
  'git push origin +feat/x',
  'git push --force origin feat/x',
  'git push -f origin feat/x',
  'git push --force-with-lease origin feat/x',
  'git push --all origin',
  'git push --mirror origin',
  'git push --no-verify origin feat/x',
  'git -C . push origin main',
  'FOO=1 git push origin main',
  'echo ok && git push origin main',
  'git push origin "main"',
  'git push origin master',
  'git commit --no-verify -m "x"',
  'git commit -nm "x"',
  'git config core.hooksPath /dev/null',
  'cat .env',
  'cp ./.env.local /tmp/x',
  'source .env.production',
  "grep SECRET '.env'",
];

export const ALLOWED_ON_FEATURE_BRANCH = [
  'git push origin feat/x',
  'git push -u origin feat/x',
  'git push',
  'git status',
  'git commit -m "feat(core): explica o push na main"',
  'git config core.hooksPath .githooks',
  'cat .env.example',
  'echo $NODE_ENV',
  'node -e "process.env.HOME"',
];

export const ASKED_ON_FEATURE_BRANCH = ['bash -c "git push origin main"', 'echo $(git push origin main)'];

// Run from main with no refspec: the current branch is the target
export const BLOCKED_ON_MAIN = ['git push', 'git push origin', 'git push -u origin'];

export const READ_ONLY_COMMANDS = [
  'git status --porcelain',
  'git diff --name-only main...HEAD',
  'git -C ../other log --oneline -5',
  'rg -n "queryRawUnsafe" packages',
  'git diff main...HEAD | head -50',
  'pnpm lint',
  'pnpm -s typecheck',
  'pnpm --filter @acme/web run lint',
  'export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"; nvm use >/dev/null; pnpm lint',
  'find . -name "*.ts" -not -path "*/node_modules/*"',
];

export const WRITING_COMMANDS = [
  'git commit -m x',
  'git push origin feat/x',
  'git checkout main',
  'pnpm install',
  'pnpm add left-pad',
  'pnpm test',
  'rm file.ts',
  'echo x > file.ts',
  'cat a >> b',
  'find . -delete',
  'find . -name x -exec rm {} ;',
  'curl https://example.com',
  'rg foo $(touch x)',
  'node script.mjs',
  'sed -i "" s/a/b/ file.ts',
];
