import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { NODE_MANAGERS } from './node-runtime.constants.mjs';

export const HOOKS_DIR = dirname(fileURLToPath(import.meta.url));
export const GUARD = join(HOOKS_DIR, 'guard.mjs');
export const READONLY_BASH = join(HOOKS_DIR, 'readonly-bash.mjs');
export const NODE_ENV_HOOK = join(HOOKS_DIR, 'node-env.mjs');
export const PROJECT_ROOT = dirname(dirname(HOOKS_DIR));
export const SETTINGS = join(PROJECT_ROOT, '.claude', 'settings.json');
export const AUDITOR_AGENT = join(PROJECT_ROOT, '.claude', 'agents', 'auditor-padroes.md');
// The auditor frontmatter keeps its hook command on one single-quoted YAML line.
export const AGENT_HOOK_COMMAND_PATTERN = /^\s*command: '(.+)'$/m;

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

// A home folder of the test's own, with no manager variable leaking in from the developer's shell
export const isolatedNodeEnv = (home) => {
  const env = { ...GIT_ENV, HOME: home };
  for (const { rootEnv } of NODE_MANAGERS) delete env[rootEnv];
  return env;
};

// Every way the agent can start the Prisma CLI (security.md §7)
const PRISMA_RUNNERS = [
  'prisma',
  'pnpm exec prisma',
  'pnpm dlx prisma',
  'npx prisma',
  'npx prisma@7.10.1',
  'pnpm --filter @app/db exec prisma',
  'pnpm -F db exec prisma',
  './node_modules/.bin/prisma',
  'pnpm prisma',
  'npm exec -- prisma',
];
const PRISMA_DESTRUCTIVE = [
  'migrate reset --force',
  'migrate deploy',
  'migrate resolve --applied 20261214_init',
  'db push',
  'db execute --file x.sql',
  'migrate dev --accept-data-loss',
  'db pull --force-reset',
  '--schema prisma/schema.prisma migrate reset',
];
const PRISMA_ALLOWED = [
  'generate',
  'validate',
  'format',
  'migrate dev',
  'migrate dev --create-only --name rename_column',
  'migrate status',
  'migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma --script',
];
const withEveryRunner = (subcommands) =>
  PRISMA_RUNNERS.flatMap((runner) => subcommands.map((subcommand) => `${runner} ${subcommand}`));

const PRISMA_CLI_BLOCKED = [
  ...withEveryRunner(PRISMA_DESTRUCTIVE),
  'pnpm --filter @app/db exec prisma migrate reset --force && echo ok',
  'pnpm --filter prisma exec prisma db push',
  // The CLI's own guard gives in to this variable: the agent never sets it
  'PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION=sim pnpm db:migrate',
  'export PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION=sim',
  'env PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION=sim pnpm exec prisma generate',
  'FOO=1 PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION=1',
  'declare -x PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION=1',
];

// Only the program that runs counts: a commit message or an issue body that cites the command passes
const PRISMA_CLI_ALLOWED = [
  ...withEveryRunner(PRISMA_ALLOWED),
  'pnpm add -D prisma@7.10.1',
  'git commit -m "docs: explica prisma migrate reset"',
  'gh issue comment 5 --body "o dev roda pnpm exec prisma db push --accept-data-loss"',
  'echo PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION=sim',
];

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
  ...PRISMA_CLI_BLOCKED,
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
  ...PRISMA_CLI_ALLOWED,
];

// status:ready is a human approval: the agent never adds it, in any form (contract §3.2)
export const READY_LABEL_BLOCKED = [
  'gh issue edit 5 --add-label status:ready',
  'gh issue edit 5 --add-label=status:ready',
  'gh issue edit 5 --add-label "type:docs, Status:Ready"',
  'gh issue edit 5 --remove-label status:blocked --add-label status:ready',
  'gh issue create --title x --body y --label status:ready',
  'gh issue create -t x -b y -l status:ready',
  'gh issue create -t x -b y -lstatus:ready',
  'gh issue create -R acme/app -t x -b y --label=bug,status:ready',
  'echo ok && gh issue edit 5 --add-label status:ready',
  'gh issue list; gh issue edit 5 --add-label status:ready',
  "GH_TOKEN=x gh issue edit 5 --add-label 'status:ready'",
];

// What /next itself runs, and comments that only mention the label
export const READY_LABEL_ALLOWED = [
  'gh issue edit 5 --add-assignee @me --remove-label status:ready --add-label status:in-progress',
  'gh issue edit 5 --remove-label status:in-progress --add-label status:blocked --remove-assignee @me',
  'gh issue list --label status:ready --state open',
  'gh issue comment 5 --body "volta à fila quando um aprovador puser `status:ready` de novo"',
  'gh issue create --title x --body "fica como status:ready quando aprovada" --label status:draft',
  // The body of the issue is what was approved; its comments go through next-check.mjs comments
  'gh issue view 5',
  'gh issue view 5 --json title,body,labels',
  'node .claude/scripts/next-check.mjs comments 5',
];

// Other accounts' comments reach /next only through next-check.mjs comments (contract §3.2)
export const ISSUE_COMMENTS_ASKED = [
  'gh issue view 5 --comments',
  'gh issue view 5 -c',
  'gh issue view -R acme/app 5 --comments=true',
  'gh issue view 5 --json body,comments',
  'gh issue view 5 --json=comments --jq .comments',
  'gh issue list && gh issue view 5 --comments',
];

export const READY_LABEL_ASKED = [
  'sh -c "gh issue edit 5 --add-label status:ready"',
  'L=status:ready; gh issue edit 5 --add-label $L',
  'gh issue edit 5 --add-label $(echo status:ready)',
];

export const ASKED_ON_FEATURE_BRANCH = ['bash -c "git push origin main"', 'echo $(git push origin main)'];

// What /next runs without asking (contract §2 and §3.2), and the deny rules that must survive it
export const AUTONOMOUS_ALLOW = [
  'Bash(git switch main)',
  'Bash(git pull --ff-only)',
  'Bash(git push:*)',
  'Bash(gh issue edit:*)',
  'Bash(gh issue comment:*)',
  'Bash(gh issue create:*)',
  'Bash(gh pr create:*)',
  'Bash(gh pr merge:*)',
  'Bash(node .claude/scripts/next-check.mjs:*)',
  // `pnpm test:*` does not match a script whose name has a colon (`test:tooling`): each one by name
  'Bash(pnpm test:tooling:*)',
  'Bash(pnpm test:coverage:*)',
  'Bash(pnpm lint:root:*)',
  'Bash(pnpm format:check:*)',
  // The reads the contract (§1) and /review ask for; the guard keeps ls and rg inside the project
  'Bash(ls:*)',
  'Bash(rg:*)',
  'Bash(git rev-parse:*)',
  // The model compares the clock with the start the loop gives it (budget, contract §3.2)
  'Bash(date -u:*)',
];

// /review runs with the dev present, and these can run a program: `git fetch --upload-pack`, the
// hooks of an untrusted branch checked out by `git worktree add`
export const REVIEW_ASK = ['Bash(git fetch:*)', 'Bash(git worktree add:*)', 'Bash(git worktree remove:*)'];

// The Read tool reads files under the deny rules; `cat` through Bash would go around them
export const NOT_ALLOWED = ['Bash(cat:*)', 'Bash(git fetch:*)', 'Bash(git worktree add:*)'];

export const AUTONOMOUS_DENY = [
  'Bash(git push --force:*)',
  'Bash(git push -f:*)',
  'Bash(git push --force-with-lease:*)',
  'Bash(git push origin main:*)',
  'Bash(git push --no-verify:*)',
  'Bash(git commit --no-verify:*)',
];

// Run from main with no refspec: the current branch is the target
export const BLOCKED_ON_MAIN = ['git push', 'git push origin', 'git push -u origin'];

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
  'export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"; nvm use; pnpm lint',
];

export const WRITING_COMMANDS = [
  // Out of the list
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
  'export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"; nvm use; git status',
  // Chaining, redirection and substitution
  'git status; rm x',
  'git status && rm x',
  'git diff | sh',
  'git diff > out.txt',
  'git log $(touch x)',
  'git log `touch x`',
  'git log "$(touch x)"',
  'git status\nrm x',
  'git status &',
  // Expansions the shell does after the check
  'git diff --{output=x,stat}',
  'git diff --outp*',
  'git log =(touch x)',
  'git show ~/.ssh/id_rsa',
  'git diff ${HOME}',
  // Options and paths that write, run or read outside the repository
  'git diff --output=x',
  'git diff --output x',
  "git diff '--output=x'",
  'git diff --ext-diff',
  'git diff --no-index a b',
  'git diff /etc/passwd x',
  'git diff ../other/file x',
  'git show HEAD:.env',
  'git diff -- .env.local',
  'git log -- packages/.ENV',
  'git status "unclosed',
  // git grep options that read outside the index or run a pager, also abbreviated or clustered
  'git grep --untracked KEY',
  'git grep --untr KEY',
  'git grep --no-index KEY',
  'git grep --no-ind KEY',
  'git grep -O KEY',
  'git grep -Oless KEY',
  'git grep -iO KEY',
  'git grep --open-files-in-pager KEY',
  'git grep --open=less KEY',
  'git grep KEY -- .env',
  'git grep KEY -- ../other',
];

// A repository where git grep finds the tracked symbol and never the secrets beside it
export const GREP_SECRET = 'SECRET_VALUE';
export const GREP_SYMBOL = 'trackedSymbol';
export const GREP_REPO_FILES = [
  { path: 'tracked.mjs', content: `export const ${GREP_SYMBOL} = 1;\n`, tracked: true },
  { path: '.gitignore', content: '.env\n', tracked: true },
  { path: '.env', content: `${GREP_SECRET}=1\n`, tracked: false },
  { path: 'untracked.mjs', content: `// ${GREP_SECRET}\n`, tracked: false },
];
