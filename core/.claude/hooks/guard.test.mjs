import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';

import {
  ALLOWED_ON_FEATURE_BRANCH,
  ASKED_ON_FEATURE_BRANCH,
  BLOCKED_ON_FEATURE_BRANCH,
  BLOCKED_ON_MAIN,
  GIT_ENV,
  GUARD,
  READ_ONLY_COMMANDS,
  READONLY_BASH,
  WRITING_COMMANDS,
} from './guard-test.constants.mjs';
import { nvmrcMajor } from './guard.rules.mjs';

const runHook = ({ hook, input }) =>
  spawnSync(process.execPath, [hook], { input: JSON.stringify(input), env: GIT_ENV, encoding: 'utf8' });

const git = ({ args, cwd }) => {
  const result = spawnSync('git', args, { cwd, env: GIT_ENV, encoding: 'utf8' });
  assert.equal(result.status, 0, `git ${args.join(' ')} failed: ${result.stderr}`);
};

const bash = ({ command, cwd }) => ({ tool_name: 'Bash', tool_input: { command }, cwd });

const decisionOf = (result) => {
  if (result.status === 2) return 'deny';
  if (result.stdout.trim() === '') return 'none';
  return JSON.parse(result.stdout).hookSpecificOutput.permissionDecision;
};

describe('guard.mjs', () => {
  let sandbox;
  let feature;
  let onMain;

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'guard-'));
    feature = join(sandbox, 'feature');
    onMain = join(sandbox, 'main');
    for (const repo of [feature, onMain]) {
      git({ args: ['init', '-b', 'main', repo], cwd: sandbox });
      writeFileSync(join(repo, 'file.txt'), 'x');
      // Same major as the running Node, so the Node guard stays out of these cases
      writeFileSync(join(repo, '.nvmrc'), process.versions.node.split('.')[0]);
      git({ args: ['add', '.'], cwd: repo });
      git({ args: ['commit', '-m', 'initial'], cwd: repo });
    }
    git({ args: ['switch', '-c', 'feat/x'], cwd: feature });
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  for (const command of BLOCKED_ON_FEATURE_BRANCH) {
    test(`blocks: ${command}`, () => {
      const result = runHook({ hook: GUARD, input: bash({ command, cwd: feature }) });
      assert.equal(decisionOf(result), 'deny', result.stdout);
      assert.match(result.stderr, /Bloqueado/);
    });
  }

  for (const command of ALLOWED_ON_FEATURE_BRANCH) {
    test(`defers to the permission rules: ${command}`, () => {
      const result = runHook({ hook: GUARD, input: bash({ command, cwd: feature }) });
      assert.equal(decisionOf(result), 'none', result.stderr);
    });
  }

  for (const command of ASKED_ON_FEATURE_BRANCH) {
    test(`asks when the push is hidden: ${command}`, () => {
      const result = runHook({ hook: GUARD, input: bash({ command, cwd: feature }) });
      assert.equal(decisionOf(result), 'ask');
    });
  }

  for (const command of BLOCKED_ON_MAIN) {
    test(`blocks a push without refspec from main: ${command}`, () => {
      const result = runHook({ hook: GUARD, input: bash({ command, cwd: onMain }) });
      assert.equal(decisionOf(result), 'deny');
    });
  }

  test('blocks reading .env with the Read tool', () => {
    const input = { tool_name: 'Read', tool_input: { file_path: `${feature}/.env.local` }, cwd: feature };
    assert.equal(decisionOf(runHook({ hook: GUARD, input })), 'deny');
  });

  test('blocks grepping .env files', () => {
    const input = { tool_name: 'Grep', tool_input: { pattern: 'KEY', glob: '.env*' }, cwd: feature };
    assert.equal(decisionOf(runHook({ hook: GUARD, input })), 'deny');
  });

  test('lets the agent read .env.example', () => {
    const input = { tool_name: 'Read', tool_input: { file_path: `${feature}/.env.example` }, cwd: feature };
    assert.equal(decisionOf(runHook({ hook: GUARD, input })), 'none');
  });

  test('asks before editing a gate of the repository', () => {
    const input = {
      tool_name: 'Edit',
      tool_input: { file_path: `${feature}/.github/workflows/ci.yml` },
      cwd: feature,
    };
    assert.equal(decisionOf(runHook({ hook: GUARD, input })), 'ask');
  });

  test('blocks a Node runtime when .nvmrc pins another major', () => {
    writeFileSync(join(sandbox, '.nvmrc'), '1');
    const result = runHook({ hook: GUARD, input: bash({ command: 'pnpm test', cwd: sandbox }) });
    assert.equal(decisionOf(result), 'deny');
    assert.match(result.stderr, /nvm use/);
  });

  test('lets the command that switches Node through', () => {
    writeFileSync(join(sandbox, '.nvmrc'), '1');
    const command = '. "$NVM_DIR/nvm.sh"; nvm use; pnpm test';
    assert.equal(decisionOf(runHook({ hook: GUARD, input: bash({ command, cwd: sandbox }) })), 'none');
  });

  test('ignores input it cannot parse', () => {
    const result = spawnSync(process.execPath, [GUARD], { input: 'not json', encoding: 'utf8' });
    assert.equal(result.status, 0);
  });
});

describe('nvmrcMajor', () => {
  test('reads the major of the usual formats', () => {
    assert.equal(nvmrcMajor('22\n'), '22');
    assert.equal(nvmrcMajor('v22.11.0'), '22');
    assert.equal(nvmrcMajor('lts/*'), null);
  });
});

describe('readonly-bash.mjs (auditor)', () => {
  for (const command of READ_ONLY_COMMANDS) {
    test(`lets a read-only command through: ${command}`, () => {
      const result = runHook({ hook: READONLY_BASH, input: bash({ command, cwd: '.' }) });
      assert.equal(result.status, 0, result.stderr);
    });
  }

  for (const command of WRITING_COMMANDS) {
    test(`blocks: ${command}`, () => {
      const result = runHook({ hook: READONLY_BASH, input: bash({ command, cwd: '.' }) });
      assert.equal(result.status, 2);
      assert.match(result.stderr, /somente leitura/);
    });
  }

  test('fails closed on input it cannot parse', () => {
    const result = spawnSync(process.execPath, [READONLY_BASH], { input: 'not json', encoding: 'utf8' });
    assert.equal(result.status, 2);
  });
});
