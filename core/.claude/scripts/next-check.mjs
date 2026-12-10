#!/usr/bin/env node
// Read-only checks of the autonomous mode (contract §3.2), so `/next` runs them without a prompt
// and without a broad `gh api` permission. Exit 0: ok. Exit 1: refused, with the reason on stdout.
//   protection          main requires ci-ok (classic protection or ruleset); the guard runs it before `gh pr merge`
//   approval <n> <a...> the last status:ready of issue <n> came from one of the approvers, text unedited since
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
  judgeApproval,
  parseLastEditedAt,
  parseReadyEvents,
  rulesetRequiresCheck,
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

const checkApproval = ({ issue, approvers }) => {
  const readyEvents = parse({
    what: 'os eventos da issue',
    read: () => parseReadyEvents(gh({ what: 'os eventos da issue', args: GH_ARGS.readyEvents(issue) })),
  });
  const lastEditedAt = parseLastEditedAt(
    gh({ what: 'a última edição da issue', args: GH_ARGS.lastEditedAt(issue) }),
  );
  return judgeApproval({ readyEvents, lastEditedAt, approvers });
};

const run = ([command, issue, ...approvers]) => {
  if (command === 'protection') return checkProtection();
  const isValidApproval = command === 'approval' && ISSUE_NUMBER.test(issue ?? '') && approvers.length > 0;
  if (isValidApproval) return checkApproval({ issue, approvers });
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
