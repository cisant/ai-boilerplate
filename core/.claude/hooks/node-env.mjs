#!/usr/bin/env node
// SessionStart hook (registered in .claude/settings.json). When the shell opened with a Node outside
// the project's .nvmrc and engines, puts an installed compatible Node first in the PATH of every
// later Bash command, through CLAUDE_ENV_FILE, so commands stay plain (`pnpm verify`) and keep
// matching the permission rules. Never installs anything: with no compatible Node it tells the agent
// to stop and ask the dev. stdout becomes session context; this hook never blocks.
import { appendFileSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';

import { NODE_MESSAGES } from './node-runtime.constants.mjs';
import { resolveNode } from './node-runtime.mjs';
import { pathExport } from './node-runtime.rules.mjs';

const readStdin = () => {
  try {
    return JSON.parse(readFileSync(0, 'utf8'));
  } catch {
    return {};
  }
};

const input = readStdin();
const activeVersion = process.versions.node;
const node = resolveNode({
  cwd: String(input.cwd ?? process.cwd()),
  home: homedir(),
  env: process.env,
  activeVersion,
});

const envFile = process.env.CLAUDE_ENV_FILE;
if (node.status === 'installed' && envFile) {
  appendFileSync(envFile, pathExport(node.bin));
  process.stdout.write(
    NODE_MESSAGES.switched({ version: node.version, bin: node.bin, active: activeVersion }),
  );
}
if (node.status === 'installed' && !envFile) {
  process.stdout.write(NODE_MESSAGES.noEnvFile({ version: node.version, bin: node.bin }));
}
if (node.status === 'missing') {
  process.stdout.write(NODE_MESSAGES.missing(node));
}
