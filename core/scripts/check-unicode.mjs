#!/usr/bin/env node
// Fails when a text file of the repository (tracked, or new and not ignored) has an invisible or
// bidirectional code point. Those hide instructions from the reviewer and the agent reads them
// (.sdd/knowledge/contexts/security.md §7).
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

import { ALLOWED_PATHS, BINARY_EXTENSIONS, MESSAGES } from './check-unicode.constants.mjs';
import { findHiddenUnicode } from './check-unicode.rules.mjs';

const root = resolve(process.argv[2] ?? '.');

const listed = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
  cwd: root,
  encoding: 'utf8',
});
if (listed.status !== 0) {
  process.stderr.write(listed.stderr);
  process.exit(1);
}

const files = listed.stdout
  .split('\n')
  .filter((file) => file !== '' && !BINARY_EXTENSIONS.includes(extname(file).toLowerCase()))
  .filter((file) => !ALLOWED_PATHS.some((pattern) => pattern.test(file)))
  .filter((file) => existsSync(join(root, file)));

const findings = files.flatMap((file) =>
  findHiddenUnicode(readFileSync(join(root, file), 'utf8')).map(
    ({ line, column, codePoint, kind }) => `${file}:${line}:${column} → ${codePoint} (${kind})`,
  ),
);

if (findings.length > 0) {
  process.stderr.write(`${MESSAGES.found}\n- ${findings.join('\n- ')}\n${MESSAGES.fix}\n`);
  process.exit(1);
}
process.stdout.write(MESSAGES.ok(files.length));
