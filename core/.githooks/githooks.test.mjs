import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';

import { findCommitMessageProblems } from './commit-msg.rules.mjs';
import {
  BLOCKED_PUSHES,
  GIT_ENV,
  HOOKS_DIR,
  INVALID_MESSAGES,
  PUSH_MESSAGE_MARKER,
  REPO_ROOT,
  VALID_MESSAGES,
} from './githooks-test.constants.mjs';

const run = ({ command, args, cwd, env = GIT_ENV }) =>
  spawnSync(command, args, { cwd, env, encoding: 'utf8' });

const git = ({ args, cwd }) => {
  const result = run({ command: 'git', args, cwd });
  assert.equal(result.status, 0, `git ${args.join(' ')} failed: ${result.stderr}`);
  return result.stdout.trim();
};

const commit = ({ cwd, message }) => {
  writeFileSync(join(cwd, 'file.txt'), message);
  git({ args: ['add', 'file.txt'], cwd });
  git({ args: ['commit', '-m', `chore: ${message}\n\nRefs: #1`], cwd });
};

describe('pre-push hook', () => {
  let sandbox;
  let remote;
  let work;
  let initialMainSha;

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'pre-push-'));
    remote = join(sandbox, 'remote.git');
    work = join(sandbox, 'work');

    git({ args: ['init', '--bare', '-b', 'main', remote], cwd: sandbox });
    git({ args: ['init', '-b', 'main', work], cwd: sandbox });
    git({ args: ['remote', 'add', 'origin', remote], cwd: work });
    commit({ cwd: work, message: 'initial' });
    git({ args: ['push', 'origin', 'main'], cwd: work });
    initialMainSha = git({ args: ['rev-parse', 'main'], cwd: remote });

    git({ args: ['config', 'core.hooksPath', HOOKS_DIR], cwd: work });
    commit({ cwd: work, message: 'second on main' });
    git({ args: ['switch', '-c', 'feat/x'], cwd: work });
    commit({ cwd: work, message: 'feature' });
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  for (const refspec of BLOCKED_PUSHES) {
    test(`refuses a push to main written as ${refspec}`, () => {
      const result = run({ command: 'git', args: ['push', 'origin', refspec], cwd: work });

      assert.notEqual(result.status, 0);
      assert.match(result.stderr, new RegExp(PUSH_MESSAGE_MARKER));
      assert.equal(git({ args: ['rev-parse', 'main'], cwd: remote }), initialMainSha);
    });
  }

  test('lets a push to any other branch through', () => {
    const result = run({ command: 'git', args: ['push', 'origin', 'feat/x'], cwd: work });

    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      git({ args: ['rev-parse', 'feat/x'], cwd: remote }),
      git({ args: ['rev-parse', 'feat/x'], cwd: work }),
    );
  });

  test('refuses a commit whose message is out of format', () => {
    writeFileSync(join(work, 'file.txt'), 'bad message');
    git({ args: ['add', 'file.txt'], cwd: work });
    const result = run({ command: 'git', args: ['commit', '-m', 'mudanças'], cwd: work });

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Commit recusado/);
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

describe('prepare script', () => {
  const { scripts } = JSON.parse(readFileSync(join(REPO_ROOT, 'package.json'), 'utf8'));
  let sandbox;

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'prepare-'));
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  test('activates the hooks directory inside a git repository', () => {
    const repository = join(sandbox, 'repository');
    git({ args: ['init', '-b', 'main', repository], cwd: sandbox });

    const result = run({ command: 'sh', args: ['-c', scripts.prepare], cwd: repository });

    assert.equal(result.status, 0, result.stderr);
    assert.equal(git({ args: ['config', 'core.hooksPath'], cwd: repository }), '.githooks');
  });

  test('succeeds without touching anything outside a git repository', () => {
    const plainDirectory = join(sandbox, 'plain');
    mkdirSync(plainDirectory);

    const result = run({
      command: 'sh',
      args: ['-c', scripts.prepare],
      cwd: plainDirectory,
      env: { ...GIT_ENV, GIT_CEILING_DIRECTORIES: sandbox },
    });

    assert.equal(result.status, 0, result.stderr);
  });
});
