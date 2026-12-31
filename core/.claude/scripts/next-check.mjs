#!/usr/bin/env node
// Read-only checks of the autonomous mode (contract §3.2), so `/next` runs them without a prompt
// and without a broad `gh api` permission. Exit 0: ok. Exit 1: refused, with the reason on stdout.
//   protection    main requires ci-ok (classic protection or ruleset)
//   approvers     the brief on main names the approvers in its "- Aprovadores:" line
//   identity      the account gh uses; a warning, not a refusal, when it is one of those approvers
//   approval <n>  issue <n> has no gate:assisted, its last status:ready came from one of those
//                 approvers and its text is unedited since
//   claim <n>     of the accounts assigned to issue <n>, the one gh uses came first; /next runs it
//                 right after assigning itself
//   comments <n>  the comments of issue <n> by those approvers; the others are only counted
//   merge-opt-in  the brief on main lets /next merge without branch protection
//   merge <pr> [<sha>]
//                 no gate:assisted on PR <pr> or on an issue it closes, the AI review neither red nor
//                 running, and main requires ci-ok, or else: the opt-in, and the PR at head <sha> with ci-ok green, no check failing or
//                 pending, no gate:human, closing one approved issue.
//                 The guard runs it with the SHA of `gh pr merge --match-head-commit`
import { spawnSync } from 'node:child_process';

import {
  COMMIT_SHA,
  GH_ARGS,
  GH_TIMEOUT_MS,
  ISSUE_NUMBER,
  MESSAGES,
  PR_FIELDS,
  PROTECTED_PR_FIELDS,
  REQUIRED_CHECK,
  USAGE,
} from './next-check.constants.mjs';
import {
  classicRequiresCheck,
  formatApproverComments,
  judgeApproval,
  judgeAssistedIssue,
  judgeClaim,
  judgeIdentity,
  judgeIssueLabels,
  judgeProtectedPullRequest,
  judgePullRequest,
  parseApprovers,
  parseAssignmentEvents,
  parseComments,
  parseLastEditedAt,
  parseMergeOptIn,
  parseReadyEvents,
  rulesetRequiresCheck,
  selectApproverComments,
} from './next-check.rules.mjs';

class GhError extends Error {}

const gh = ({ what, args }) => {
  const result = spawnSync('gh', args, { encoding: 'utf8', timeout: GH_TIMEOUT_MS });
  if (result.status === 0) return result.stdout;
  const detail = result.error?.message || result.stderr.trim().split('\n')[0] || `status ${result.status}`;
  throw new GhError(MESSAGES.ghFailed(what, detail));
};

const parse = ({ what, read }) => {
  try {
    return read();
  } catch (error) {
    if (error instanceof GhError) throw error;
    throw new GhError(MESSAGES.ghFailed(what, 'resposta inesperada'));
  }
};

const checkProtection = () => {
  const branch = parse({
    what: 'a proteção da branch',
    read: () => JSON.parse(gh({ what: 'a proteção da branch', args: GH_ARGS.branch })),
  });
  const rules = parse({
    what: 'os rulesets da branch',
    read: () => JSON.parse(gh({ what: 'os rulesets da branch', args: GH_ARGS.rules })),
  });
  const isProtected =
    classicRequiresCheck({ branch, check: REQUIRED_CHECK }) ||
    rulesetRequiresCheck({ rules, check: REQUIRED_CHECK });
  return { ok: isProtected, reason: isProtected ? MESSAGES.protected : MESSAGES.unprotected };
};

const readBrief = () => gh({ what: 'o brief na main', args: GH_ARGS.brief });
const readApprovers = () => parseApprovers(readBrief());

const checkApprovers = () => {
  const brief = readApprovers();
  if (!brief.ok) return brief;
  return { ok: true, reason: MESSAGES.approversFound(brief.approvers) };
};

const readLogin = () => gh({ what: 'o login da conta do gh', args: GH_ARGS.user }).trim();

const checkIdentity = () => {
  const brief = readApprovers();
  if (!brief.ok) return brief;
  return judgeIdentity({ login: readLogin(), approvers: brief.approvers });
};

const checkClaim = ({ issue }) => {
  const login = readLogin();
  const what = 'as atribuições da issue';
  const events = parse({
    what,
    read: () => parseAssignmentEvents(gh({ what, args: GH_ARGS.assignmentEvents(issue) })),
  });
  return judgeClaim({ issue, login, events });
};

const readReadyEvents = (issue) =>
  parse({
    what: 'os eventos da issue',
    read: () => parseReadyEvents(gh({ what: 'os eventos da issue', args: GH_ARGS.readyEvents(issue) })),
  });

const checkComments = ({ issue }) => {
  const brief = readApprovers();
  if (!brief.ok) return brief;
  const comments = parse({
    what: 'os comentários da issue',
    read: () => parseComments(gh({ what: 'os comentários da issue', args: GH_ARGS.comments(issue) })),
  });
  const readyAt = readReadyEvents(issue).at(-1)?.at ?? null;
  const selection = selectApproverComments({ comments, approvers: brief.approvers, readyAt });
  return { ok: true, reason: formatApproverComments(selection) };
};

const readIssueLabels = (issue) => gh({ what: 'os rótulos da issue', args: GH_ARGS.issueLabels(issue) });

const readPullRequest = ({ pr, fields }) =>
  parse({
    what: 'o PR',
    read: () => JSON.parse(gh({ what: 'o PR', args: GH_ARGS.pullRequest({ pr, fields }) })),
  });

const judgeIssueApproval = ({ issue, approvers }) => {
  const readyEvents = readReadyEvents(issue);
  const lastEditedAt = parseLastEditedAt(
    gh({ what: 'a última edição da issue', args: GH_ARGS.lastEditedAt(issue) }),
  );
  return judgeApproval({ readyEvents, lastEditedAt, approvers });
};

const checkApproval = ({ issue }) => {
  const brief = readApprovers();
  if (!brief.ok) return brief;
  const assisted = judgeAssistedIssue({ issue, output: readIssueLabels(issue) });
  if (!assisted.ok) return assisted;
  return judgeIssueApproval({ issue, approvers: brief.approvers });
};

const checkMergeOptIn = () => parseMergeOptIn(readBrief());

// A protection that cannot be read (a plan without rulesets may refuse that endpoint) counts as
// none: the full check below is stricter than trusting GitHub.
const isMainProtected = () => {
  try {
    return checkProtection().ok;
  } catch (error) {
    if (error instanceof GhError) return false;
    throw error;
  }
};

// GitHub refuses a red ci-ok but knows nothing of gate:assisted, and does not require the AI review.
const checkProtectedMerge = ({ pr, sha }) => {
  const verdict = judgeProtectedPullRequest({
    pullRequest: readPullRequest({ pr, fields: PROTECTED_PR_FIELDS }),
    sha,
  });
  if (!verdict.ok) return verdict;
  for (const issue of verdict.issues) {
    const assisted = judgeAssistedIssue({ issue, output: readIssueLabels(issue) });
    if (!assisted.ok) return assisted;
  }
  return { ok: true, reason: MESSAGES.mergeProtected({ pr, sha: verdict.head }) };
};

// Without protection, GitHub accepts any merge: every condition of /next is checked here instead.
const checkMerge = ({ pr, sha }) => {
  if (isMainProtected()) return checkProtectedMerge({ pr, sha });
  const brief = readBrief();
  const optIn = parseMergeOptIn(brief);
  if (!optIn.ok) return optIn;
  const approvers = parseApprovers(brief);
  if (!approvers.ok) return approvers;

  const verdict = judgePullRequest({ pullRequest: readPullRequest({ pr, fields: PR_FIELDS }), sha });
  if (!verdict.ok) return verdict;
  const { issue, head } = verdict;

  const labels = judgeIssueLabels({ issue, output: readIssueLabels(issue) });
  if (!labels.ok) return labels;
  const approval = judgeIssueApproval({ issue, approvers: approvers.approvers });
  if (!approval.ok) return approval;
  return { ok: true, reason: MESSAGES.mergeReady({ pr, issue, sha: head }) };
};

const run = (args) => {
  const [command, target, sha] = args;
  if (command === 'protection' && args.length === 1) return checkProtection();
  if (command === 'approvers' && args.length === 1) return checkApprovers();
  if (command === 'identity' && args.length === 1) return checkIdentity();
  if (command === 'merge-opt-in' && args.length === 1) return checkMergeOptIn();
  // An approver login on the command line is refused, not ignored: it would be model-controlled.
  const hasNumber = ISSUE_NUMBER.test(target ?? '');
  if (command === 'approval' && args.length === 2 && hasNumber) return checkApproval({ issue: target });
  if (command === 'claim' && args.length === 2 && hasNumber) return checkClaim({ issue: target });
  if (command === 'comments' && args.length === 2 && hasNumber) return checkComments({ issue: target });
  if (command === 'merge' && args.length === 2 && hasNumber) return checkMerge({ pr: target, sha: null });
  const hasSha = COMMIT_SHA.test(sha ?? '');
  if (command === 'merge' && args.length === 3 && hasNumber && hasSha) return checkMerge({ pr: target, sha });
  return null;
};

try {
  const verdict = run(process.argv.slice(2));
  if (!verdict) {
    process.stderr.write(`${USAGE}\n`);
    process.exit(2);
  }
  process.stdout.write(`${verdict.reason}\n`);
  process.exit(verdict.ok ? 0 : 1);
} catch (error) {
  if (!(error instanceof GhError)) throw error;
  process.stdout.write(`${error.message}\n`);
  process.exit(1);
}
