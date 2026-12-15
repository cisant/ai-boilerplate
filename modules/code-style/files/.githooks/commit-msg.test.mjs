import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';

import { findCommitMessageProblems } from './commit-msg.rules.mjs';
import {
  GIT_ENV,
  HOOKS_DIR,
  INVALID_MESSAGES,
  REFUSED_MARKER,
  VALID_MESSAGES,
} from './commit-msg-test.constants.mjs';

const git = ({ args, cwd }) => spawnSync('git', args, { cwd, env: GIT_ENV, encoding: 'utf8' });

describe('commit-msg hook', () => {
  let sandbox;

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'commit-msg-'));
    assert.equal(git({ args: ['init', '-q', '-b', 'main'], cwd: sandbox }).status, 0);
    assert.equal(git({ args: ['config', 'core.hooksPath', HOOKS_DIR], cwd: sandbox }).status, 0);
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  test('refuses a commit whose message is out of format', () => {
    const result = git({ args: ['commit', '--allow-empty', '-m', 'mudanças'], cwd: sandbox });

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, new RegExp(REFUSED_MARKER));
  });

  test('lets a commit in the format through', () => {
    const result = git({ args: ['commit', '--allow-empty', '-m', VALID_MESSAGES[0] ?? ''], cwd: sandbox });

    assert.equal(result.status, 0, result.stderr);
  });
});

describe('commit message rules', () => {
  for (const message of VALID_MESSAGES) {
    test(`accepts: ${JSON.stringify(message.slice(0, 50))}`, () => {
      assert.deepEqual(findCommitMessageProblems(message), []);
    });
  }

  for (const message of INVALID_MESSAGES) {
    test(`rejects: ${JSON.stringify(message.slice(0, 50))}`, () => {
      assert.notDeepEqual(findCommitMessageProblems(message), []);
    });
  }
});
