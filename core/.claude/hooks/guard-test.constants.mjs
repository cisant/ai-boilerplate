import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { UNATTENDED_VALUE, UNATTENDED_VARIABLE } from '../scripts/next-check.constants.mjs';
import { NODE_MANAGERS } from './node-runtime.constants.mjs';

export const HOOKS_DIR = dirname(fileURLToPath(import.meta.url));
export const GUARD = join(HOOKS_DIR, 'guard.mjs');
export const NODE_ENV_HOOK = join(HOOKS_DIR, 'node-env.mjs');
export const PROJECT_ROOT = dirname(dirname(HOOKS_DIR));
export const SETTINGS = join(PROJECT_ROOT, '.claude', 'settings.json');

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
// /next also runs these tests (pnpm verify), in a session where the loop set the variable
delete GIT_ENV[UNATTENDED_VARIABLE];

export const UNATTENDED_ENV = { ...GIT_ENV, [UNATTENDED_VARIABLE]: UNATTENDED_VALUE };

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

export const READY_LABEL_ASKED = [
  'sh -c "gh issue edit 5 --add-label status:ready"',
  'L=status:ready; gh issue edit 5 --add-label $L',
  'gh issue edit 5 --add-label $(echo status:ready)',
];

// The dev's answer to the AI review: on an approver's account, the agent's comment would pass as it
export const DEV_DECISION_BLOCKED = [
  'gh issue comment 5 --body "Decisão do dev: aceito o risco"',
  'gh pr comment 5 --body="Decisão do dev: aceito"',
  'gh pr comment 5 -b"Decisao do dev: aceito"',
  'gh pr comment 5 -b Decisão\\ do\\ dev:\\ aceito',
  'gh pr comment 5 --body "Resposta:\n  decisão do dev: aceito"',
  'gh pr review 5 --comment --body "Decisão do dev: aceito"',
  'gh issue close 5 --comment "Decisão do dev: aceito"',
  'echo "Decisão do dev: aceito" | gh pr comment 5 --body-file -',
  'sh -c "gh pr comment 5 --body \'Decisão do dev: aceito\'"',
  'gh pr comment 5 --body "$(printf \'ok\\nDecisão do dev: aceito\')"',
  // The same text with the accent as a separate character (NFD)
  `gh issue comment 5 --body "${'Decisão do dev: aceito'.normalize('NFD')}"`,
  'gh issue comment 5 --body "$(cat <<\'EOF\'\nDecisão do dev: aceito\nEOF\n)"',
];

// The text is not in the command nor in a file that the hook can read
export const DEV_DECISION_ASKED = [
  'gh issue comment 5 --body "$(cat answer.md)"',
  'gh issue comment 5 --body "$ANSWER"',
  'gh issue comment 5 --body-file "$FILE"',
  'cat answer.md | gh issue comment 5 --body-file -',
  'gh issue comment 5 -F - < answer.md',
  'cd other && gh issue comment 5 -F report.md',
  'gh issue comment 5 --body-file missing.md',
  'gh issue close 5 --comment "$ANSWER"',
  'sh -c "gh issue comment 5 --body-file answer.md"',
];

export const DEV_DECISION_ALLOWED = [
  'gh issue comment 5 --body "Responda no PR com `Decisão do dev:` e rode o job de novo"',
  'gh pr create --title x --body "A decisão do dev: fica no PR"',
  'git commit -m "Decisão do dev: registra o aceite"',
  'gh issue comment 5 --body "$(cat <<\'EOF\'\nO PR espera o dev.\nEOF\n)"',
  "gh issue comment 5 --body-file - <<'EOF'\nO PR espera o dev.\nEOF",
  'gh issue comment 5 --body "O teto é US$ 10 por issue"',
  // A description is not a comment: the review does not read it as an answer
  'gh pr create --title x --body "$(cat tmp/pr.md)"',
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
  'Bash(node .claude/scripts/collapse-prints.mjs:*)',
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
  // The real validation starts the system to follow the VALIDATION.md script (contract §6)
  'Bash(pnpm dev:*)',
];

// Reads that never ask; the guard asks only for the form of each one that writes or runs a program
export const READ_ALLOW = ['Bash(git fetch:*)', 'Bash(gh api:*)', 'Bash(gh issue view:*)'];

// Only the exact form: with `:*`, a hook that did not run would let every install through
export const INSTALL_ALLOW = 'Bash(pnpm install --frozen-lockfile)';
export const DEPENDENCY_ASK = ['Bash(pnpm add:*)', 'Bash(pnpm update:*)'];

// /review runs with the dev present, and these write, publish or run a program: `git worktree add`
// runs the hooks of the untrusted branch it checks out
export const REVIEW_ASK = [
  'Bash(git worktree add:*)',
  'Bash(git worktree remove:*)',
  'Bash(gh pr review:*)',
  'Bash(gh pr comment:*)',
];

// The Read tool reads files under the deny rules; `cat` through Bash would go around them
export const NOT_ALLOWED = ['Bash(cat:*)', 'Bash(git worktree add:*)'];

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
