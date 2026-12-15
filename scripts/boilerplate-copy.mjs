// A copy of the boilerplate as npm packs it (package.json "files"): the smoke test applies what a
// project gets from `npx`, and a test can add a module to the copy without touching modules/.
import { cpSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BOILERPLATE_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

/** Copies the boilerplate into `into` and returns the path of its apply.mjs. */
export function copyBoilerplate({ into }) {
  const { files } = JSON.parse(readFileSync(join(BOILERPLATE_ROOT, 'package.json'), 'utf8'));
  for (const path of ['package.json', ...files]) {
    cpSync(join(BOILERPLATE_ROOT, path), join(into, path), { recursive: true });
  }
  return join(into, 'apply.mjs');
}
