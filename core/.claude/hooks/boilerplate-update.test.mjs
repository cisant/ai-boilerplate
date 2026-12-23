import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { UPDATE_NOTICE } from './boilerplate-update.constants.mjs';
import { comparePath, hasUpdate } from './boilerplate-update.rules.mjs';

const HOOKS_DIR = dirname(fileURLToPath(import.meta.url));
const HOOK_FILES = [
  'boilerplate-update.mjs',
  'boilerplate-update.rules.mjs',
  'boilerplate-update.constants.mjs',
];
const COMMIT = '9b9ab1a';

describe('boilerplate update rules', () => {
  test('compares the applied commit with main', () => {
    assert.equal(comparePath({ commit: COMMIT }), 'repos/cisant/ai-boilerplate/compare/9b9ab1a...main');
  });

  test('has nothing to compare without a commit, or with a value that is not one', () => {
    assert.equal(comparePath({}), null);
    assert.equal(comparePath({ commit: 'main/../../../user' }), null);
  });

  test('a change in the core is an update', () => {
    assert.equal(hasUpdate({ comparison: 'ahead\nREADME.md\ncore/AGENTS.md\n', modules: [] }), true);
  });

  test('a change in a module counts only when the project has it', () => {
    const comparison = 'ahead\nmodules/web/module.json\n';
    assert.equal(hasUpdate({ comparison, modules: ['web'] }), true);
    assert.equal(hasUpdate({ comparison, modules: ['web-next', 'database'] }), false);
  });

  test('a change only in the boilerplate itself is not an update', () => {
    assert.equal(hasUpdate({ comparison: 'ahead\nREADME.md\napply.mjs\n', modules: ['web'] }), false);
  });

  test('up to date, or on a commit main does not follow, is not an update', () => {
    assert.equal(hasUpdate({ comparison: 'identical\n', modules: [] }), false);
    assert.equal(hasUpdate({ comparison: 'diverged\ncore/AGENTS.md\n', modules: [] }), false);
  });
});

describe('boilerplate-update.mjs (SessionStart)', () => {
  let sandbox;
  let project;
  let called;

  // A stand-in gh, first in PATH, that leaves a mark when called: the test never reaches GitHub
  const runHook = ({ manifest, output = '', exitCode = 0, env = {} }) => {
    rmSync(called, { force: true });
    writeFileSync(join(project, '.boilerplate.json'), manifest);
    const gh = join(sandbox, 'bin', 'gh');
    writeFileSync(gh, `#!/bin/sh\necho "$@" > '${called}'\nprintf '${output}'\nexit ${exitCode}\n`);
    chmodSync(gh, 0o755);
    return spawnSync(process.execPath, [join(project, '.claude', 'hooks', 'boilerplate-update.mjs')], {
      env: {
        ...process.env,
        NEXT_LOOP_UNATTENDED: '',
        PATH: `${join(sandbox, 'bin')}${delimiter}${process.env.PATH}`,
        ...env,
      },
      encoding: 'utf8',
    });
  };
  const applied = JSON.stringify({ commit: COMMIT, modules: ['web'] });
  const outdated = 'ahead\\ncore/AGENTS.md\\n';

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'boilerplate-update-'));
    project = join(sandbox, 'project');
    called = join(sandbox, 'called');
    mkdirSync(join(sandbox, 'bin'));
    mkdirSync(join(project, '.claude', 'hooks'), { recursive: true });
    for (const file of HOOK_FILES) cpSync(join(HOOKS_DIR, file), join(project, '.claude', 'hooks', file));
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  test('asks the agent to tell the dev when the project is behind', () => {
    const result = runHook({ manifest: applied, output: outdated });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, UPDATE_NOTICE);
    assert.match(
      readFileSync(called, 'utf8'),
      /^api repos\/cisant\/ai-boilerplate\/compare\/9b9ab1a\.\.\.main --jq/,
    );
  });

  test('says nothing when the project is up to date', () => {
    const result = runHook({ manifest: applied, output: 'identical\\n' });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, '');
  });

  test('says nothing, and does not fail, when gh fails or the manifest cannot be read', () => {
    for (const run of [{ manifest: applied, output: outdated, exitCode: 1 }, { manifest: 'not json' }]) {
      const result = runHook(run);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stdout, '');
    }
  });

  test('does not call GitHub in a session of next-loop.mjs', () => {
    const result = runHook({ manifest: applied, output: outdated, env: { NEXT_LOOP_UNATTENDED: '1' } });
    assert.equal(result.stdout, '');
    assert.equal(existsSync(called), false);
  });

  test('its registration never blocks a session, not even without the script in the tree', () => {
    const settings = JSON.parse(readFileSync(join(HOOKS_DIR, '..', 'settings.json'), 'utf8'));
    const registered = settings.hooks.SessionStart.flatMap(({ hooks }) => hooks).find(({ command }) =>
      command.includes('boilerplate-update.mjs'),
    );
    const result = spawnSync('sh', ['-c', registered.command], {
      cwd: sandbox,
      env: { ...process.env, CLAUDE_PROJECT_DIR: join(sandbox, 'missing') },
      encoding: 'utf8',
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, '');
  });
});
