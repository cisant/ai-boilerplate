#!/usr/bin/env node
// Marks the screenshots of a pull request as "Viewed", so they arrive collapsed in its "Files
// changed" tab: GitHub ignores linguist-generated and -diff on images. "Viewed" belongs to the
// account gh uses; other reviewers still see them open. Exit 1 is cosmetic: `/next` goes on.
import { spawnSync } from 'node:child_process';

import { GH_ARGS, MESSAGES, PRINT_PATH, USAGE } from './collapse-prints.constants.mjs';
import { GH_TIMEOUT_MS, ISSUE_NUMBER } from './next-check.constants.mjs';

class GhError extends Error {}

const gh = (args) => {
  const result = spawnSync('gh', args, { encoding: 'utf8', timeout: GH_TIMEOUT_MS });
  if (result.status === 0) return result.stdout.trim();
  throw new GhError(
    result.error?.message || result.stderr.trim().split('\n')[0] || `status ${result.status}`,
  );
};

const collapsePrints = (pr) => {
  const prints = gh(GH_ARGS.files(pr))
    .split('\n')
    .filter((path) => PRINT_PATH.test(path));
  if (prints.length === 0) return 0;
  const pullRequestId = gh(GH_ARGS.pullRequestId(pr));
  for (const path of prints) gh(GH_ARGS.markAsViewed({ pullRequestId, path }));
  return prints.length;
};

const args = process.argv.slice(2);
if (args.length !== 1 || !ISSUE_NUMBER.test(args[0])) {
  process.stderr.write(`${USAGE}\n`);
  process.exit(2);
}

try {
  process.stdout.write(`${MESSAGES.collapsed(collapsePrints(args[0]))}\n`);
} catch (error) {
  if (!(error instanceof GhError)) throw error;
  process.stdout.write(`${MESSAGES.ghFailed(error.message)}\n`);
  process.exit(1);
}
