#!/usr/bin/env node
// The autonomous loop (contract §3.2): one fresh claude -p session per issue running /next, with the
// per-issue budget as a hard cap outside the model. The time cap is a Node timer, so it needs no
// GNU timeout; the cost cap is --max-budget-usd.
import { spawn } from 'node:child_process';

import { UNATTENDED_VALUE, UNATTENDED_VARIABLE } from '../.claude/scripts/next-check.constants.mjs';
import {
  CLAUDE_COMMAND,
  KILL_GRACE_MS,
  LOOP_ACTIONS,
  MESSAGES,
  MILLISECONDS_PER_HOUR,
  USAGE,
} from './next-loop.constants.mjs';
import { claudeArguments, decideAfterSession, parseLoopArguments } from './next-loop.rules.mjs';

const SIGNAL_EXIT_CODE = 130;

const settings = parseLoopArguments(process.argv.slice(2));
if (settings.error) {
  process.stderr.write(`${settings.error}\n\n${USAGE}`);
  process.exit(1);
}

const nowUtc = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

// The session runs in its own process group, so the time cap also ends what it started (a hook, a
// test run), as GNU timeout does. The group may already be gone: then there is nothing to end.
const signalGroup = (pid, signal) => {
  try {
    process.kill(-pid, signal);
  } catch {
    return;
  }
};

/** Runs one /next session; resolves with how it ended and what it printed. */
const runSession = ({ hours, cost }) =>
  new Promise((resolve) => {
    const child = spawn(CLAUDE_COMMAND, claudeArguments({ start: nowUtc(), hours, cost }), {
      stdio: ['ignore', 'pipe', 'inherit'],
      // Tells guard.mjs that nobody is watching: third-party text asks, and `-p` refuses what asks
      env: { ...process.env, [UNATTENDED_VARIABLE]: UNATTENDED_VALUE },
      detached: true,
    });
    let output = '';
    let timedOut = false;
    const forward = () => {
      signalGroup(child.pid, 'SIGTERM');
      process.exit(SIGNAL_EXIT_CODE);
    };
    process.once('SIGINT', forward);
    process.once('SIGTERM', forward);

    const timer = setTimeout(() => {
      timedOut = true;
      signalGroup(child.pid, 'SIGTERM');
      setTimeout(() => signalGroup(child.pid, 'SIGKILL'), KILL_GRACE_MS).unref();
    }, hours * MILLISECONDS_PER_HOUR);

    child.stdout.on('data', (chunk) => {
      output += chunk;
      process.stdout.write(chunk);
    });
    const finish = (session) => {
      clearTimeout(timer);
      process.off('SIGINT', forward);
      process.off('SIGTERM', forward);
      resolve(session);
    };
    child.on('error', (error) => finish({ spawnError: error.message, timedOut, exitCode: null, output }));
    child.on('close', (exitCode) => finish({ timedOut, exitCode, output }));
  });

for (let run = 1; run <= settings.runs; run += 1) {
  process.stderr.write(MESSAGES.runHeader(run, settings.runs));
  const session = await runSession(settings);
  if (session.spawnError) {
    process.stderr.write(`${MESSAGES.spawnFailed(session.spawnError)}\n`);
    process.exit(1);
  }
  const decision = decideAfterSession({ hours: settings.hours, ...session });
  if (decision.action === LOOP_ACTIONS.stop) {
    process.stderr.write(`${decision.reason}\n`);
    process.exit(decision.exitCode);
  }
}
process.stderr.write(`${MESSAGES.maxRuns(settings.runs)}\n`);
