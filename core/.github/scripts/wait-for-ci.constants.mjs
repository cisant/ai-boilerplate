// Same check as REQUIRED_CHECK in .claude/scripts/next-check.constants.mjs; a test keeps them equal.
// Not imported from there: the workflow runs a copy of this folder alone.
export const CI_CHECK = 'ci-ok';
// Only a check run of GitHub Actions counts: another app could post one with the same name
export const CI_APP = 'github-actions';
export const COMMIT_SHA = /^[0-9a-f]{40}$/;

export const POLL_INTERVAL_MS = 15_000;
// The job of ai-review.yml has 60 minutes: this leaves 30 for the review itself
export const WAIT_LIMIT_MS = 30 * 60_000;
export const GH_TIMEOUT_MS = 15_000;
// A network failure passes; a token without permission does not, and would waste the whole wait
export const MAX_READ_FAILURES = 5;

export const checkRunsArgs = (sha) => [
  'api',
  `repos/{owner}/{repo}/commits/${sha}/check-runs?check_name=${CI_CHECK}`,
];

const RERUN = 'Com o CI verde neste commit, rode de novo o job review.';

export const MESSAGES = {
  usage: 'Uso: node wait-for-ci.mjs <sha completo do head do PR>',
  passed: `CI: ${CI_CHECK} verde. A revisão começa.`,
  failed: (conclusion) =>
    `CI: ${CI_CHECK} terminou em ${conclusion}. A revisão não rodou: ela só julga um commit com o CI verde. ${RERUN}`,
  timedOut: `CI: ${CI_CHECK} não terminou no prazo de espera. A revisão não rodou. ${RERUN}`,
  unreadable: (detail) => `CI: não foi possível ler o check ${CI_CHECK} (${detail}). A revisão não rodou.`,
};
