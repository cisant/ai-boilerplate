// A copy of the boilerplate as npm packs it (package.json "files"): the smoke test applies what a
// project gets from `npx`, and a test can add a module to the copy without touching modules/, or
// commit the copy to give the installer a history.
import { spawnSync } from 'node:child_process';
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

// The maintainer's git settings (signing, hooks) stay out of a test repository
const TEST_GIT = ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null'];

/** Commits everything in `root`, a repository from the first call on, and returns the commit. */
export function commitAll({ root, message }) {
  const git = (...args) => spawnSync('git', [...TEST_GIT, ...args], { cwd: root, encoding: 'utf8' });
  git('init', '--quiet', '-b', 'main');
  git('add', '-A');
  git('commit', '--quiet', '--allow-empty', '-m', message);
  return git('rev-parse', 'HEAD').stdout.trim();
}
