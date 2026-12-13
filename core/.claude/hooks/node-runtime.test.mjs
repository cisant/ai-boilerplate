import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';

import { NODE_ENV_HOOK, isolatedNodeEnv } from './guard-test.constants.mjs';
import {
  installHint,
  installTarget,
  parseEngines,
  parseVersion,
  pathExport,
  pickCompatible,
  satisfiesPin,
} from './node-runtime.rules.mjs';

const PIN = { nvmrc: '22', engines: '>=22.22.0 <23' };

describe('node-runtime rules', () => {
  test('reads the usual .nvmrc formats', () => {
    assert.deepEqual(parseVersion('22\n')?.parts, [22]);
    assert.deepEqual(parseVersion('v22.11.0')?.parts, [22, 11, 0]);
    assert.deepEqual(parseVersion('22.x')?.parts, [22]);
    assert.equal(parseVersion('lts/*'), null);
  });

  test('holds a version to both the .nvmrc and engines.node', () => {
    assert.equal(satisfiesPin({ version: '22.23.2', pin: PIN }), true);
    assert.equal(satisfiesPin({ version: 'v22.22.0', pin: PIN }), true);
    assert.equal(satisfiesPin({ version: '22.12.0', pin: PIN }), false);
    assert.equal(satisfiesPin({ version: '23.1.0', pin: PIN }), false);
    assert.equal(satisfiesPin({ version: '18.14.2', pin: PIN }), false);
  });

  test('reads engines alternatives and partial versions', () => {
    const engines = parseEngines('20.x || >=22 <23');
    assert.equal(engines?.([20, 5, 0]), true);
    assert.equal(engines?.([22, 1, 0]), true);
    assert.equal(engines?.([21, 0, 0]), false);
  });

  test('treats an engines range it cannot read as no constraint', () => {
    assert.equal(parseEngines('^22.1.0'), null);
    assert.equal(satisfiesPin({ version: '22.0.0', pin: { nvmrc: '22', engines: '~22.1' } }), true);
  });

  test('picks the highest installed Node that fits', () => {
    const candidates = [
      { version: 'v22.12.0', bin: 'a' },
      { version: 'v22.23.2', bin: 'b' },
      { version: 'v22.22.3', bin: 'c' },
      { version: 'v26.3.0', bin: 'd' },
    ];
    assert.equal(pickCompatible({ candidates, pin: PIN })?.bin, 'b');
    assert.equal(pickCompatible({ candidates: [candidates[0]], pin: PIN }), null);
  });

  test('installs what the .nvmrc says, else the engines major', () => {
    assert.equal(installTarget(PIN), '22');
    assert.equal(installTarget({ nvmrc: null, engines: '>=20.1 <21' }), '20');
  });

  test('gives the install command of each manager found', () => {
    assert.equal(
      installHint({ managerNames: ['nvm', 'volta'], wanted: '22' }),
      'nvm install 22 ou volta install node@22',
    );
    assert.match(installHint({ managerNames: [], wanted: '22' }), /nodejs\.org/);
  });

  test('quotes the folder it puts in PATH', () => {
    assert.equal(pathExport("/x/it's/bin"), `export PATH='/x/it'\\''s/bin':"$PATH"\n`);
  });
});

describe('node-env.mjs (SessionStart)', () => {
  let sandbox;
  let home;
  let envFile;

  const project = (name, files) => {
    const dir = join(sandbox, name);
    mkdirSync(dir);
    for (const [file, content] of Object.entries(files)) writeFileSync(join(dir, file), content);
    return dir;
  };

  const runSessionStart = (cwd) => {
    writeFileSync(envFile, '');
    return spawnSync(process.execPath, [NODE_ENV_HOOK], {
      input: JSON.stringify({ hook_event_name: 'SessionStart', source: 'startup', cwd }),
      env: { ...isolatedNodeEnv(home), CLAUDE_ENV_FILE: envFile },
      encoding: 'utf8',
    });
  };

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'node-env-'));
    home = join(sandbox, 'home');
    envFile = join(sandbox, 'env.sh');
    const bin = join(home, '.local', 'share', 'mise', 'installs', 'node', '1.4.0', 'bin');
    mkdirSync(bin, { recursive: true });
    writeFileSync(join(bin, 'node'), '');
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  test('changes nothing when the active Node fits', () => {
    const cwd = project('fits', { '.nvmrc': process.versions.node.split('.')[0] ?? '' });
    const result = runSessionStart(cwd);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(envFile, 'utf8'), '');
    assert.equal(result.stdout, '');
  });

  test('puts the installed compatible Node first in PATH and says so', () => {
    const cwd = project('installed', { '.nvmrc': '1' });
    const result = runSessionStart(cwd);
    assert.equal(result.status, 0, result.stderr);
    assert.match(
      readFileSync(envFile, 'utf8'),
      /^export PATH='.+\/mise\/installs\/node\/1\.4\.0\/bin':"\$PATH"\n$/,
    );
    assert.match(result.stdout, /1\.4\.0/);
  });

  test('installs nothing and tells the agent to ask the dev when none fits', () => {
    const cwd = project('missing', { '.nvmrc': '2' });
    const result = runSessionStart(cwd);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(envFile, 'utf8'), '');
    assert.match(result.stdout, /peça ao dev/);
    assert.match(result.stdout, /mise install node@2/);
  });

  test('changes nothing in a project that pins no Node', () => {
    const result = runSessionStart(project('unpinned', {}));
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(envFile, 'utf8'), '');
  });
});
