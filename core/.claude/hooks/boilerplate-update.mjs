#!/usr/bin/env node
// SessionStart hook (registered in .claude/settings.json). When the boilerplate changed the core or a
// module of this project since it was applied, asks the agent to tell the dev. It only informs: with
// no manifest, no commit, no network or no access it says nothing, and it never blocks the session.
// stdout becomes session context. A hook because the agent skips the same check as an instruction.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  COMPARE_FILTER,
  COMPARE_TIMEOUT_MS,
  MANIFEST_FILE,
  UPDATE_NOTICE,
} from './boilerplate-update.constants.mjs';
import { comparePath, hasUpdate } from './boilerplate-update.rules.mjs';

const PROJECT_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

const readManifest = () => {
  try {
    return JSON.parse(readFileSync(join(PROJECT_ROOT, MANIFEST_FILE), 'utf8'));
  } catch {
    return {};
  }
};

const compare = (path) =>
  spawnSync('gh', ['api', path, '--jq', COMPARE_FILTER], { encoding: 'utf8', timeout: COMPARE_TIMEOUT_MS });

// A session of next-loop.mjs has nobody to tell
const hasDev = process.env.NEXT_LOOP_UNATTENDED !== '1';
const manifest = readManifest();
const path = comparePath(manifest);

if (hasDev && path !== null) {
  const { status, stdout } = compare(path);
  const isOutdated = status === 0 && hasUpdate({ comparison: stdout, modules: manifest.modules ?? [] });
  if (isOutdated) process.stdout.write(UPDATE_NOTICE);
}
