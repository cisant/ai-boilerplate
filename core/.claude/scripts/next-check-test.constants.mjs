import { chmodSync, writeFileSync } from 'node:fs';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const NEXT_CHECK = join(dirname(fileURLToPath(import.meta.url)), 'next-check.mjs');

// Stands in for gh: answers each fixed read from an environment variable, or fails on FAKE_GH_FAIL
// (every read) and FAKE_GH_LABELS_FAIL (only the labels of an issue).
const FAKE_GH = `#!/bin/sh
[ -n "$FAKE_GH_FAIL" ] && { echo "$FAKE_GH_FAIL" >&2; exit 1; }
case "$*" in
  *rules/branches/main*) printf '%s' "$FAKE_GH_RULES" ;;
  *branches/main*) printf '%s' "$FAKE_GH_BRANCH" ;;
  *contents/.sdd/PROJECT-BRIEF.md*) printf '%s' "$FAKE_GH_BRIEF" ;;
  *issues/*/events*) printf '%s' "$FAKE_GH_EVENTS" ;;
  *issues/*/comments*) printf '%s' "$FAKE_GH_COMMENTS" ;;
  *issues/*/labels*)
    [ -n "$FAKE_GH_LABELS_FAIL" ] && { echo "$FAKE_GH_LABELS_FAIL" >&2; exit 1; }
    printf '%s' "$FAKE_GH_LABELS" ;;
  "api user "*) printf '%s' "$FAKE_GH_USER" ;;
  *graphql*) printf '%s' "$FAKE_GH_EDITED" ;;
  "pr view "*) printf '%s' "$FAKE_GH_PR" ;;
  *) exit 1 ;;
esac
`;

/** Writes the fake gh into `binDir` and returns an env that finds it first on PATH. */
export const fakeGhEnv = ({ binDir, baseEnv, answers }) => {
  const gh = join(binDir, 'gh');
  writeFileSync(gh, FAKE_GH);
  chmodSync(gh, 0o755);
  return { ...baseEnv, ...answers, PATH: `${binDir}${delimiter}${baseEnv.PATH ?? ''}` };
};

export const branchWith = ({ contexts, enforcement = 'everyone', enabled = true }) =>
  JSON.stringify({
    protected: enabled,
    protection: { enabled, required_status_checks: { enforcement_level: enforcement, contexts } },
  });

export const briefWith = (approversLine) =>
  `# Brief do projeto\n\n## Forma de trabalho\n\n${approversLine}\n- Orçamento do modo autônomo por issue: 1 hora e US$ 10.\n`;

export const PROTECTED = { FAKE_GH_BRANCH: branchWith({ contexts: ['ci-ok'] }), FAKE_GH_RULES: '[]' };
export const UNPROTECTED = {
  FAKE_GH_BRANCH: JSON.stringify({ protected: false, protection: { enabled: false } }),
  FAKE_GH_RULES: '[]',
};
export const HEAD_SHA = 'a'.repeat(40);
export const OTHER_SHA = 'b'.repeat(40);
const REPOSITORY_URL = 'https://github.com/acme/app';

export const checkRun = ({ name, status = 'COMPLETED', conclusion = 'SUCCESS' }) => ({
  __typename: 'CheckRun',
  name,
  status,
  conclusion,
});

/** The check of ai-review.yml, as `gh pr view --json statusCheckRollup` names it. */
export const reviewRun = (overrides) => ({
  ...checkRun({ name: 'review', ...overrides }),
  workflowName: 'ai-review',
});

export const GREEN_CHECKS = [
  checkRun({ name: 'lint' }),
  checkRun({ name: 'build', conclusion: 'SKIPPED' }),
  checkRun({ name: 'ci-ok' }),
];

/** A PR of /next ready to merge, with any field overridden. */
export const pullRequestWith = (overrides = {}) => ({
  number: 5,
  state: 'OPEN',
  isDraft: false,
  baseRefName: 'main',
  headRefOid: HEAD_SHA,
  url: `${REPOSITORY_URL}/pull/5`,
  labels: [{ name: 'type:feature' }],
  closingIssuesReferences: [{ number: 7, url: `${REPOSITORY_URL}/issues/7` }],
  statusCheckRollup: GREEN_CHECKS,
  ...overrides,
});

/** The fake gh's answer for a PR with ci-ok green and the AI review in the given state. */
export const pullRequestReviewed = (overrides) => ({
  FAKE_GH_PR: JSON.stringify(pullRequestWith({ statusCheckRollup: [...GREEN_CHECKS, reviewRun(overrides)] })),
});

// Unprotected main, the brief opting in, and PR #5 closing issue #7 approved by the owner
export const MERGE_READY = {
  ...UNPROTECTED,
  FAKE_GH_BRIEF: `${briefWith('- Aprovadores: owner')}- Merge sem proteção de branch: sim\n`,
  FAKE_GH_PR: JSON.stringify(pullRequestWith()),
  FAKE_GH_LABELS: 'type:feature\nstatus:in-progress\n',
  FAKE_GH_EVENTS: '{"actor":"owner","at":"2026-01-10T12:00:00Z"}\n',
  FAKE_GH_EDITED: 'null',
};

export const RULESET_PROTECTED = {
  FAKE_GH_BRANCH: JSON.stringify({ protected: false, protection: { enabled: false } }),
  FAKE_GH_RULES: JSON.stringify([
    { type: 'required_status_checks', parameters: { required_status_checks: [{ context: 'ci-ok' }] } },
  ]),
};
