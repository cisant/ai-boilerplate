// Pure decisions for next-check.mjs. No I/O here: the script calls gh and passes the parsed answers in.
import {
  APPROVERS_LINE,
  ASSISTED_LABEL,
  COMMIT_SHA,
  ENFORCEMENT_EVERYONE,
  GATE_LABEL,
  GITHUB_LOGIN,
  MERGE_OPT_IN_LINE,
  MERGE_OPT_IN_VALUE,
  MESSAGES,
  PASSING_CONCLUSIONS,
  PENDING_STATES,
  PROTECTED_BRANCH,
  REQUIRED_CHECK,
  REVIEW_CHECK,
} from './next-check.constants.mjs';

const isObject = (value) => typeof value === 'object' && value !== null;
const listOf = (value) => (Array.isArray(value) ? value : []);
const refuse = (reason) => ({ ok: false, reason });
const namesCheck = (check) => (entry) => isObject(entry) && entry.context === check;
// GitHub logins are case-insensitive
const isSameLogin = (first) => (second) => first.toLowerCase() === second.toLowerCase();

/** Classic protection, from GET repos/{owner}/{repo}/branches/<branch>, enforced on admins too. */
export function classicRequiresCheck({ branch, check }) {
  const protection = isObject(branch) ? branch.protection : null;
  if (!isObject(protection) || protection.enabled !== true) return false;
  const statusChecks = protection.required_status_checks;
  if (!isObject(statusChecks) || statusChecks.enforcement_level !== ENFORCEMENT_EVERYONE) return false;
  return listOf(statusChecks.contexts).includes(check) || listOf(statusChecks.checks).some(namesCheck(check));
}

/** Active rulesets, from GET repos/{owner}/{repo}/rules/branches/<branch>. Its bypass list is not readable here. */
export function rulesetRequiresCheck({ rules, check }) {
  return listOf(rules).some(
    (rule) =>
      isObject(rule) &&
      rule.type === 'required_status_checks' &&
      isObject(rule.parameters) &&
      listOf(rule.parameters.required_status_checks).some(namesCheck(check)),
  );
}

/** One `{"actor": ..., "at": ...}` per line, as the events --jq filter prints them. */
export function parseReadyEvents(output) {
  return output
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line))
    .filter((event) => isObject(event) && typeof event.actor === 'string' && typeof event.at === 'string')
    .map(({ actor, at }) => ({ actor, at }))
    .sort((first, second) => Date.parse(first.at) - Date.parse(second.at));
}

/** One `{"id": ..., "event": ..., "login": ...}` per line, as the assignment events --jq filter prints them. */
export function parseAssignmentEvents(output) {
  return output
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line))
    .filter((event) => isObject(event) && Number.isInteger(event.id) && typeof event.login === 'string')
    .map(({ id, event, login }) => ({ id, event, login }))
    .sort((first, second) => first.id - second.id);
}

/**
 * Two sessions may take the same issue at once, and GitHub accepts both assignees. The issue belongs
 * to the account assigned first among those still assigned: every session reads the same order. The
 * order is the event id, because `created_at` only has seconds.
 * @param {{ issue: string, login: string, events: { id: number, event: string, login: string }[] }} input
 */
export function judgeClaim({ issue, login, events }) {
  if (login === '') return refuse(MESSAGES.noLogin);
  const assigned = events.reduce((logins, { event, login: assignee }) => {
    const others = logins.filter((other) => !isSameLogin(assignee)(other));
    return event === 'assigned' ? [...others, assignee] : others;
  }, []);
  if (!assigned.some(isSameLogin(login))) return refuse(MESSAGES.claimMissing({ issue, login }));
  const [holder] = assigned;
  if (!isSameLogin(login)(holder)) return refuse(MESSAGES.claimLost({ issue, holder }));
  return { ok: true, reason: MESSAGES.claimHeld({ issue, login }) };
}

/** One `{"author": ..., "at": ..., "body": ...}` per line, as the comments --jq filter prints them. */
export function parseComments(output) {
  return output
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line))
    .filter(
      (comment) =>
        isObject(comment) &&
        typeof comment.author === 'string' &&
        typeof comment.at === 'string' &&
        typeof comment.body === 'string',
    )
    .map(({ author, at, body }) => ({ author, at, body }))
    .sort((first, second) => Date.parse(first.at) - Date.parse(second.at));
}

/**
 * Contract §3.2, "Quem aprova": only the approvers' comments reach the agent. Another account's
 * comment is counted, not shown, and does not block the issue.
 * @param {{ comments: { author: string, at: string, body: string }[], approvers: string[], readyAt: string | null }} input
 */
export function selectApproverComments({ comments, approvers, readyAt }) {
  const isFromApprover = (comment) => approvers.some(isSameLogin(comment.author));
  const leftOut = comments.filter((comment) => !isFromApprover(comment));
  const readyTime = readyAt === null ? Number.POSITIVE_INFINITY : Date.parse(readyAt);
  return {
    kept: comments.filter(isFromApprover),
    leftOut: leftOut.length,
    leftOutAfterReady: leftOut.filter((comment) => Date.parse(comment.at) > readyTime).length,
  };
}

/** The approvers' comments as the agent reads them, after a summary line with what was left out. */
export const formatApproverComments = ({ kept, leftOut, leftOutAfterReady }) =>
  [
    MESSAGES.commentsSummary({ kept: kept.length, leftOut, leftOutAfterReady }),
    ...kept.flatMap(({ author, at, body }) => ['', MESSAGES.commentHeader(author, at), body]),
  ].join('\n');

/** `--jq` prints `null` for an issue never edited. */
export const parseLastEditedAt = (output) => {
  const value = output.trim();
  return value === '' || value === 'null' ? null : value;
};

/**
 * The logins of the brief's single "- Aprovadores:" line, comma-separated, an optional @ dropped.
 * A team, a placeholder or a second line refuses: the check must not guess who approves.
 * @param {string} brief
 * @returns {{ ok: true, approvers: string[] } | { ok: false, reason: string }}
 */
export function parseApprovers(brief) {
  const lines = brief.split('\n').filter((line) => APPROVERS_LINE.test(line));
  if (lines.length !== 1) return { ok: false, reason: MESSAGES.approversLineCount(lines.length) };
  const approvers = lines[0]
    .replace(APPROVERS_LINE, '')
    .split(',')
    .map((entry) => entry.trim().replace(/^@/, ''))
    .filter((entry) => entry !== '');
  if (approvers.length === 0) return { ok: false, reason: MESSAGES.approversEmpty };
  const invalid = approvers.find((login) => !GITHUB_LOGIN.test(login));
  if (invalid !== undefined) return { ok: false, reason: MESSAGES.approverInvalid(invalid) };
  return { ok: true, approvers };
}

/**
 * Contract §3.2, "Credenciais": on an approver's account every label the agent sets looks like an
 * approval. A solo maintainer runs that way, so it is a warning, not a refusal: the guard hook is what
 * stops the agent from setting status:ready.
 * @param {{ login: string, approvers: string[] }} input
 */
export function judgeIdentity({ login, approvers }) {
  if (login === '') return { ok: false, reason: MESSAGES.noLogin };
  if (approvers.some(isSameLogin(login))) return { ok: true, reason: MESSAGES.agentIsApprover(login) };
  return { ok: true, reason: MESSAGES.agentIdentity(login) };
}

/**
 * Contract §3.2, "Quem aprova": the last status:ready came from an approver and the text did not
 * change after it.
 * @param {{ readyEvents: { actor: string, at: string }[], lastEditedAt: string | null, approvers: string[] }} input
 */
export function judgeApproval({ readyEvents, lastEditedAt, approvers }) {
  const last = readyEvents.at(-1);
  if (!last) return { ok: false, reason: MESSAGES.notReady };
  const isApprover = approvers.some(isSameLogin(last.actor));
  if (!isApprover) return { ok: false, reason: MESSAGES.notApprover(last.actor) };
  if (lastEditedAt !== null && Date.parse(lastEditedAt) > Date.parse(last.at))
    return { ok: false, reason: MESSAGES.editedAfter(lastEditedAt, last.at) };
  return { ok: true, reason: MESSAGES.approved(last.actor, last.at) };
}

/**
 * The brief's single "- Merge sem proteção de branch:" line, a person's decision. Only "sim" opts
 * in; no line, two lines or any other value keep the default: no merge without branch protection.
 * @param {string} brief
 */
export function parseMergeOptIn(brief) {
  const lines = brief.split('\n').filter((line) => MERGE_OPT_IN_LINE.test(line));
  if (lines.length === 0) return refuse(MESSAGES.optInOff(MESSAGES.optInMissing));
  if (lines.length > 1) return refuse(MESSAGES.optInOff(MESSAGES.optInLineCount(lines.length)));
  const value = (lines[0] ?? '').replace(MERGE_OPT_IN_LINE, '').trim();
  if (value.toLowerCase() !== MERGE_OPT_IN_VALUE)
    return refuse(MESSAGES.optInOff(MESSAGES.optInValue(value)));
  return { ok: true, reason: MESSAGES.optInOn };
}

const checkName = (entry) => (entry.__typename === 'CheckRun' ? entry.name : entry.context);

// A check run is pending until it completes; anything not understood counts as failing
const checkState = (entry) => {
  if (entry.__typename === 'CheckRun' && entry.status !== 'COMPLETED') return 'pending';
  if (entry.__typename === 'CheckRun')
    return PASSING_CONCLUSIONS.includes(entry.conclusion) ? 'passed' : 'failed';
  if (entry.state === 'SUCCESS') return 'passed';
  return PENDING_STATES.includes(entry.state) ? 'pending' : 'failed';
};

/**
 * The checks of the PR's head commit (`statusCheckRollup`): none failing, none pending, and the
 * required check a finished check run with SUCCESS. A commit status with that name does not count:
 * anyone with write access to statuses can post one.
 */
export function judgeChecks({ rollup, check }) {
  const entries = listOf(rollup).filter(isObject);
  const namesIn = (state) => entries.filter((entry) => checkState(entry) === state).map(checkName);
  const failing = namesIn('failed');
  if (failing.length > 0) return refuse(MESSAGES.checksFailing(failing));
  const pending = namesIn('pending');
  if (pending.length > 0) return refuse(MESSAGES.checksPending(pending));
  const required = entries.filter((entry) => entry.__typename === 'CheckRun' && entry.name === check);
  if (required.length === 0) return refuse(MESSAGES.requiredMissing);
  const notSuccess = required.find((entry) => entry.conclusion !== 'SUCCESS');
  if (notSuccess) return refuse(MESSAGES.requiredNotSuccess(notSuccess.conclusion));
  return { ok: true };
}

const isReviewCheck = (entry) =>
  isObject(entry) && entry.name === REVIEW_CHECK.name && entry.workflowName === REVIEW_CHECK.workflow;

/** The AI review on the PR's head: absent or skipped (it is off by default) passes, red or running refuses. */
function judgeReviewCheck(rollup) {
  if (!Array.isArray(rollup)) return refuse(MESSAGES.checksUnread);
  const states = rollup.filter(isReviewCheck).map(checkState);
  if (states.includes('failed')) return refuse(MESSAGES.reviewRed);
  if (states.includes('pending')) return refuse(MESSAGES.checksPending([REVIEW_CHECK.name]));
  return { ok: true };
}

const labelNames = (labels) =>
  listOf(labels).map((label) => String(isObject(label) ? label.name : label).toLowerCase());

/** gate:assisted on the PR itself. Labels that did not come refuse: absence is not proof. */
const judgeAssistedPullRequest = (pr) => {
  if (!Array.isArray(pr.labels)) return refuse(MESSAGES.prLabelsUnread);
  return labelNames(pr.labels).includes(ASSISTED_LABEL) ? refuse(MESSAGES.prAssisted) : { ok: true };
};

const headMatches = ({ head, sha }) => COMMIT_SHA.test(head) && (sha === null || head === sha);

const isIssueOfRepository = ({ issue, pullRequestUrl }) => {
  const repositoryUrl = String(pullRequestUrl ?? '').replace(/\/pull\/\d+$/, '');
  return Number.isInteger(issue.number) && issue.url === `${repositoryUrl}/issues/${issue.number}`;
};

/**
 * The PR as `gh pr view --json` gives it, before a merge without branch protection: open, not a
 * draft, into main, at the head SHA that was checked (when one is given), without gate:human or
 * gate:assisted, closing exactly one issue of this repository, and with green checks on that head.
 * @param {{ pullRequest: unknown, sha: string | null }} input
 * @returns {{ ok: true, issue: string, head: string } | { ok: false, reason: string }}
 */
export function judgePullRequest({ pullRequest, sha }) {
  const pr = isObject(pullRequest) ? pullRequest : {};
  if (pr.state !== 'OPEN') return refuse(MESSAGES.prNotOpen(pr.state));
  if (pr.isDraft === true) return refuse(MESSAGES.prDraft);
  if (pr.baseRefName !== PROTECTED_BRANCH) return refuse(MESSAGES.prBase(pr.baseRefName));
  const head = String(pr.headRefOid ?? '');
  if (!headMatches({ head, sha })) return refuse(MESSAGES.shaMismatch(head, sha));
  if (labelNames(pr.labels).includes(GATE_LABEL)) return refuse(MESSAGES.prGate);
  const assisted = judgeAssistedPullRequest(pr);
  if (!assisted.ok) return assisted;

  const closing = listOf(pr.closingIssuesReferences);
  if (closing.length !== 1) return refuse(MESSAGES.closingCount(closing.length));
  const issue = isObject(closing[0]) ? closing[0] : {};
  if (!isIssueOfRepository({ issue, pullRequestUrl: pr.url }))
    return refuse(MESSAGES.closingOtherRepo(issue.url));

  const checks = judgeChecks({ rollup: pr.statusCheckRollup, check: REQUIRED_CHECK });
  if (!checks.ok) return checks;
  return { ok: true, issue: String(issue.number), head };
}

/**
 * The PR before a merge that GitHub itself guards: only what GitHub does not enforce is judged here,
 * gate:assisted on the PR and the AI review; the caller reads the labels of each issue it closes.
 * @param {{ pullRequest: unknown, sha: string | null }} input
 * @returns {{ ok: true, issues: string[], head: string } | { ok: false, reason: string }}
 */
export function judgeProtectedPullRequest({ pullRequest, sha }) {
  const pr = isObject(pullRequest) ? pullRequest : {};
  const assisted = judgeAssistedPullRequest(pr);
  if (!assisted.ok) return assisted;
  const head = String(pr.headRefOid ?? '');
  if (!headMatches({ head, sha })) return refuse(MESSAGES.shaMismatch(head, sha));
  if (!Array.isArray(pr.closingIssuesReferences)) return refuse(MESSAGES.prClosingUnread);
  const closing = pr.closingIssuesReferences.map((issue) => (isObject(issue) ? issue : {}));
  const foreign = closing.find((issue) => !isIssueOfRepository({ issue, pullRequestUrl: pr.url }));
  if (foreign) return refuse(MESSAGES.closingOtherRepo(foreign.url));
  const review = judgeReviewCheck(pr.statusCheckRollup);
  if (!review.ok) return review;
  return { ok: true, issues: closing.map(({ number }) => String(number)), head };
}

// The labels of an issue, one per line as the --jq filter prints them
const parseLabels = (output) => output.split('\n').map((line) => line.trim().toLowerCase());

/** Contract §3.2, `gate:assisted`: refused whatever the approval says. */
export const judgeAssistedIssue = ({ issue, output }) =>
  parseLabels(output).includes(ASSISTED_LABEL) ? refuse(MESSAGES.issueAssisted(issue)) : { ok: true };

/** The labels of the issue the PR closes, before a merge without branch protection. */
export function judgeIssueLabels({ issue, output }) {
  if (parseLabels(output).includes(GATE_LABEL)) return refuse(MESSAGES.issueGate(issue));
  return judgeAssistedIssue({ issue, output });
}
