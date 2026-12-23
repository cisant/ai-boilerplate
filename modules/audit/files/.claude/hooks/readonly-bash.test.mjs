import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';

import {
  AGENT_HOOK_COMMAND_PATTERN,
  AUDITOR_AGENT,
  BLOCKED_COMMANDS,
  GIT_ENV,
  GREP_REPO_FILES,
  GREP_SECRET,
  GREP_SYMBOL,
  HOOKS_DIR,
  READ_ONLY_COMMANDS,
  READONLY_BASH,
} from './readonly-bash-test.constants.mjs';

const inputFor = (command) => JSON.stringify({ tool_name: 'Bash', tool_input: { command } });

const runHook = (input) => spawnSync(process.execPath, [READONLY_BASH], { input, encoding: 'utf8' });

const git = ({ args, cwd }) => {
  const result = spawnSync('git', args, { cwd, env: GIT_ENV, encoding: 'utf8' });
  assert.equal(result.status, 0, `git ${args.join(' ')} failed: ${result.stderr}`);
};

describe('readonly-bash.mjs (auditor)', () => {
  for (const command of READ_ONLY_COMMANDS) {
    test(`approves a read: ${command}`, () => {
      const result = runHook(inputFor(command));
      assert.equal(result.status, 0, result.stderr);
      assert.equal(JSON.parse(result.stdout).hookSpecificOutput.permissionDecision, 'allow');
    });
  }

  for (const [reason, commands] of Object.entries(BLOCKED_COMMANDS)) {
    describe(`blocks ${reason}`, () => {
      for (const command of commands) {
        test(JSON.stringify(command), () => {
          const result = runHook(inputFor(command));
          assert.equal(result.status, 2);
          assert.equal(result.stdout, '');
          assert.match(result.stderr, /somente leitura/);
        });
      }
    });
  }

  test('blocks input it cannot parse', () => {
    assert.equal(runHook('not json').status, 2);
  });
});

describe('git grep, as the auditor may run it', () => {
  let repo;

  before(() => {
    repo = mkdtempSync(join(tmpdir(), 'auditor-grep-'));
    git({ args: ['init', '-b', 'main', repo], cwd: repo });
    for (const { path, content } of GREP_REPO_FILES) writeFileSync(join(repo, path), content);
    const trackedPaths = GREP_REPO_FILES.filter(({ tracked }) => tracked).map(({ path }) => path);
    git({ args: ['add', ...trackedPaths], cwd: repo });
    git({ args: ['commit', '-m', 'initial'], cwd: repo });
  });

  after(() => {
    rmSync(repo, { recursive: true, force: true });
  });

  const grep = (pattern) =>
    spawnSync('git', ['grep', '-n', pattern], { cwd: repo, env: GIT_ENV, encoding: 'utf8' });

  test('finds a symbol in a tracked file', () => {
    assert.match(grep(GREP_SYMBOL).stdout, /tracked\.mjs/);
  });

  test('does not read .env nor an untracked file', () => {
    const result = grep(GREP_SECRET);
    assert.equal(result.status, 1, result.stderr);
    assert.equal(result.stdout, '');
  });
});

// The command string of the agent's frontmatter, run as Claude Code runs it: a hook that is not
// registered, or whose script cannot run, would leave the auditor free to write
describe('hook registration in the agent', () => {
  let project;
  let command;

  before(() => {
    project = mkdtempSync(join(tmpdir(), 'auditor-hook-'));
    mkdirSync(join(project, '.claude'));
    cpSync(HOOKS_DIR, join(project, '.claude', 'hooks'), { recursive: true });
    command = AGENT_HOOK_COMMAND_PATTERN.exec(readFileSync(AUDITOR_AGENT, 'utf8'))?.[1];
  });

  after(() => {
    rmSync(project, { recursive: true, force: true });
  });

  const runRegistered = ({ bash, projectDir }) =>
    spawnSync('sh', ['-c', command], {
      cwd: project,
      env: { ...GIT_ENV, CLAUDE_PROJECT_DIR: projectDir },
      input: inputFor(bash),
      encoding: 'utf8',
    });

  test('runs the hook: a read passes and a write is blocked', () => {
    assert.ok(command, 'hook command not found in the agent frontmatter');
    assert.equal(runRegistered({ bash: 'git status', projectDir: project }).status, 0);
    assert.equal(runRegistered({ bash: 'rm x', projectDir: project }).status, 2);
  });

  test('blocks when the script is missing', () => {
    const missing = join(project, 'missing');
    assert.equal(runRegistered({ bash: 'git status', projectDir: missing }).status, 2);
  });
});
