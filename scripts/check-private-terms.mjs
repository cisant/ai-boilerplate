#!/usr/bin/env node
// Fails when a file about to be published contains a term from .private-terms (kept out of Git):
// names of past projects, internal hosts, people. Scans the staged files (pre-commit) or, with
// --all, every tracked file.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

import { BINARY_EXTENSIONS, MESSAGES, TERMS_FILE } from './check-private-terms.constants.mjs';
import { findTerms, parseTerms } from './check-private-terms.rules.mjs';

const root = spawnSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).stdout.trim();
const termsPath = join(root, TERMS_FILE);

if (!existsSync(termsPath)) {
  process.stdout.write(MESSAGES.noTermsFile);
  process.exit(0);
}

const terms = parseTerms(readFileSync(termsPath, 'utf8'));
const listArgs = process.argv.includes('--all')
  ? ['ls-files']
  : ['diff', '--cached', '--name-only', '--diff-filter=ACMR'];
const files = spawnSync('git', listArgs, { cwd: root, encoding: 'utf8' })
  .stdout.split('\n')
  .filter((file) => file !== '' && !BINARY_EXTENSIONS.includes(extname(file).toLowerCase()))
  .filter((file) => existsSync(join(root, file)));

const findings = files.flatMap((file) =>
  findTerms({ text: readFileSync(join(root, file), 'utf8'), terms }).map(
    ({ term, line }) => `${file}:${line} → "${term}"`,
  ),
);

if (findings.length > 0) {
  process.stderr.write(`${MESSAGES.found}\n- ${findings.join('\n- ')}\n`);
  process.exit(1);
}
process.stdout.write(MESSAGES.clean(files.length, terms.length));
