import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { UNATTENDED_VALUE, UNATTENDED_VARIABLE } from '../.claude/scripts/next-check.constants.mjs';
import { CONTINUE_LINE, LOOP_ACTIONS, MESSAGES, STOP_LINE } from './next-loop.constants.mjs';
import { claudeArguments, decideAfterSession, parseLoopArguments } from './next-loop.rules.mjs';

const NEXT_LOOP = join(dirname(fileURLToPath(import.meta.url)), 'next-loop.mjs');

describe('parseLoopArguments', () => {
  test('reads the budget and the number of runs', () => {
    assert.deepEqual(parseLoopArguments(['--hours', '2', '--cost', '5', '--runs', '3']), {
      hours: 2,
      cost: 5,
      runs: 3,
    });
  });

  test('defaults the number of runs', () => {
    assert.equal(parseLoopArguments(['--hours', '0.5', '--cost', '1']).runs, 20);
  });

  test('refuses a missing budget, a bad number and an unknown option', () => {
    assert.equal(parseLoopArguments(['--hours', '2']).error, MESSAGES.missingBudget);
    assert.match(parseLoopArguments(['--hours', '0', '--cost', '5']).error ?? '', /--hours/);
    assert.match(parseLoopArguments(['--hours', '2', '--cost', 'x']).error ?? '', /--cost/);
    assert.match(parseLoopArguments(['--hours', '2', '--cost', '5', '--runs', '1.5']).error ?? '', /--runs/);
    assert.match(parseLoopArguments(['--hours', '2', '--cost', '5', '--yolo']).error ?? '', /--yolo/);
  });
});

describe('claudeArguments', () => {
  test('caps the cost and tells the model its start and limits', () => {
    const args = claudeArguments({ start: '2026-12-11T12:00:00Z', hours: 2, cost: 5 });
    assert.deepEqual(args.slice(0, 5), ['-p', '--permission-mode', 'acceptEdits', '--max-budget-usd', '5']);
    assert.equal(args.at(-1), '/next');
    const prompt = args[args.indexOf('--append-system-prompt') + 1] ?? '';
    assert.match(prompt, /2026-12-11T12:00:00Z/);
    assert.match(prompt, /2h de relógio e US\$ 5 de modelo/);
  });
});

describe('decideAfterSession', () => {
  const decide = (session) => decideAfterSession({ hours: 2, timedOut: false, exitCode: 0, ...session });

  test('continues only on NEXT: CONTINUE as the last line', () => {
    assert.deepEqual(decide({ output: `fez a issue\n${CONTINUE_LINE}\n\n` }), {
      action: LOOP_ACTIONS.continue,
    });
  });

  test('stops on NEXT: STOP, on a session without verdict, on an exit code and on the time cap', () => {
    assert.equal(decide({ output: `nada a fazer\n${STOP_LINE}` }).reason, MESSAGES.stopped);
    assert.equal(decide({ output: `${CONTINUE_LINE}\ndepois` }).reason, MESSAGES.noVerdict);
    assert.equal(decide({ output: CONTINUE_LINE, exitCode: 1 }).reason, MESSAGES.failed(1));
    assert.equal(decide({ output: '', exitCode: null, timedOut: true }).reason, MESSAGES.timedOut(2));
  });
});

describe('next-loop.mjs', () => {
  let sandbox;
  let calls;

  // A fake claude on PATH records its arguments and answers with FAKE_OUTPUT after FAKE_SLEEP
  // seconds, exiting with FAKE_EXIT, so the loop runs without the real CLI or coreutils
  const run = ({ args, output, exit = 0, sleep = 0 }) => {
    writeFileSync(calls, '');
    const env = {
      ...process.env,
      PATH: `${join(sandbox, 'bin')}${delimiter}${process.env.PATH}`,
      FAKE_OUTPUT: output,
      FAKE_EXIT: String(exit),
      FAKE_SLEEP: String(sleep),
      FAKE_CALLS: calls,
    };
    // Already set when /next runs these tests: the loop itself has to set it
    delete env[UNATTENDED_VARIABLE];
    return spawnSync(process.execPath, [NEXT_LOOP, ...args], { encoding: 'utf8', env });
  };
  const callCount = () => readFileSync(calls, 'utf8').split('\n').filter(Boolean).length;

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'next-loop-'));
    calls = join(sandbox, 'calls.log');
    mkdirSync(join(sandbox, 'bin'));
    const fake = join(sandbox, 'bin', 'claude');
    writeFileSync(
      fake,
      [
        '#!/bin/sh',
        'printf "%s|" "$@" >> "$FAKE_CALLS"',
        `printf "unattended=%s|" "$${UNATTENDED_VARIABLE}" >> "$FAKE_CALLS"`,
        'printf "\\n" >> "$FAKE_CALLS"',
        'sleep "$FAKE_SLEEP"',
        'printf "%s\\n" "$FAKE_OUTPUT"',
        'exit "$FAKE_EXIT"',
        '',
      ].join('\n'),
    );
    chmodSync(fake, 0o755);
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  test('runs a new session while /next answers NEXT: CONTINUE, up to the number of runs', () => {
    const result = run({ args: ['--hours', '1', '--cost', '5', '--runs', '3'], output: CONTINUE_LINE });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(callCount(), 3);
    assert.match(result.stderr, /3 giros feitos/);
  });

  test('passes the cost cap and the appended prompt to each session', () => {
    run({ args: ['--hours', '1', '--cost', '7', '--runs', '1'], output: STOP_LINE });
    const recorded = readFileSync(calls, 'utf8');
    assert.match(recorded, /--max-budget-usd\|7\|/);
    assert.match(
      recorded,
      /Início desta sessão: \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z\. Limites desta issue: 1h/,
    );
  });

  test('tells the guard, by the environment, that the session is unattended', () => {
    run({ args: ['--hours', '1', '--cost', '5', '--runs', '1'], output: STOP_LINE });
    assert.ok(readFileSync(calls, 'utf8').includes(`unattended=${UNATTENDED_VALUE}|`));
  });

  test('stops after NEXT: STOP', () => {
    const result = run({ args: ['--hours', '1', '--cost', '5'], output: STOP_LINE });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(callCount(), 1);
    assert.match(result.stdout, /NEXT: STOP/);
  });

  test('stops with an error when a session exits with a non-zero code', () => {
    const result = run({ args: ['--hours', '1', '--cost', '5'], output: CONTINUE_LINE, exit: 3 });
    assert.equal(result.status, 1);
    assert.equal(callCount(), 1);
    assert.match(result.stderr, /código 3/);
  });

  test('ends a session that passes the time cap and stops the loop', () => {
    const oneSecondInHours = String(1 / 3600);
    const started = Date.now();
    const result = run({
      args: ['--hours', oneSecondInHours, '--cost', '5'],
      output: CONTINUE_LINE,
      sleep: 30,
    });
    assert.equal(result.status, 1);
    assert.equal(callCount(), 1);
    assert.match(result.stderr, /teto de/);
    assert.ok(Date.now() - started < 15_000, 'the session was not left running');
  });

  test('refuses to start without the budget', () => {
    const result = run({ args: ['--hours', '1'], output: CONTINUE_LINE });
    assert.equal(result.status, 1);
    assert.equal(callCount(), 0);
    assert.match(result.stderr, /--hours e --cost/);
  });
});
