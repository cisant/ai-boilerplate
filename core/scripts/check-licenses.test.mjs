import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  findIncompleteExceptions,
  findLicenseViolations,
  isLicenseAllowed,
} from './check-licenses.rules.mjs';

const SCRIPTS_DIR = dirname(fileURLToPath(import.meta.url));
const CHECK_LICENSES = join(SCRIPTS_DIR, 'check-licenses.mjs');
const POLICY = JSON.parse(readFileSync(join(dirname(SCRIPTS_DIR), '.github', 'license-policy.json'), 'utf8'));
const allowed = ['MIT', 'Apache-2.0'];

describe('isLicenseAllowed', () => {
  test('accepts a listed license', () => {
    assert.equal(isLicenseAllowed({ license: 'MIT', allowed }), true);
  });

  test('refuses copyleft and unknown licenses', () => {
    for (const license of ['GPL-3.0-only', 'AGPL-3.0', 'UNLICENSED', 'Unknown', 'SEE LICENSE IN LICENSE']) {
      assert.equal(isLicenseAllowed({ license, allowed }), false, license);
    }
  });

  test('accepts an OR expression with one allowed side', () => {
    assert.equal(isLicenseAllowed({ license: '(MIT OR GPL-3.0-only)', allowed }), true);
  });

  test('refuses an AND expression with one side outside the policy', () => {
    assert.equal(isLicenseAllowed({ license: '(MIT AND GPL-3.0-only)', allowed }), false);
    assert.equal(isLicenseAllowed({ license: 'MIT AND Apache-2.0', allowed }), true);
  });
});

describe('findLicenseViolations', () => {
  const report = {
    MIT: [{ name: 'fine', versions: ['1.0.0'] }],
    'GPL-3.0-only': [
      { name: 'copyleft', versions: ['2.0.0'] },
      { name: 'decided', versions: ['3.0.0'] },
    ],
  };

  test('names each package outside the policy, except the ones with a recorded exception', () => {
    const policy = { allowed, exceptions: [{ package: 'decided', reason: 'build tool, not shipped' }] };
    assert.deepEqual(findLicenseViolations({ report, policy }), [
      { name: 'copyleft', versions: ['2.0.0'], license: 'GPL-3.0-only' },
    ]);
  });

  // The project records its own exceptions (caniuse-lite with Next, for example): each one must
  // name the package and the reason, however many there are
  test("every exception in this project's policy names the package and the reason", () => {
    assert.deepEqual(findIncompleteExceptions({ policy: POLICY }), []);
  });
});

describe('findIncompleteExceptions', () => {
  test('accepts exceptions with a package and a reason', () => {
    const policy = { exceptions: [{ package: 'caniuse-lite', reason: 'CC-BY-4.0 data, comes with Next' }] };
    assert.deepEqual(findIncompleteExceptions({ policy }), []);
  });

  test('names the exceptions without a package or without a reason', () => {
    const exceptions = [
      { package: 'no-reason' },
      { package: 'blank-reason', reason: '  ' },
      { reason: 'no package' },
    ];
    assert.deepEqual(findIncompleteExceptions({ policy: { exceptions } }), exceptions);
  });
});

describe('check-licenses.mjs', () => {
  let sandbox;

  // A stub pnpm on PATH prints the fixture report, so the test needs no install
  const run = (report, policy = POLICY) => {
    writeFileSync(join(sandbox, 'report.json'), JSON.stringify(report));
    writeFileSync(join(sandbox, '.github', 'license-policy.json'), JSON.stringify(policy));
    return spawnSync(process.execPath, [CHECK_LICENSES, sandbox], {
      encoding: 'utf8',
      env: { ...process.env, PATH: `${join(sandbox, 'bin')}${delimiter}${process.env.PATH}` },
    });
  };

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'check-licenses-'));
    mkdirSync(join(sandbox, '.github'));
    mkdirSync(join(sandbox, 'bin'));
    writeFileSync(join(sandbox, 'bin', 'pnpm'), `#!/bin/sh\ncat "${join(sandbox, 'report.json')}"\n`);
    chmodSync(join(sandbox, 'bin', 'pnpm'), 0o755);
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  test('passes when every license is in the policy', () => {
    const result = run({ MIT: [{ name: 'fine', versions: ['1.0.0'] }] });
    assert.equal(result.status, 0, result.stderr);
  });

  test('fails and names the package with a license outside the policy', () => {
    const result = run({ 'AGPL-3.0': [{ name: 'network-copyleft', versions: ['1.2.3'] }] });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /network-copyleft@1\.2\.3 → AGPL-3\.0/);
  });

  const outsidePolicy = { 'CC-BY-4.0': [{ name: 'caniuse-lite', versions: ['1.0.30001'] }] };

  test('passes when the project recorded an exception with its reason', () => {
    const policy = {
      ...POLICY,
      exceptions: [{ package: 'caniuse-lite', reason: 'browser data, comes with Next' }],
    };
    const result = run(outsidePolicy, policy);
    assert.equal(result.status, 0, result.stderr);
  });

  test('fails on an exception without a reason, even for a package it covers', () => {
    const result = run(outsidePolicy, { ...POLICY, exceptions: [{ package: 'caniuse-lite' }] });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /sem "package" ou sem "reason"/);
  });
});
