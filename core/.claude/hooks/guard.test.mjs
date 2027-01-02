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
  pullRequestReviewed,
  pullRequestWith,
} from '../scripts/next-check-test.constants.mjs';
import { DEV_DECISION_PREFIX } from './guard.constants.mjs';
import { INSTALL_ALLOWED, INSTALL_ASKED } from './guard-install-test.constants.mjs';
import {
  FETCH_ALLOWED,
  FETCH_ASKED,
  GH_API_ALLOWED,
  GH_API_ASKED,
  ISSUE_COMMENTS,
  NOT_GH_API,
} from './guard-reads-test.constants.mjs';
import {
  ALLOWED_ON_FEATURE_BRANCH,
  ASKED_ON_FEATURE_BRANCH,
  AUTONOMOUS_ALLOW,
  AUTONOMOUS_DENY,
  BLOCKED_ON_FEATURE_BRANCH,
  BLOCKED_ON_MAIN,
  DEPENDENCY_ASK,
  DEV_DECISION_ALLOWED,
  DEV_DECISION_ASKED,
  DEV_DECISION_BLOCKED,
  GIT_ENV,
  GUARD,
  INSTALL_ALLOW,
  isolatedNodeEnv,
  NOT_ALLOWED,
  PROJECT_ROOT,
  READ_ALLOW,
  READY_LABEL_ALLOWED,
  READY_LABEL_ASKED,
  READY_LABEL_BLOCKED,
  REVIEW_ASK,
  SETTINGS,
  UNATTENDED_ENV,
} from './guard-test.constants.mjs';
import { WEB_RULES_ACCEPTED, WEB_RULES_REFUSED, refusedWebRules } from './guard-web-test.constants.mjs';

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

  test('ignores input it cannot parse', () => {
    const result = spawnSync(process.execPath, [GUARD], { input: 'not json', encoding: 'utf8' });
    assert.equal(result.status, 0);
  });
});

// The guard judges the Node the session's commands will use: the active one, or the installed one
// that node-env.mjs put first in PATH. It blocks only when no installed Node fits the project.
describe('Node of the project', () => {
  // A major no machine has, so the active Node never fits it
  const PINNED = '1';
  let sandbox;
  let project;
  let home;

  const installNvmNode = (version) => {
    const bin = join(home, '.nvm', 'versions', 'node', version, 'bin');
    mkdirSync(bin, { recursive: true });
    writeFileSync(join(bin, 'node'), '');
  };

  const run = (command) =>
    runHook({ hook: GUARD, input: bash({ command, cwd: project }), env: isolatedNodeEnv(home) });

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'guard-node-'));
    project = join(sandbox, 'project');
    home = join(sandbox, 'home');
    mkdirSync(project);
    mkdirSync(home);
    writeFileSync(join(project, '.nvmrc'), PINNED);
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  test('blocks a Node runtime when no installed Node fits, and says how to get one', () => {
    const result = run('pnpm test');
    assert.equal(decisionOf(result), 'deny');
    assert.match(result.stderr, /peça ao dev/);
    assert.match(result.stderr, /nodejs\.org/);
  });

  test('lets a command without a Node runtime through', () => {
    assert.equal(decisionOf(run('git status')), 'none');
  });

  test('lets the command that switches Node itself through', () => {
    assert.equal(decisionOf(run('. "$NVM_DIR/nvm.sh"; nvm use; pnpm test')), 'none');
  });

  test('names the install command of the manager it finds', () => {
    mkdirSync(join(home, '.nvm', 'versions', 'node'), { recursive: true });
    const result = run('pnpm test');
    assert.equal(decisionOf(result), 'deny');
    assert.match(result.stderr, /nvm install 1/);
  });

  test('ignores an installed version folder without a node binary', () => {
    mkdirSync(join(home, '.nvm', 'versions', 'node', 'v1.0.0'), { recursive: true });
    assert.equal(decisionOf(run('pnpm test')), 'deny');
  });

  test('lets a Node runtime through when an installed Node fits (node-env.mjs puts it in PATH)', () => {
    installNvmNode('v1.2.3');
    assert.equal(decisionOf(run('pnpm verify')), 'none');
  });

  test('also holds the active Node to engines.node', () => {
    const engineProject = join(sandbox, 'engines');
    mkdirSync(engineProject);
    writeFileSync(join(engineProject, 'package.json'), JSON.stringify({ engines: { node: '<1' } }));
    const input = bash({ command: 'node -v', cwd: engineProject });
    assert.equal(decisionOf(runHook({ hook: GUARD, input, env: isolatedNodeEnv(home) })), 'deny');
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

// The allow rule for gh pr merge is safe only because the guard lets through just the merge that
// next-check.mjs merge approved for the SHA it is locked to.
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

  const LOCKED = `gh pr merge 5 --squash --delete-branch --match-head-commit ${HEAD_SHA}`;

  for (const [name, protection] of [
    ['classic protection', PROTECTED],
    ['a ruleset', RULESET_PROTECTED],
  ]) {
    const answers = { ...MERGE_READY, ...protection };

    test(`with ${name}, defers a merge locked to the checked SHA`, () => {
      assert.equal(merge({ command: LOCKED, answers }), 'none');
    });

    // ci-ok is green here: the protection alone would accept both forms
    test(`with ${name}, asks with the AI review red, locked or not`, () => {
      const red = { ...answers, ...pullRequestReviewed({ conclusion: 'FAILURE' }) };
      assert.equal(merge({ command: LOCKED, answers: red }), 'ask');
      assert.equal(merge({ command: 'gh pr merge 5 --squash --delete-branch', answers: red }), 'ask');
    });
  }

  test('with protection, asks for a merge not locked to a SHA', () => {
    const answers = { ...MERGE_READY, ...PROTECTED };
    assert.equal(merge({ command: 'gh pr merge 5 --squash', answers }), 'ask');
  });

  test('asks when main does not require ci-ok', () => {
    assert.equal(merge({ command: LOCKED, answers: UNPROTECTED }), 'ask');
  });

  test('blocks --admin even with protection', () => {
    assert.equal(merge({ command: 'gh pr merge 5 --squash --admin', answers: PROTECTED }), 'deny');
  });

  test('checks a merge chained after another command', () => {
    assert.equal(merge({ command: 'gh pr checks 5 && gh pr merge 5 --squash', answers: UNPROTECTED }), 'ask');
  });

  // The locked form is the one /next uses: next-check.mjs merge then refuses gate:assisted here too
  test('with protection, asks for a locked merge of a gate:assisted issue', () => {
    const answers = { ...MERGE_READY, ...PROTECTED };
    assert.equal(merge({ command: LOCKED, answers }), 'none');
    assert.equal(
      merge({ command: LOCKED, answers: { ...answers, FAKE_GH_LABELS: 'gate:assisted\n' } }),
      'ask',
    );
  });

  // Without protection, the brief's opt-in and next-check.mjs merge are the lock (ADR "merge sem
  // proteção de branch"); the merge must be locked to the SHA that was checked.
  describe('without protection, on the opt-in of the brief', () => {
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
      ['with the AI review red', pullRequestReviewed({ conclusion: 'FAILURE' })],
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
      ['with gate:assisted on the issue', { FAKE_GH_LABELS: 'gate:assisted\n' }],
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
});

// The AI review trusts a comment of an approver, so the agent must not be able to write the answer.
describe('the answer to the AI review (REVIEW-CONTRACT.md, "Decisão humana")', () => {
  let sandbox;

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'guard-decision-'));
    writeFileSync(join(sandbox, 'answer.md'), 'Sobre a revisão:\n\nDecisão do dev: aceito\n');
    writeFileSync(join(sandbox, 'report.md'), 'O PR espera a resposta do dev.\n');
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  const decision = (command) => decisionOf(runHook({ hook: GUARD, input: bash({ command, cwd: sandbox }) }));

  for (const command of DEV_DECISION_BLOCKED) {
    test(`blocks: ${command}`, () => {
      assert.equal(decision(command), 'deny');
    });
  }

  for (const command of DEV_DECISION_ALLOWED) {
    test(`defers: ${command}`, () => {
      assert.equal(decision(command), 'none');
    });
  }

  for (const flag of ['--body-file answer.md', '--body-file=answer.md', '-F answer.md', '-Fanswer.md']) {
    test(`blocks the answer inside a body file: ${flag}`, () => {
      assert.equal(decision(`gh pr comment 5 ${flag}`), 'deny');
    });
  }

  for (const command of DEV_DECISION_ASKED) {
    test(`asks when it cannot read the comment: ${command}`, () => {
      assert.equal(decision(command), 'ask');
    });
  }

  test('defers a body file without the answer', () => {
    assert.equal(decision('gh pr comment 5 --body-file report.md'), 'none');
  });

  test('is the line that the review contract tells the reviewer to look for', () => {
    const contract = readFileSync(join(PROJECT_ROOT, '.sdd', 'REVIEW-CONTRACT.md'), 'utf8');
    assert.ok(contract.includes(`\`${DEV_DECISION_PREFIX}\``));
  });
});

// A read never asks (settings.json allows it); the guard asks only for the form that writes, runs a
// program or cannot be read here. In the autonomous mode, what could bring third-party text asks too.
describe('reads without a prompt (contract §3.2, "Permissões")', () => {
  const decisionIn = (env) => (command) =>
    decisionOf(runHook({ hook: GUARD, input: bash({ command, cwd: PROJECT_ROOT }), env }));
  const attended = decisionIn(GIT_ENV);
  const unattended = decisionIn(UNATTENDED_ENV);

  for (const command of [...FETCH_ALLOWED, ...GH_API_ALLOWED, ...NOT_GH_API, ...ISSUE_COMMENTS]) {
    test(`lets through: ${command}`, () => {
      assert.equal(attended(command), 'none');
    });
  }

  for (const command of [...FETCH_ASKED, ...GH_API_ASKED]) {
    test(`asks: ${command}`, () => {
      assert.equal(attended(command), 'ask');
    });
  }

  for (const command of [...FETCH_ALLOWED, ...NOT_GH_API]) {
    test(`autonomous mode, lets through: ${command}`, () => {
      assert.equal(unattended(command), 'none');
    });
  }

  for (const command of [...FETCH_ASKED, ...ISSUE_COMMENTS, ...GH_API_ALLOWED, ...GH_API_ASKED]) {
    test(`autonomous mode, asks: ${command}`, () => {
      assert.equal(unattended(command), 'ask');
    });
  }

  test('a block still wins over the question', () => {
    assert.equal(attended('git fetch --upload-pack=/tmp/x && git push origin main'), 'deny');
    assert.equal(attended('gh api -X POST repos/acme/app/x && gh pr merge 5 --admin'), 'deny');
    assert.equal(attended('gh api repos/acme/app/contents/.env'), 'deny');
  });
});

// The same in both modes: an unattended /next may install what the lockfile has, and nothing else
describe('pnpm install (contract §3.2, "Permissões")', () => {
  const { allow, ask } = JSON.parse(readFileSync(SETTINGS, 'utf8')).permissions;

  for (const [mode, env] of [
    ['dev present', GIT_ENV],
    ['autonomous mode', UNATTENDED_ENV],
  ]) {
    const decision = (command) =>
      decisionOf(runHook({ hook: GUARD, input: bash({ command, cwd: PROJECT_ROOT }), env }));

    for (const command of INSTALL_ALLOWED) {
      test(`${mode}, lets through: ${command}`, () => {
        assert.equal(decision(command), 'none');
      });
    }

    for (const command of INSTALL_ASKED) {
      test(`${mode}, asks: ${command}`, () => {
        assert.equal(decision(command), 'ask');
      });
    }
  }

  test('settings.json allows only the exact form, so a hook that does not run frees nothing else', () => {
    const installRules = allow.filter((rule) => /^Bash\(pnpm( install| i\b|:|\s*\*)/.test(rule));
    assert.deepEqual(installRules, [INSTALL_ALLOW]);
  });

  test('no ask rule matches the exact form, since it would win over the allow', () => {
    const installRules = ask.filter((rule) => rule.startsWith('Bash(pnpm install'));
    assert.deepEqual(installRules, []);
  });

  for (const rule of DEPENDENCY_ASK) {
    test(`still asks for ${rule}`, () => {
      assert.ok(ask.includes(rule), `${rule} missing from permissions.ask`);
    });
  }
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

  for (const rule of READ_ALLOW) {
    test(`allows the read ${rule}`, () => {
      assert.ok(settings.permissions.allow.includes(rule), `${rule} missing from permissions.allow`);
    });
  }

  // An ask rule wins over any allow, the dev's global one included: in both lists, it always asks
  test('no rule is in allow and ask at the same time', () => {
    const { allow, ask } = settings.permissions;
    const inBoth = allow.filter((rule) => ask.includes(rule));
    assert.deepEqual(inBoth, []);
  });
});

describe('web access (contract §3.2, "Permissões")', () => {
  const { allow } = JSON.parse(readFileSync(SETTINGS, 'utf8')).permissions;

  test('settings.json opens only documentation hosts listed one by one, and no web search', () => {
    assert.deepEqual(refusedWebRules(allow), []);
  });

  for (const rule of WEB_RULES_REFUSED) {
    test(`refuses in allow: ${rule}`, () => {
      assert.deepEqual(refusedWebRules([rule]), [rule]);
    });
  }

  for (const rule of WEB_RULES_ACCEPTED) {
    test(`accepts in allow: ${rule}`, () => {
      assert.deepEqual(refusedWebRules([rule]), []);
    });
  }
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
    return [
      {
        name: 'guard (settings.json)',
        script: 'guard.mjs',
        command: settings.hooks.PreToolUse[0].hooks[0].command,
      },
      {
        name: 'node-env (settings.json, SessionStart)',
        script: 'node-env.mjs',
        command: settings.hooks.SessionStart[0].hooks[0].command,
      },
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

  const runRegistered = ({ command, cwd, projectDir, input = bash({ command: 'git status', cwd }) }) =>
    spawnSync('sh', ['-c', command], {
      cwd,
      input: JSON.stringify(input),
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

    // Not a command on the guard's way back (see the describe below), which a missing guard lets through
    const ordinary = (cwd) => bash({ command: 'pnpm verify', cwd });

    test(`${name} blocks when its script cannot run`, () => {
      const result = runRegistered({
        command,
        cwd: outsideGit,
        projectDir: join(outsideGit, 'missing'),
        input: ordinary(outsideGit),
      });
      assert.equal(result.status, 2);
    });

    test(`${name} blocks when the script is neither at the git root nor in the project`, () => {
      const result = runRegistered({
        command,
        cwd: monorepo,
        projectDir: join(monorepo, 'missing'),
        input: ordinary(monorepo),
      });
      assert.equal(result.status, 2);
    });
  }

  // A branch without the harness (git switch to a main that predates it) leaves no guard.mjs. Only the
  // way back passes, so the agent can return without the dev, and everything else stays blocked.
  describe('guard (settings.json) without guard.mjs in the tree', () => {
    const guardCommand = () => registrations()[0]?.command ?? '';
    const runWithoutGuard = (input) =>
      runRegistered({ command: guardCommand(), cwd: monorepo, projectDir: join(monorepo, 'missing'), input });

    for (const way of ['git status', 'git pull --ff-only', 'git switch main', 'git switch feat/12-harness']) {
      test(`lets ${way} through`, () => {
        const result = runWithoutGuard(bash({ command: way, cwd: monorepo }));
        assert.equal(result.status, 0, result.stderr);
      });
    }

    for (const command of [
      'git pull',
      'git switch main && rm -rf .',
      'git switch main; pnpm verify',
      'git switch $(echo main)',
      'git push origin main',
      'cat .env',
    ]) {
      test(`blocks ${command}, saying how to get the harness back`, () => {
        const result = runWithoutGuard(bash({ command, cwd: monorepo }));
        assert.equal(result.status, 2);
        assert.match(result.stderr, /guard\.mjs não existe nesta árvore/);
      });
    }

    test('blocks every tool other than Bash', () => {
      const result = runWithoutGuard({
        tool_name: 'Read',
        tool_input: { file_path: join(monorepo, '.env') },
      });
      assert.equal(result.status, 2);
    });

    test('blocks input that is not JSON', () => {
      const result = runWithoutGuard('not json');
      assert.equal(result.status, 2);
    });
  });
});
