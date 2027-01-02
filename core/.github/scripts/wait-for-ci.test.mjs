import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { REQUIRED_CHECK } from '../../.claude/scripts/next-check.constants.mjs';
import { CI_CHECK, MAX_READ_FAILURES, POLL_INTERVAL_MS, WAIT_LIMIT_MS } from './wait-for-ci.constants.mjs';
import { readCiState, waitForCi } from './wait-for-ci.rules.mjs';

const SCRIPTS_DIR = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(SCRIPTS_DIR, 'wait-for-ci.mjs');
const WORKFLOW = join(SCRIPTS_DIR, '..', 'workflows', 'ai-review.yml');
const SHA = 'a'.repeat(40);

const ciRun = (overrides = {}) => ({
  id: 1,
  name: 'ci-ok',
  status: 'completed',
  conclusion: 'success',
  app: { slug: 'github-actions' },
  ...overrides,
});
const answerWith = (...runs) => ({ check_runs: runs });
const RUNNING = answerWith(ciRun({ status: 'in_progress', conclusion: null }));
const GREEN = answerWith(ciRun());

// Time only moves when the wait sleeps; the last answer repeats
const waitWith = (answers) => {
  let clock = 0;
  let reads = 0;
  return waitForCi({
    readAnswer: () => {
      const answer = answers[Math.min(reads, answers.length - 1)];
      reads += 1;
      if (answer instanceof Error) throw answer;
      return answer;
    },
    sleep: async () => {
      clock += POLL_INTERVAL_MS;
    },
    now: () => clock,
  });
};

describe('readCiState', () => {
  test('passes only on success', () => {
    assert.deepEqual(readCiState(GREEN), { state: 'passed' });
  });

  for (const conclusion of ['failure', 'cancelled', 'skipped', 'timed_out', null]) {
    test(`fails on the conclusion ${conclusion}`, () => {
      assert.equal(readCiState(answerWith(ciRun({ conclusion }))).state, 'failed');
    });
  }

  test('is pending while the check runs, and before GitHub creates it', () => {
    assert.deepEqual(readCiState(RUNNING), { state: 'pending' });
    assert.deepEqual(readCiState(answerWith()), { state: 'pending' });
  });

  test('judges the newest run when the CI ran again', () => {
    const rerun = answerWith(ciRun({ id: 1, conclusion: 'failure' }), ciRun({ id: 2 }));
    assert.deepEqual(readCiState(rerun), { state: 'passed' });
  });

  test('ignores a check with the same name from another app', () => {
    assert.deepEqual(readCiState(answerWith(ciRun({ app: { slug: 'other' } }))), { state: 'pending' });
  });

  test('refuses an answer without the list of runs', () => {
    assert.throws(() => readCiState({ message: 'Not Found' }), TypeError);
  });
});

describe('waitForCi', () => {
  test('waits for a running CI and lets the review run when it is green', async () => {
    assert.equal((await waitWith([answerWith(), RUNNING, GREEN])).ok, true);
  });

  test('stops with the conclusion when the CI is red', async () => {
    const result = await waitWith([RUNNING, answerWith(ciRun({ conclusion: 'failure' }))]);
    assert.equal(result.ok, false);
    assert.match(result.message, /failure/);
  });

  test('fails when the CI does not finish in time', async () => {
    const result = await waitWith([RUNNING]);
    assert.equal(result.ok, false);
    assert.match(result.message, /prazo/);
  });

  test('survives a passing read failure', async () => {
    assert.equal((await waitWith([new Error('HTTP 502'), GREEN])).ok, true);
  });

  test('gives up, with the reason, when it cannot read the check', async () => {
    const failures = Array.from({ length: MAX_READ_FAILURES }, () => new Error('HTTP 403'));
    const result = await waitWith([...failures, GREEN]);
    assert.equal(result.ok, false);
    assert.match(result.message, /HTTP 403/);
  });
});

describe('wait-for-ci.mjs', () => {
  let sandbox;

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'wait-for-ci-'));
    const gh = join(sandbox, 'gh');
    writeFileSync(gh, '#!/bin/sh\nprintf "%s" "$FAKE_GH_ANSWER"\n');
    chmodSync(gh, 0o755);
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  const run = ({ args, answer = GREEN }) =>
    spawnSync(process.execPath, [SCRIPT, ...args], {
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${sandbox}${delimiter}${process.env.PATH}`,
        FAKE_GH_ANSWER: JSON.stringify(answer),
      },
    });

  test('exits 0 with the CI green', () => {
    assert.equal(run({ args: [SHA] }).status, 0);
  });

  test('exits 1 with the CI red', () => {
    assert.equal(run({ args: [SHA], answer: answerWith(ciRun({ conclusion: 'failure' })) }).status, 1);
  });

  test('refuses anything but a full SHA', () => {
    assert.equal(run({ args: [] }).status, 2);
    assert.equal(run({ args: ['main'] }).status, 2);
  });
});

describe('ai-review.yml', () => {
  const workflow = readFileSync(WORKFLOW, 'utf8');

  test('waits for the check that the merge requires', () => {
    assert.equal(CI_CHECK, REQUIRED_CHECK);
  });

  test('waits for the CI before the review session', () => {
    const waitAt = workflow.indexOf('wait-for-ci.mjs');
    assert.notEqual(waitAt, -1);
    assert.ok(waitAt < workflow.indexOf('uses: anthropics/claude-code-action'));
  });

  test('gives the job more time than the wait', () => {
    const minutes = Number(/timeout-minutes: (\d+)/.exec(workflow)?.[1]);
    assert.ok(minutes * 60_000 > WAIT_LIMIT_MS);
  });
});
