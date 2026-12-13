// Pure decisions for next-check.mjs. No I/O here: the script calls gh and passes the parsed answers in.
import { APPROVERS_LINE, ENFORCEMENT_EVERYONE, GITHUB_LOGIN, MESSAGES } from './next-check.constants.mjs';

const isObject = (value) => typeof value === 'object' && value !== null;
const listOf = (value) => (Array.isArray(value) ? value : []);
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
