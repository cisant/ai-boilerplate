#!/usr/bin/env node
// Fails when an app or package with TypeScript does not enforce the coverage floor: without a
// test:coverage script and the thresholds in its vitest config, `pnpm test:coverage` skips it in
// silence and the floor of code.md §9 never applies.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { MESSAGES } from './check-coverage.constants.mjs';
import {
  findCoverageGaps,
  findVitestConfig,
  hasTypeScriptSource,
  listPackageDirs,
} from './check-coverage.rules.mjs';

const root = resolve(process.argv[2] ?? '.');

// Tracked files and new ones not ignored: node_modules, dist and coverage stay out
const listed = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
  cwd: root,
  encoding: 'utf8',
});
if (listed.status !== 0) {
  process.stderr.write(listed.stderr);
  process.exit(1);
}
const files = listed.stdout.split('\n').filter((file) => file !== '' && existsSync(join(root, file)));

const checked = listPackageDirs(files).filter((dir) => hasTypeScriptSource({ files, dir }));
const findings = checked.flatMap((dir) => {
  const { scripts = {} } = JSON.parse(readFileSync(join(root, dir, 'package.json'), 'utf8'));
  const config = findVitestConfig({ files, dir });
  const configText = config === undefined ? undefined : readFileSync(join(root, config), 'utf8');
  return findCoverageGaps({ scripts, configText }).map((gap) => `${dir} → ${gap}`);
});

if (findings.length > 0) {
  process.stderr.write(`${MESSAGES.found}\n- ${findings.join('\n- ')}\n${MESSAGES.fix}\n`);
  process.exit(1);
}
process.stdout.write(MESSAGES.ok(checked.length));
