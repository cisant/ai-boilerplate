#!/usr/bin/env node
// Holds the AI review (.github/workflows/ai-review.yml) until the CI of the same commit finishes. Both
// workflows start together and the review is the faster one: without this it judges a pending CI and
// never approves.
import { spawnSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

import {
  checkRunsArgs,
  COMMIT_SHA,
  GH_TIMEOUT_MS,
  MESSAGES,
  POLL_INTERVAL_MS,
} from './wait-for-ci.constants.mjs';
import { waitForCi } from './wait-for-ci.rules.mjs';

const sha = process.argv[2] ?? '';

if (!COMMIT_SHA.test(sha)) {
  process.stderr.write(`${MESSAGES.usage}\n`);
  process.exit(2);
}

const readAnswer = () => {
  const result = spawnSync('gh', checkRunsArgs(sha), { encoding: 'utf8', timeout: GH_TIMEOUT_MS });
  if (result.status === 0) return JSON.parse(result.stdout);
  throw new Error(result.error?.message || result.stderr.trim().split('\n')[0] || `status ${result.status}`);
};

const { ok, message } = await waitForCi({
  readAnswer,
  sleep: () => delay(POLL_INTERVAL_MS),
  now: Date.now,
});
(ok ? process.stdout : process.stderr).write(`${message}\n`);
process.exit(ok ? 0 : 1);
