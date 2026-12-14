// A copy of the boilerplate as npm packs it (package.json "files"), plus the fixture modules: lets the
// tests and the smoke test apply a module that exists only to prove the installer, without listing it
// among the modules a project can choose.
import { cpSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BOILERPLATE_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const FIXTURE_MODULES = join(BOILERPLATE_ROOT, 'scripts', 'fixtures', 'modules');

/** Copies the boilerplate into `into` and returns the path of its apply.mjs. */
export function copyBoilerplate({ into }) {
  const { files } = JSON.parse(readFileSync(join(BOILERPLATE_ROOT, 'package.json'), 'utf8'));
  for (const path of ['package.json', ...files]) {
    cpSync(join(BOILERPLATE_ROOT, path), join(into, path), { recursive: true });
  }
  cpSync(FIXTURE_MODULES, join(into, 'modules'), { recursive: true });
  return join(into, 'apply.mjs');
}
