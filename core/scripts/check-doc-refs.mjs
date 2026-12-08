#!/usr/bin/env node
// Fails when a markdown link (or a CLAUDE.md @import) points to a file that does not exist.
// Docs that point nowhere are how documentation starts to lie (.sdd/REVIEW-CONTRACT.md, phase 2).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

import { MESSAGES, SKIPPED_DIRECTORIES, SKIPPED_PATHS } from './check-doc-refs.constants.mjs';
import { findLocalTargets } from './check-doc-refs.rules.mjs';

const root = resolve(process.argv[2] ?? '.');

const listMarkdown = (directory) =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return SKIPPED_DIRECTORIES.includes(entry.name) ? [] : listMarkdown(path);
    return entry.name.endsWith('.md') ? [path] : [];
  });

const files = listMarkdown(root).filter(
  (file) => !SKIPPED_PATHS.some((pattern) => pattern.test(relative(root, file))),
);

const broken = files.flatMap((file) =>
  findLocalTargets(readFileSync(file, 'utf8'))
    .filter(
      (target) =>
        !existsSync(resolve(target.startsWith('/') ? root : dirname(file), target.replace(/^\//, ''))),
    )
    .map((target) => `${relative(root, file)} → ${target}`),
);

if (broken.length > 0) {
  process.stderr.write(`${MESSAGES.broken}\n- ${broken.join('\n- ')}\n${MESSAGES.fix}\n`);
  process.exit(1);
}
process.stdout.write(MESSAGES.ok(files.length));
