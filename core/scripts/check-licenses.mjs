#!/usr/bin/env node
// Fails when an installed package has a license outside .github/license-policy.json. A copyleft or
// unknown license arrives with a dependency, often one an agent suggested (security.md §5).
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { LICENSES_COMMAND, MESSAGES, POLICY_FILE } from './check-licenses.constants.mjs';
import { findIncompleteExceptions, findLicenseViolations } from './check-licenses.rules.mjs';

const root = resolve(process.argv[2] ?? '.');
const policy = JSON.parse(readFileSync(join(root, POLICY_FILE), 'utf8'));

const incomplete = findIncompleteExceptions({ policy });
if (incomplete.length > 0) {
  const lines = incomplete.map((exception) => JSON.stringify(exception));
  process.stderr.write(`${MESSAGES.incomplete}\n- ${lines.join('\n- ')}\n${MESSAGES.incompleteFix}\n`);
  process.exit(1);
}

// Without an install pnpm still lists every package, each one as Unknown, and exits 0 (#185)
if (!existsSync(join(root, 'node_modules'))) {
  process.stderr.write(MESSAGES.notInstalled);
  process.exit(1);
}

const listed = spawnSync('pnpm', LICENSES_COMMAND, { cwd: root, encoding: 'utf8' });
if (listed.status !== 0) {
  process.stderr.write(`${MESSAGES.noReport}\n${listed.stderr}`);
  process.exit(1);
}

const report = JSON.parse(listed.stdout);
const violations = findLicenseViolations({ report, policy });

if (violations.length > 0) {
  const lines = violations.map(
    ({ name, versions, license }) => `${name}@${versions.join(', ')} → ${license}`,
  );
  process.stderr.write(`${MESSAGES.found}\n- ${lines.join('\n- ')}\n${MESSAGES.fix}\n`);
  process.exit(1);
}
const count = Object.values(report).reduce((total, packages) => total + packages.length, 0);
process.stdout.write(MESSAGES.ok(count));
