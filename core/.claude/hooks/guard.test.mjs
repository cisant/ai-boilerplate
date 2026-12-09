import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';

import {
  AGENT_HOOK_COMMAND_PATTERN,
  ALLOWED_ON_FEATURE_BRANCH,
  ASKED_ON_FEATURE_BRANCH,
  AUDITOR_AGENT,
  BLOCKED_ON_FEATURE_BRANCH,
  BLOCKED_ON_MAIN,
  GIT_ENV,
  GUARD,
  PROJECT_ROOT,
  READ_ONLY_COMMANDS,
  READONLY_BASH,
  SETTINGS,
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

// The registered command strings, run as Claude Code runs them. Outside a git repository the path
// falls back to CLAUDE_PROJECT_DIR; a script that cannot run must block (exit 2), not let through.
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

describe('hook registrations', () => {
  let outsideGit;

  before(() => {
    outsideGit = mkdtempSync(join(tmpdir(), 'hook-registration-'));
  });

  after(() => {
    rmSync(outsideGit, { recursive: true, force: true });
  });

  const registrations = () => {
    const settings = JSON.parse(readFileSync(SETTINGS, 'utf8'));
    const agentCommand = AGENT_HOOK_COMMAND_PATTERN.exec(readFileSync(AUDITOR_AGENT, 'utf8'))?.[1];
    assert.ok(agentCommand, 'auditor hook command not found in the agent frontmatter');
    return [
      { name: 'guard (settings.json)', command: settings.hooks.PreToolUse[0].hooks[0].command },
      { name: 'readonly-bash (auditor)', command: agentCommand },
    ];
  };

  const runRegistered = ({ command, projectDir }) =>
    spawnSync('sh', ['-c', command], {
      cwd: outsideGit,
      input: JSON.stringify(bash({ command: 'git status', cwd: outsideGit })),
      env: { ...GIT_ENV, CLAUDE_PROJECT_DIR: projectDir },
      encoding: 'utf8',
    });

  for (const { name, command } of registrations()) {
    test(`${name} resolves the project outside a git repository`, () => {
      const result = runRegistered({ command, projectDir: PROJECT_ROOT });
      assert.notEqual(result.status, 2, result.stderr);
    });

    test(`${name} blocks when its script cannot run`, () => {
      const result = runRegistered({ command, projectDir: join(outsideGit, 'missing') });
      assert.equal(result.status, 2);
    });
  }
});
