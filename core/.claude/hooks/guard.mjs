#!/usr/bin/env node
// PreToolUse guard for Claude Code (registered in .claude/settings.json; runs for subagents too).
// Blocks what a `deny` rule cannot express: push to main by any refspec, force push, --no-verify,
// .env* through Bash, the wrong Node. Asks before an edit to the repository's own gates, and before
// `gh pr merge` unless GitHub itself requires ci-ok on main (the lock behind the allow rule).
// Contract: exit 2 + stderr blocks; JSON with permissionDecision "ask" on stdout asks; exit 0 defers.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  findPushes,
  findPrMerges,
  judgeBashCommand,
  judgeFileTool,
  judgePrMergeFlags,
  judgePush,
  looksLikeHiddenPush,
  nvmrcMajor,
} from './guard.rules.mjs';
import { MESSAGES } from './guard.constants.mjs';

const NEXT_CHECK = join(dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'next-check.mjs');
const NEXT_CHECK_TIMEOUT_MS = 40000;

const readStdin = () => {
  try {
    return JSON.parse(readFileSync(0, 'utf8'));
  } catch {
    return null;
  }
};

const gitOutput = ({ repoDir, args }) => {
  const result = spawnSync('git', ['-C', repoDir, ...args], { encoding: 'utf8', timeout: 5000 });
  return result.status === 0 ? result.stdout.trim() : null;
};

const readWantedNodeMajor = (cwd) => {
  const nvmrc = join(cwd, '.nvmrc');
  return existsSync(nvmrc) ? nvmrcMajor(readFileSync(nvmrc, 'utf8')) : null;
};

const respond = (verdict) => {
  if (!verdict) process.exit(0);
  if (verdict.decision === 'deny') {
    process.stderr.write(`${verdict.reason}\n`);
    process.exit(2);
  }
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: verdict.decision,
        permissionDecisionReason: verdict.reason,
      },
    }),
  );
  process.exit(0);
};

// Any failure (no gh, no network, no protection) asks: the merge is never let through on a guess.
const judgeMerge = (cwd) => {
  const result = spawnSync(process.execPath, [NEXT_CHECK, 'protection'], {
    cwd,
    encoding: 'utf8',
    timeout: NEXT_CHECK_TIMEOUT_MS,
  });
  if (result.status === 0) return null;
  const detail = result.stdout.trim() || result.stderr.trim() || 'Verificação não rodou.';
  return { decision: 'ask', reason: MESSAGES.mergeUnprotected(detail) };
};

const judgeBash = ({ command, cwd }) => {
  const commandVerdict = judgeBashCommand({
    command,
    nodeMajor: process.versions.node.split('.')[0] ?? '',
    wantedNodeMajor: readWantedNodeMajor(cwd),
  });
  if (commandVerdict) return commandVerdict;

  for (const push of findPushes(command)) {
    const repoDir = resolve(cwd, push.repoDir ?? '.');
    const upstream = gitOutput({
      repoDir,
      args: ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}'],
    });
    const pushVerdict = judgePush({
      push,
      currentBranch: gitOutput({ repoDir, args: ['rev-parse', '--abbrev-ref', 'HEAD'] }),
      upstreamBranch: upstream?.split('/').slice(1).join('/') ?? null,
    });
    if (pushVerdict) return pushVerdict;
  }

  if (looksLikeHiddenPush(command)) return { decision: 'ask', reason: MESSAGES.hiddenPush };
  const merges = findPrMerges(command);
  if (merges.length === 0) return null;
  return judgePrMergeFlags(merges) ?? judgeMerge(cwd);
};

const input = readStdin();
if (!input) process.exit(0);

const toolName = String(input.tool_name ?? '');
const toolInput = input.tool_input ?? {};
const cwd = String(input.cwd ?? process.cwd());

if (toolName === 'Bash') respond(judgeBash({ command: String(toolInput.command ?? ''), cwd }));
respond(judgeFileTool({ toolName, toolInput }));
