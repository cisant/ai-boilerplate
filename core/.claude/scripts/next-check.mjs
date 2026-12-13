#!/usr/bin/env node
// Read-only checks of the autonomous mode (contract §3.2), so `/next` runs them without a prompt
// and without a broad `gh api` permission. Exit 0: ok. Exit 1: refused, with the reason on stdout.
//   protection    main requires ci-ok (classic protection or ruleset); the guard runs it before `gh pr merge`
//   approvers     the brief on main names the approvers in its "- Aprovadores:" line
//   identity      the account gh uses; a warning, not a refusal, when it is one of those approvers
//   approval <n>  the last status:ready of issue <n> came from one of those approvers, text unedited since
//   comments <n>  the comments of issue <n> by those approvers; the others are only counted
import { spawnSync } from 'node:child_process';

import {
  GH_ARGS,
  GH_TIMEOUT_MS,
  ISSUE_NUMBER,
  MESSAGES,
  REQUIRED_CHECK,
  USAGE,
} from './next-check.constants.mjs';
import {
  classicRequiresCheck,
  formatApproverComments,
  judgeApproval,
  judgeIdentity,
  parseApprovers,
  parseComments,
  parseLastEditedAt,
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

const readApprovers = () => parseApprovers(gh({ what: 'o brief na main', args: GH_ARGS.brief }));

const checkApprovers = () => {
  const brief = readApprovers();
  if (!brief.ok) return brief;
  return { ok: true, reason: MESSAGES.approversFound(brief.approvers) };
};

const checkIdentity = () => {
  const brief = readApprovers();
  if (!brief.ok) return brief;
  const login = gh({ what: 'o login da conta do gh', args: GH_ARGS.user }).trim();
  return judgeIdentity({ login, approvers: brief.approvers });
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

const checkApproval = ({ issue }) => {
  const brief = readApprovers();
  if (!brief.ok) return brief;
  const readyEvents = readReadyEvents(issue);
  const lastEditedAt = parseLastEditedAt(
    gh({ what: 'a última edição da issue', args: GH_ARGS.lastEditedAt(issue) }),
  );
  return judgeApproval({ readyEvents, lastEditedAt, approvers: brief.approvers });
};

const run = (args) => {
  const [command, issue] = args;
  if (command === 'protection' && args.length === 1) return checkProtection();
  if (command === 'approvers' && args.length === 1) return checkApprovers();
  if (command === 'identity' && args.length === 1) return checkIdentity();
  // An approver login on the command line is refused, not ignored: it would be model-controlled.
  const hasIssue = args.length === 2 && ISSUE_NUMBER.test(issue ?? '');
  if (command === 'approval' && hasIssue) return checkApproval({ issue });
  if (command === 'comments' && hasIssue) return checkComments({ issue });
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
