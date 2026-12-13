import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';

import {
  HEAD_SHA,
  MERGE_READY,
  OTHER_SHA,
  PROTECTED,
  RULESET_PROTECTED,
  UNPROTECTED,
  briefWith,
  checkRun,
  fakeGhEnv,
  pullRequestWith,
} from '../scripts/next-check-test.constants.mjs';
import {
  AGENT_HOOK_COMMAND_PATTERN,
  ALLOWED_ON_FEATURE_BRANCH,
  ASKED_ON_FEATURE_BRANCH,
  AUTONOMOUS_ALLOW,
  AUTONOMOUS_DENY,
  AUDITOR_AGENT,
  BLOCKED_ON_FEATURE_BRANCH,
  BLOCKED_ON_MAIN,
  GIT_ENV,
  GREP_REPO_FILES,
  GREP_SECRET,
  GREP_SYMBOL,
  GUARD,
  ISSUE_COMMENTS_ASKED,
  NOT_ALLOWED,
  PROJECT_ROOT,
  READ_ONLY_COMMANDS,
  READONLY_BASH,
  READY_LABEL_ALLOWED,
  READY_LABEL_ASKED,
  READY_LABEL_BLOCKED,
  REVIEW_ASK,
  SETTINGS,
  WRITING_COMMANDS,
} from './guard-test.constants.mjs';
import { nvmrcMajor } from './guard.rules.mjs';

const runHook = ({ hook, input, env = GIT_ENV }) =>
  spawnSync(process.execPath, [hook], { input: JSON.stringify(input), env, encoding: 'utf8' });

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

  test('asks before adding or changing an MCP server in .mcp.json', () => {
    const input = { tool_name: 'Write', tool_input: { file_path: `${feature}/.mcp.json` }, cwd: feature };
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

// ls and rg run without asking, and /next can comment on issues: a read outside the project could
// publish a local secret, so the guard keeps them inside it.
describe('ls and rg stay inside the project', () => {
  let sandbox;
  let project;

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'guard-read-'));
    project = join(sandbox, 'project');
    git({ args: ['init', '-b', 'main', project], cwd: sandbox });
    writeFileSync(join(project, '.nvmrc'), process.versions.node.split('.')[0]);
    mkdirSync(join(project, 'src'));
    mkdirSync(join(sandbox, 'review-7'));
    mkdirSync(join(sandbox, 'other'));
    symlinkSync(join(sandbox, 'other'), join(project, 'escape'));
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  const decision = (command) => decisionOf(runHook({ hook: GUARD, input: bash({ command, cwd: project }) }));

  for (const command of [
    'ls',
    'ls -la src',
    'rg -n TODO src',
    'rg "/api/users" .',
    'rg -g "*.ts" x',
    'ls ../review-7',
  ]) {
    test(`lets through: ${command}`, () => {
      assert.equal(decision(command), 'none');
    });
  }

  test('blocks a read of an existing path outside the project', () => {
    assert.equal(decision(`rg token ${join(sandbox, 'other')}`), 'deny');
    assert.equal(decision('ls ..'), 'deny');
  });

  test('blocks a read through a symlink that leaves the project', () => {
    assert.equal(decision('ls escape'), 'deny');
  });

  test('blocks a path it cannot resolve without the shell', () => {
    assert.equal(decision('rg token $HOME/.config'), 'deny');
    assert.equal(decision('rg token ~root'), 'deny');
  });

  test('blocks rg --pre, which runs a program on each file', () => {
    assert.equal(decision('rg --pre cat token src'), 'deny');
    assert.equal(decision('rg --pre=cat token src'), 'deny');
  });
});

// The allow rule for gh pr merge is safe only because GitHub refuses a red merge: the guard checks that.
describe('gh pr merge (merge step of /next, contract §3.2)', () => {
  let sandbox;

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'guard-merge-'));
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  const merge = ({ command, answers }) =>
    decisionOf(
      runHook({
        hook: GUARD,
        input: bash({ command, cwd: sandbox }),
        env: fakeGhEnv({ binDir: sandbox, baseEnv: GIT_ENV, answers }),
      }),
    );

  test('defers when main requires ci-ok in classic protection', () => {
    assert.equal(merge({ command: 'gh pr merge 5 --squash --delete-branch', answers: PROTECTED }), 'none');
  });

  test('defers when a ruleset requires ci-ok', () => {
    assert.equal(merge({ command: 'gh pr merge 5 --squash', answers: RULESET_PROTECTED }), 'none');
  });

  test('asks when main does not require ci-ok', () => {
    assert.equal(merge({ command: 'gh pr merge 5 --squash', answers: UNPROTECTED }), 'ask');
  });

  test('asks when the protection cannot be read', () => {
    assert.equal(merge({ command: 'gh pr merge 5 --squash', answers: { FAKE_GH_FAIL: 'HTTP 403' } }), 'ask');
  });

  test('blocks --admin even with protection', () => {
    assert.equal(merge({ command: 'gh pr merge 5 --squash --admin', answers: PROTECTED }), 'deny');
  });

  test('checks a merge chained after another command', () => {
    assert.equal(merge({ command: 'gh pr checks 5 && gh pr merge 5 --squash', answers: UNPROTECTED }), 'ask');
  });

  // Without protection, the brief's opt-in and next-check.mjs merge are the lock (ADR "merge sem
  // proteção de branch"); the merge must be locked to the SHA that was checked.
  describe('without protection, on the opt-in of the brief', () => {
    const LOCKED = `gh pr merge 5 --squash --delete-branch --match-head-commit ${HEAD_SHA}`;

    test('defers a merge locked to the checked SHA, with ci-ok green and an approved issue', () => {
      assert.equal(merge({ command: LOCKED, answers: MERGE_READY }), 'none');
    });

    test('accepts the inline form of --match-head-commit and -s', () => {
      assert.equal(
        merge({ command: `gh pr merge 5 -s --match-head-commit=${HEAD_SHA}`, answers: MERGE_READY }),
        'none',
      );
    });

    for (const [name, overrides] of [
      ['without the opt-in in the brief', { FAKE_GH_BRIEF: briefWith('- Aprovadores: owner') }],
      [
        'with ci-ok red',
        {
          FAKE_GH_PR: JSON.stringify(
            pullRequestWith({ statusCheckRollup: [checkRun({ name: 'ci-ok', conclusion: 'FAILURE' })] }),
          ),
        },
      ],
      [
        'with a check pending',
        {
          FAKE_GH_PR: JSON.stringify(
            pullRequestWith({ statusCheckRollup: [checkRun({ name: 'ci-ok', status: 'IN_PROGRESS' })] }),
          ),
        },
      ],
      [
        'when the head is not the SHA in the command',
        { FAKE_GH_PR: JSON.stringify(pullRequestWith({ headRefOid: OTHER_SHA })) },
      ],
      ['with gate:human on the issue', { FAKE_GH_LABELS: 'gate:human\n' }],
      [
        'with gate:human on the PR',
        { FAKE_GH_PR: JSON.stringify(pullRequestWith({ labels: [{ name: 'gate:human' }] })) },
      ],
      ['when the issue was edited after the approval', { FAKE_GH_EDITED: '2026-01-10T13:00:00Z' }],
      ['when gh fails', { FAKE_GH_FAIL: 'HTTP 403' }],
    ]) {
      test(`asks ${name}`, () => {
        assert.equal(merge({ command: LOCKED, answers: { ...MERGE_READY, ...overrides } }), 'ask');
      });
    }

    for (const command of [
      'gh pr merge 5 --squash',
      'gh pr merge 5 --squash --delete-branch',
      `gh pr merge 5 --squash --match-head-commit ${HEAD_SHA.slice(0, 7)}`,
      `gh pr merge 5 --merge --match-head-commit ${HEAD_SHA}`,
      `gh pr merge 5 --squash --auto --match-head-commit ${HEAD_SHA}`,
      `gh pr merge 5 --squash -R acme/other --match-head-commit ${HEAD_SHA}`,
      `gh pr merge --squash --match-head-commit ${HEAD_SHA}`,
      `gh pr merge 5 --squash --match-head-commit ${HEAD_SHA} && gh pr merge 6 --squash`,
    ]) {
      test(`asks for a merge outside the checked shape: ${command}`, () => {
        assert.equal(merge({ command, answers: MERGE_READY }), 'ask');
      });
    }

    test('still blocks --admin', () => {
      assert.equal(merge({ command: `${LOCKED} --admin`, answers: MERGE_READY }), 'deny');
    });
  });
});

// The approval check trusts the actor of status:ready, so the agent must not be able to set it.
describe('status:ready (approval of /next, contract §3.2)', () => {
  const decision = (command) =>
    decisionOf(runHook({ hook: GUARD, input: bash({ command, cwd: PROJECT_ROOT }) }));

  for (const command of READY_LABEL_BLOCKED) {
    test(`blocks: ${command}`, () => {
      assert.equal(decision(command), 'deny');
    });
  }

  for (const command of READY_LABEL_ALLOWED) {
    test(`defers: ${command}`, () => {
      assert.equal(decision(command), 'none');
    });
  }

  for (const command of READY_LABEL_ASKED) {
    test(`asks when the label is hidden: ${command}`, () => {
      assert.equal(decision(command), 'ask');
    });
  }

  for (const command of ISSUE_COMMENTS_ASKED) {
    test(`asks before showing every comment: ${command}`, () => {
      assert.equal(decision(command), 'ask');
    });
  }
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

  describe('git grep searches only tracked files', () => {
    let repo;

    before(() => {
      repo = mkdtempSync(join(tmpdir(), 'grep-'));
      git({ args: ['init', '-b', 'main', repo], cwd: repo });
      for (const file of GREP_REPO_FILES) writeFileSync(join(repo, file.path), file.content);
      const trackedPaths = GREP_REPO_FILES.filter((file) => file.tracked).map((file) => file.path);
      git({ args: ['add', ...trackedPaths], cwd: repo });
      git({ args: ['commit', '-m', 'initial'], cwd: repo });
    });

    after(() => {
      rmSync(repo, { recursive: true, force: true });
    });

    const grep = (pattern) => {
      const command = `git grep -n ${pattern}`;
      assert.equal(runHook({ hook: READONLY_BASH, input: bash({ command, cwd: repo }) }).status, 0);
      return spawnSync('git', ['grep', '-n', pattern], { cwd: repo, env: GIT_ENV, encoding: 'utf8' });
    };

    test('finds a symbol in a tracked file', () => {
      assert.match(grep(GREP_SYMBOL).stdout, /tracked\.mjs/);
    });

    test('does not read .env nor an untracked file', () => {
      const result = grep(GREP_SECRET);
      assert.equal(result.status, 1, result.stderr);
      assert.equal(result.stdout, '');
    });
  });
});

describe('MCP servers (security.md §7)', () => {
  const settings = JSON.parse(readFileSync(SETTINGS, 'utf8'));

  test('a server in .mcp.json is not approved just by being there', () => {
    assert.equal(settings.enableAllProjectMcpServers, false);
  });

  test('servers are approved one by one, by name', () => {
    assert.ok(Array.isArray(settings.enabledMcpjsonServers));
  });

  test('adding or removing a server asks the developer', () => {
    for (const rule of [
      'Bash(claude mcp add:*)',
      'Bash(claude mcp add-json:*)',
      'Bash(claude mcp remove:*)',
    ]) {
      assert.ok(settings.permissions.ask.includes(rule), `${rule} missing from permissions.ask`);
    }
  });
});

// /next runs without prompts only through what the contract authorizes (§2, "Escrita git"); the deny
// rules and the guard stay the lock for main, force push and --no-verify.
describe('autonomous mode permissions', () => {
  const settings = JSON.parse(readFileSync(SETTINGS, 'utf8'));

  for (const rule of AUTONOMOUS_ALLOW) {
    test(`allows ${rule}`, () => {
      assert.ok(settings.permissions.allow.includes(rule), `${rule} missing from permissions.allow`);
    });
  }

  for (const rule of AUTONOMOUS_DENY) {
    test(`still denies ${rule}`, () => {
      assert.ok(settings.permissions.deny.includes(rule), `${rule} missing from permissions.deny`);
    });
  }

  for (const rule of REVIEW_ASK) {
    test(`asks for ${rule}`, () => {
      assert.ok(settings.permissions.ask.includes(rule), `${rule} missing from permissions.ask`);
    });
  }

  for (const rule of NOT_ALLOWED) {
    test(`does not allow ${rule}`, () => {
      assert.ok(!settings.permissions.allow.includes(rule), `${rule} must not be in permissions.allow`);
    });
  }

  test('a raw gh api call still asks', () => {
    assert.ok(settings.permissions.ask.includes('Bash(gh api:*)'));
    assert.ok(!settings.permissions.allow.some((rule) => rule.startsWith('Bash(gh api')));
  });
});

// The registered command strings, run as Claude Code runs them. The script comes from the git root
// when it is there (in a worktree session CLAUDE_PROJECT_DIR points to the main checkout), else from
// CLAUDE_PROJECT_DIR (outside git, or a project in a subfolder of the repository). A script that
// cannot run must block (exit 2), not let through.
describe('hook registrations', () => {
  let sandbox;
  let outsideGit;
  let monorepo;
  let subfolderProject;
  let mainCheckout;
  let worktree;

  const registrations = () => {
    const settings = JSON.parse(readFileSync(SETTINGS, 'utf8'));
    const agentCommand = AGENT_HOOK_COMMAND_PATTERN.exec(readFileSync(AUDITOR_AGENT, 'utf8'))?.[1];
    assert.ok(agentCommand, 'auditor hook command not found in the agent frontmatter');
    return [
      {
        name: 'guard (settings.json)',
        script: 'guard.mjs',
        command: settings.hooks.PreToolUse[0].hooks[0].command,
      },
      { name: 'readonly-bash (auditor)', script: 'readonly-bash.mjs', command: agentCommand },
    ];
  };

  // A stand-in script that says which copy ran, so a test can tell the worktree from the main checkout
  const writeStub = ({ dir, script, label }) => {
    const hooksDir = join(dir, '.claude', 'hooks');
    mkdirSync(hooksDir, { recursive: true });
    writeFileSync(join(hooksDir, script), `process.stdout.write(${JSON.stringify(label)});\n`);
  };

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'hook-registration-'));
    outsideGit = join(sandbox, 'outside-git');
    monorepo = join(sandbox, 'monorepo');
    subfolderProject = join(monorepo, 'apps', 'web');
    mainCheckout = join(sandbox, 'main-checkout');
    worktree = join(sandbox, 'worktree');

    mkdirSync(outsideGit);
    mkdirSync(subfolderProject, { recursive: true });
    git({ args: ['init', '-b', 'main', monorepo], cwd: sandbox });
    git({ args: ['init', '-b', 'main', mainCheckout], cwd: sandbox });
    git({ args: ['commit', '--allow-empty', '-m', 'initial'], cwd: mainCheckout });
    git({ args: ['worktree', 'add', '-b', 'feat/x', worktree], cwd: mainCheckout });

    for (const { script } of registrations()) {
      writeStub({ dir: subfolderProject, script, label: 'subfolder project' });
      writeStub({ dir: mainCheckout, script, label: 'main checkout' });
      writeStub({ dir: worktree, script, label: 'worktree' });
    }
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  const runRegistered = ({ command, cwd, projectDir }) =>
    spawnSync('sh', ['-c', command], {
      cwd,
      input: JSON.stringify(bash({ command: 'git status', cwd })),
      env: { ...GIT_ENV, CLAUDE_PROJECT_DIR: projectDir },
      encoding: 'utf8',
    });

  for (const { name, command } of registrations()) {
    test(`${name} resolves the project outside a git repository`, () => {
      const result = runRegistered({ command, cwd: outsideGit, projectDir: PROJECT_ROOT });
      assert.notEqual(result.status, 2, result.stderr);
    });

    test(`${name} runs the project's script when the project is a subfolder of the repository`, () => {
      const result = runRegistered({ command, cwd: subfolderProject, projectDir: subfolderProject });
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stdout, 'subfolder project');
    });

    test(`${name} runs the worktree's script, not the main checkout's`, () => {
      const result = runRegistered({ command, cwd: worktree, projectDir: mainCheckout });
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stdout, 'worktree');
    });

    test(`${name} blocks when its script cannot run`, () => {
      const result = runRegistered({
        command,
        cwd: outsideGit,
        projectDir: join(outsideGit, 'missing'),
      });
      assert.equal(result.status, 2);
    });

    test(`${name} blocks when the script is neither at the git root nor in the project`, () => {
      const result = runRegistered({ command, cwd: monorepo, projectDir: join(monorepo, 'missing') });
      assert.equal(result.status, 2);
    });
  }
});
