#!/usr/bin/env node
// PreToolUse guard for Claude Code (registered in .claude/settings.json; runs for subagents too).
// Blocks what a `deny` rule cannot express: push to main by any refspec, force push, --no-verify,
// .env* through Bash, the wrong Node, `ls`/`rg` outside the project, `rg --pre`, an issue label
// status:ready set by the agent, the dev's answer to the AI review written by the agent, the Prisma
// CLI's destructive commands by any runner and the variable that turns off the CLI's own agent guard. Asks before the form of an allowed read that writes or runs
// a program (`git fetch --upload-pack`, `gh api -X POST`) and, in a session of next-loop.mjs, before
// issue comments and any `gh api`. Asks before every `pnpm install` but the exact
// `pnpm install --frozen-lockfile`, before an edit to the repository's own gates, and before
// `gh pr merge` unless it is locked to a SHA and next-check.mjs merge passed for that SHA.
// Contract: exit 2 + stderr blocks; JSON with permissionDecision "ask" on stdout asks; exit 0 defers.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { UNATTENDED_VALUE, UNATTENDED_VARIABLE } from '../scripts/next-check.constants.mjs';
import { judgeInstall } from './guard-install.rules.mjs';
import { judgeReads, judgeUnattendedReads } from './guard-reads.rules.mjs';
import {
  findBodyFiles,
  findCheckedMerge,
  findPushes,
  findPrMerges,
  findScopedReads,
  isInReadScope,
  judgeBashCommand,
  judgeDevDecision,
  judgeFileTool,
  judgePrMergeFlags,
  judgePush,
  judgeScopedReads,
  looksLikeHiddenPush,
  resolveReadPath,
} from './guard.rules.mjs';
import { MESSAGES } from './guard.constants.mjs';
import { resolveNode } from './node-runtime.mjs';

const NEXT_CHECK = join(dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'next-check.mjs');
const NEXT_CHECK_TIMEOUT_MS = 40000;
// The hook inherits the environment of the claude process, which a Bash command cannot change
const judgeSessionReads =
  process.env[UNATTENDED_VARIABLE] === UNATTENDED_VALUE ? judgeUnattendedReads : judgeReads;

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

// Any failure (no gh, no network) asks: the merge is never let through on a guess. A merge not locked
// to a SHA asks even with protection, which does not cover gate:assisted nor a red AI review.
const judgeMerge = ({ cwd, merges }) => {
  const checked = findCheckedMerge(merges);
  if (!checked) return { decision: 'ask', reason: MESSAGES.mergeUnlocked };
  const result = spawnSync(process.execPath, [NEXT_CHECK, 'merge', checked.pr, checked.sha], {
    cwd,
    encoding: 'utf8',
    timeout: NEXT_CHECK_TIMEOUT_MS,
  });
  if (result.status === 0) return null;
  const detail = result.stdout.trim() || result.stderr.trim() || 'Verificação não rodou.';
  return { decision: 'ask', reason: MESSAGES.mergeRefused(detail) };
};

// The real path, so a symlink inside the project cannot point a read elsewhere; null if missing
const realPath = (path) => (existsSync(path) ? realpathSync(path) : null);

// A path that does not exist reads nothing, so a search pattern that looks like a path passes
const findOutsideRead = ({ pathTokens, cwd }) => {
  if (pathTokens.length === 0) return null;
  const gitRoot = gitOutput({ repoDir: cwd, args: ['rev-parse', '--show-toplevel'] });
  const projectRoot = realPath(gitRoot ?? cwd) ?? cwd;
  return (
    pathTokens.find((token) => {
      const resolved = resolveReadPath({ token, cwd, home: homedir() });
      if (resolved === null) return true;
      const real = realPath(resolved);
      return real !== null && !isInReadScope({ path: real, projectRoot });
    }) ?? null
  );
};

// A file that cannot be read gives no text: `-` is the standard input, and gh fails on a missing one
const readBodies = ({ command, cwd }) =>
  findBodyFiles(command).map((file) => {
    try {
      return readFileSync(resolve(cwd, file), 'utf8');
    } catch {
      return '';
    }
  });

const judgeBash = ({ command, cwd }) => {
  // This hook runs on the shell's Node, but Bash commands run after CLAUDE_ENV_FILE, where
  // node-env.mjs put the installed compatible Node first: the same search, so the same Node.
  const node = resolveNode({ cwd, home: homedir(), env: process.env, activeVersion: process.versions.node });
  const commandVerdict = judgeBashCommand({ command, node });
  if (commandVerdict) return commandVerdict;
  const decisionVerdict = judgeDevDecision({ command, bodies: readBodies({ command, cwd }) });
  if (decisionVerdict) return decisionVerdict;

  const reads = findScopedReads(command);
  const readVerdict = judgeScopedReads({
    runsProgram: reads.runsProgram,
    outsidePath: findOutsideRead({ pathTokens: reads.pathTokens, cwd }),
  });
  if (readVerdict) return readVerdict;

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
  const verdict = judgePrMergeFlags(merges) ?? judgeSessionReads(command) ?? judgeInstall(command);
  if (verdict || merges.length === 0) return verdict;
  return judgeMerge({ cwd, merges });
};

const input = readStdin();
if (!input) process.exit(0);

const toolName = String(input.tool_name ?? '');
const toolInput = input.tool_input ?? {};
const cwd = String(input.cwd ?? process.cwd());

if (toolName === 'Bash') respond(judgeBash({ command: String(toolInput.command ?? ''), cwd }));
respond(judgeFileTool({ toolName, toolInput }));
