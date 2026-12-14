import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  FILE_STATES,
  LICENSE_EXCEPTIONS_END,
  MANIFEST_FILE,
  MODULE_GATE_LIST,
  MODULE_GATE_OWNERS,
} from './apply.constants.mjs';
import { parseApprovers } from './core/.claude/scripts/next-check.rules.mjs';
import {
  addLicenseExceptions,
  ciToAddByHand,
  classifyFile,
  collectModuleCi,
  collectModuleGates,
  collectModuleLicenseExceptions,
  collectModuleLint,
  collectModuleRows,
  destinationPath,
  displayTarget,
  fillPlaceholders,
  gateOwnerLines,
  gatesToAddByHand,
  hashToRecord,
  licenseToAddByHand,
  lintToAddByHand,
  parseArguments,
  placeholderValues,
  resolveSettings,
  rowsToAddByHand,
} from './apply.rules.mjs';
import { copyBoilerplate } from './scripts/boilerplate-copy.mjs';

const APPLY = join(dirname(fileURLToPath(import.meta.url)), 'apply.mjs');

const apply = (args) => spawnSync(process.execPath, [APPLY, ...args], { encoding: 'utf8' });

const sha256 = (content) => createHash('sha256').update(content).digest('hex');

const readManifest = (target) => JSON.parse(readFileSync(join(target, MANIFEST_FILE), 'utf8'));
const writeManifest = (target, manifest) =>
  writeFileSync(join(target, MANIFEST_FILE), `${JSON.stringify(manifest, null, 2)}\n`);

// What each state looks like in hashes: the template's output now, the file in the project and the
// output recorded when the file was last applied
const TEMPLATE = 'template-now';
const APPLIED = 'template-then';
const PROJECT = 'project-edit';

// Where a module's gates land: CODEOWNERS, and the gate:human list of the contract with its mirrors
const GATE_LIST_FILES = MODULE_GATE_LIST.files;
const GATE_FILES = [MODULE_GATE_OWNERS.file, ...GATE_LIST_FILES];

// The packages the core's own license policy excepts, before any module's
const readExceptedPackages = (root) =>
  JSON.parse(readFileSync(join(root, '.github', 'license-policy.json'), 'utf8')).exceptions.map(
    (exception) => exception.package,
  );
const CORE_EXCEPTED = readExceptedPackages(join(dirname(APPLY), 'core'));

describe('apply rules', () => {
  test('parses options and the module list', () => {
    assert.deepEqual(parseArguments(['--target', 'x', '--modules', 'web, api', '--dry-run']), {
      target: 'x',
      modules: ['web', 'api'],
      dryRun: true,
    });
  });

  test('rejects an unknown option', () => {
    assert.ok(parseArguments(['--force']).error);
  });

  test('defaults the name and scope to the target folder', () => {
    const settings = resolveSettings({
      options: { target: 'x', modules: [], dryRun: false },
      targetName: 'My-App',
      availableModules: [],
    });
    assert.equal(settings.name, 'my-app');
    assert.equal(settings.scope, 'my-app');
  });

  test('rejects an owner that is not a GitHub user or team', () => {
    const settings = resolveSettings({
      options: { target: 'x', owner: 'a b', modules: [], dryRun: false },
      targetName: 'app',
      availableModules: [],
    });
    assert.ok(settings.error);
  });

  test('rejects a module that does not exist', () => {
    const settings = resolveSettings({
      options: { target: 'x', modules: ['nope'], dryRun: false },
      targetName: 'app',
      availableModules: ['web'],
    });
    assert.match(settings.error, /Unknown module "nope"/);
  });

  test('fills only the known placeholders', () => {
    const text = '{{PROJECT_NAME}} {{UNKNOWN}} {{ rootDir: string }}';
    assert.equal(
      fillPlaceholders({ text, values: { PROJECT_NAME: 'app' } }),
      'app {{UNKNOWN}} {{ rootDir: string }}',
    );
  });

  test('gives dot files their dot back and fills placeholders in paths', () => {
    assert.equal(destinationPath({ relativePath: 'gitignore', values: {} }), '.gitignore');
    assert.equal(destinationPath({ relativePath: 'npmrc', values: {} }), '.npmrc');
    assert.equal(
      destinationPath({ relativePath: '.sdd/DECISIONS/ADR-{{DATE}}-x.md', values: { DATE: '2026-01-01' } }),
      '.sdd/DECISIONS/ADR-2026-01-01-x.md',
    );
  });

  test('shows the target relative inside the current folder and absolute outside it', () => {
    assert.equal(displayTarget({ cwd: '/work', target: '/work' }), '.');
    assert.equal(displayTarget({ cwd: '/work', target: '/work/my-app' }), 'my-app');
    assert.equal(displayTarget({ cwd: '/work/a/b/c', target: '/tmp/my-app' }), '/tmp/my-app');
  });
});

describe('module rows', () => {
  const settings = { name: 'app', scope: 'app', owner: null, modules: [] };

  test('merges the rows of every module by placeholder', () => {
    const collected = collectModuleRows([
      { module: 'a', manifest: { rows: { MODULE_CONTEXT_ROWS: ['| a |'] } } },
      { module: 'b', manifest: { rows: { MODULE_CONTEXT_ROWS: ['| b |'], MODULE_PACKAGE_ROWS: ['| p |'] } } },
      { module: 'c', manifest: {} },
    ]);
    assert.deepEqual(collected.rows, {
      MODULE_CONTEXT_ROWS: ['| a |', '| b |'],
      MODULE_PACKAGE_ROWS: ['| p |'],
      MODULE_LOOKUP_ROWS: [],
      MODULE_LIMIT_ROWS: [],
      MODULE_COST_ROWS: [],
      MODULE_RETENTION_ROWS: [],
      MODULE_PLAYBOOK_ROWS: [],
    });
  });

  test('rejects rows aimed at a table the core does not have', () => {
    const collected = collectModuleRows([{ module: 'a', manifest: { rows: { NOPE: ['| x |'] } } }]);
    assert.match(collected.error, /Module "a" adds rows to "NOPE"/);
  });

  test('appends each row on its own line after the last row of the table', () => {
    const values = placeholderValues({
      settings,
      version: '1',
      date: '2026-01-01',
      moduleLines: { MODULE_CONTEXT_ROWS: ['| a |', '| b |'], MODULE_PACKAGE_ROWS: [] },
    });
    assert.equal(fillPlaceholders({ text: '| last |{{MODULE_CONTEXT_ROWS}}\n', values }), '| last |\n| a |\n| b |\n');
    assert.equal(fillPlaceholders({ text: '| last |{{MODULE_PACKAGE_ROWS}}\n', values }), '| last |\n');
  });

  test('lists the rows a table that already existed did not get', () => {
    const moduleRows = { MODULE_CONTEXT_ROWS: ['| a |'], MODULE_PACKAGE_ROWS: ['| p |'] };
    assert.deepEqual(rowsToAddByHand({ moduleRows, existingPaths: ['.sdd/MAP.md', 'AGENTS.md'] }), [
      { file: '.sdd/MAP.md', rows: ['| p |'] },
    ]);
  });
});

describe('module lint', () => {
  test('merges the imports and pushes each block after codeStandards()', () => {
    const collected = collectModuleLint([
      { module: 'a', manifest: { lint: { imports: ["import { a } from './a.mjs';"], blocks: ['a()'] } } },
      { module: 'b', manifest: { rows: {} } },
      { module: 'c', manifest: { lint: { blocks: ['c({ strict: true })'] } } },
    ]);
    assert.deepEqual(collected.lines, {
      MODULE_LINT_IMPORTS: ["import { a } from './a.mjs';"],
      MODULE_LINT_BLOCKS: ['config.push(...a());', 'config.push(...c({ strict: true }));'],
    });
  });

  test('rejects a lint field the installer does not know', () => {
    const collected = collectModuleLint([{ module: 'a', manifest: { lint: { rules: ['x'] } } }]);
    assert.match(collected.error, /Module "a" has lint field "rules"/);
  });

  test('lists the lint an eslint.config.mjs that already existed did not get', () => {
    const moduleLint = { MODULE_LINT_IMPORTS: ['import a;'], MODULE_LINT_BLOCKS: ['config.push(...a());'] };
    assert.deepEqual(lintToAddByHand({ moduleLint, existingPaths: ['eslint.config.mjs'] }), [
      { file: 'eslint.config.mjs', lines: ['import a;', 'config.push(...a());'] },
    ]);
    assert.deepEqual(lintToAddByHand({ moduleLint, existingPaths: ['AGENTS.md'] }), []);
    const noLint = { MODULE_LINT_IMPORTS: [], MODULE_LINT_BLOCKS: [] };
    assert.deepEqual(lintToAddByHand({ moduleLint: noLint, existingPaths: ['eslint.config.mjs'] }), []);
  });
});

describe('module CI', () => {
  test('adds each guard to detect, each job after the core ones and each job to the needs of ci-ok', () => {
    const collected = collectModuleCi([
      {
        module: 'a',
        ci: { detect: { a_on: 'test -f a' }, jobs: { 'a-job': 'name: a\nsteps:\n\n  - run: pnpm a\n' } },
      },
      { module: 'b' },
    ]);
    assert.deepEqual(collected.lines, {
      MODULE_CI_OUTPUTS: ['      a_on: ${{ steps.detect.outputs.a_on }}'],
      MODULE_CI_DETECT: ['            echo "a_on=$(test -f a && echo true || echo false)"'],
      MODULE_CI_JOBS: ['', '  a-job:', '    name: a', '    steps:', '', '      - run: pnpm a'],
      MODULE_CI_NEEDS: ['      - a-job'],
    });
  });

  test('rejects a CI field the installer does not know', () => {
    const collected = collectModuleCi([{ module: 'a', ci: { steps: {} } }]);
    assert.match(collected.error, /Module "a" has CI field "steps"/);
  });

  test('rejects a guard or job name that is not a plain name', () => {
    const collected = collectModuleCi([{ module: 'a', ci: { detect: { 'on"; rm -rf': 'true' } } }]);
    assert.match(collected.error, /Module "a" names a CI guard or job/);
  });

  test('lists the CI a workflow that already existed did not get', () => {
    const moduleCi = { MODULE_CI_OUTPUTS: ['o'], MODULE_CI_DETECT: [], MODULE_CI_JOBS: ['j'], MODULE_CI_NEEDS: ['n'] };
    assert.deepEqual(ciToAddByHand({ moduleCi, existingPaths: ['.github/workflows/ci.yml'] }), [
      { file: '.github/workflows/ci.yml', lines: ['o', 'j', 'n'] },
    ]);
    assert.deepEqual(ciToAddByHand({ moduleCi, existingPaths: ['AGENTS.md'] }), []);
  });
});

describe('module license exceptions', () => {
  const policy = '{\n  "allowed": ["MIT"],\n  "exceptions": [\n    {\n      "package": "core",\n      "reason": "core only"\n    }\n  ]\n}\n';
  const exception = { package: 'p', reason: 'test only' };

  test('merges the exceptions of every module', () => {
    const collected = collectModuleLicenseExceptions([
      { module: 'a', manifest: { licenseExceptions: [exception] } },
      { module: 'b', manifest: {} },
    ]);
    assert.deepEqual(collected.exceptions, [exception]);
  });

  test('rejects an exception without the package or the reason', () => {
    for (const incomplete of [{ package: 'p' }, { package: ' ', reason: 'r' }]) {
      const collected = collectModuleLicenseExceptions([{ module: 'a', manifest: { licenseExceptions: [incomplete] } }]);
      assert.match(collected.error, /Module "a" has a license exception without/);
    }
  });

  test("puts the exceptions after the core's own, as Prettier writes them", () => {
    assert.equal(addLicenseExceptions({ text: policy, exceptions: [] }), policy);
    const second = { package: 'q', reason: 'costs $& nothing' };
    assert.equal(
      addLicenseExceptions({ text: policy, exceptions: [exception, second] }),
      '{\n  "allowed": ["MIT"],\n  "exceptions": [\n    {\n      "package": "core",\n      "reason": "core only"\n    },\n' +
        '    {\n      "package": "p",\n      "reason": "test only"\n    },\n' +
        '    {\n      "package": "q",\n      "reason": "costs $& nothing"\n    }\n  ]\n}\n',
    );
  });

  test('lists the exceptions a policy that already existed did not get', () => {
    const existingPaths = ['.github/license-policy.json'];
    assert.deepEqual(licenseToAddByHand({ exceptions: [exception], existingPaths }), [
      { file: '.github/license-policy.json', exceptions: [exception] },
    ]);
    assert.deepEqual(licenseToAddByHand({ exceptions: [], existingPaths }), []);
  });
});

describe('module gates', () => {
  const settings = { name: 'app', scope: 'app', owner: 'octocat', modules: [] };
  const fill = (text, gatePaths) =>
    fillPlaceholders({
      text,
      values: placeholderValues({ settings, version: '1', date: '2026-01-01', moduleLines: {}, gatePaths }),
    });

  test('merges the gates of every module in module order', () => {
    const collected = collectModuleGates([
      { module: 'a', manifest: { gates: ['packages/a/'] } },
      { module: 'b', manifest: { rows: {} } },
      { module: 'c', manifest: { gates: ['packages/c/', 'c.config.mjs'] } },
    ]);
    assert.deepEqual(collected.paths, ['packages/a/', 'packages/c/', 'c.config.mjs']);
  });

  test('rejects gates that are not a list of paths inside the project', () => {
    for (const gates of ['packages/a/', ['/packages/a/'], ['../outside/'], ['packages/../a/'], ['a b'], [7]]) {
      const collected = collectModuleGates([{ module: 'a', manifest: { gates } }]);
      assert.match(collected.error ?? '', /Module "a" declares gate/, JSON.stringify(gates));
    }
  });

  test('lines the owner up with the core CODEOWNERS lines', () => {
    const paths = ['packages/web-lint/', 'packages/security-headers/'];
    assert.deepEqual(gateOwnerLines({ paths, owner: 'octocat' }), [
      '/packages/web-lint/          @octocat',
      '/packages/security-headers/  @octocat',
    ]);
  });

  test('appends a CODEOWNERS line and a gate list entry per gate', () => {
    const gates = ['packages/a/', 'packages/b/'];
    assert.equal(
      fill('/x  @{{OWNER}}{{MODULE_GATE_OWNERS}}\n', gates),
      `/x  @octocat\n${'/packages/a/'.padEnd(28)} @octocat\n${'/packages/b/'.padEnd(28)} @octocat\n`,
    );
    assert.equal(fill('`x/`{{MODULE_GATE_LIST}}.', gates), '`x/`, `packages/a/`, `packages/b/`.');
  });

  test('without gates both placeholders vanish', () => {
    assert.equal(fill('/x  @{{OWNER}}{{MODULE_GATE_OWNERS}}\n', []), '/x  @octocat\n');
    assert.equal(fill('`x/`{{MODULE_GATE_LIST}}.', []), '`x/`.');
  });

  test('lists the gates a CODEOWNERS or gate list that already existed did not get', () => {
    const paths = ['packages/a/'];
    const existingPaths = ['.github/CODEOWNERS', '.sdd/REVIEW-CONTRACT.md', 'AGENTS.md'];
    const messages = gatesToAddByHand({ paths, owner: 'octocat', existingPaths });
    assert.equal(messages.length, 2);
    assert.match(messages[0] ?? '', /^\.github\/CODEOWNERS already existed[^\n]*\n {2}\/packages\/a\/ +@octocat$/);
    assert.match(messages[1] ?? '', /^\.sdd\/REVIEW-CONTRACT\.md already existed[^\n]*gate:human[^\n]*\n {2}`packages\/a\/`$/);
    assert.deepEqual(gatesToAddByHand({ paths: [], owner: 'octocat', existingPaths }), []);
  });
});

describe('reapplying', () => {
  test('creates a file the project does not have', () => {
    const state = classifyFile({ templateHash: TEMPLATE, destinationHash: null, appliedHash: undefined });
    assert.equal(state, FILE_STATES.created);
  });

  test('a file identical to the template is not a conflict, with or without a record', () => {
    for (const appliedHash of [APPLIED, undefined]) {
      const state = classifyFile({ templateHash: TEMPLATE, destinationHash: TEMPLATE, appliedHash });
      assert.equal(state, FILE_STATES.identical);
    }
  });

  test('only the template changed: the project still has what was applied', () => {
    const state = classifyFile({ templateHash: TEMPLATE, destinationHash: APPLIED, appliedHash: APPLIED });
    assert.equal(state, FILE_STATES.templateChanged);
  });

  test('only the project changed: the template still produces what was applied', () => {
    const state = classifyFile({ templateHash: APPLIED, destinationHash: PROJECT, appliedHash: APPLIED });
    assert.equal(state, FILE_STATES.projectChanged);
  });

  test('both changed', () => {
    const state = classifyFile({ templateHash: TEMPLATE, destinationHash: PROJECT, appliedHash: APPLIED });
    assert.equal(state, FILE_STATES.bothChanged);
  });

  test('a different file with no record of what was applied is compared by hand', () => {
    const state = classifyFile({ templateHash: TEMPLATE, destinationHash: PROJECT, appliedHash: undefined });
    assert.equal(state, FILE_STATES.bothChanged);
  });

  test('records the template output only for what the project now has from it', () => {
    const record = (state, appliedHash) => hashToRecord({ state, templateHash: TEMPLATE, appliedHash });
    assert.equal(record(FILE_STATES.created, undefined), TEMPLATE);
    assert.equal(record(FILE_STATES.identical, APPLIED), TEMPLATE);
    assert.equal(record(FILE_STATES.templateChanged, APPLIED), APPLIED);
    assert.equal(record(FILE_STATES.projectChanged, APPLIED), APPLIED);
    assert.equal(record(FILE_STATES.bothChanged, APPLIED), APPLIED);
    assert.equal(record(FILE_STATES.bothChanged, undefined), undefined);
  });
});

describe('apply.mjs', () => {
  let sandbox;

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'apply-'));
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  test('copies the core with placeholders filled and the version recorded', () => {
    const target = join(sandbox, 'fresh-app');
    const result = apply(['--target', target, '--owner', 'octocat', '--scope', 'acme']);

    assert.equal(result.status, 0, result.stderr);
    assert.ok(existsSync(join(target, '.gitignore')));
    assert.ok(existsSync(join(target, '.npmrc')));
    assert.match(readFileSync(join(target, 'package.json'), 'utf8'), /"@acme\/eslint-config"/);
    assert.match(readFileSync(join(target, '.github/CODEOWNERS'), 'utf8'), /@octocat/);
    assert.equal(JSON.parse(readFileSync(join(target, '.boilerplate.json'), 'utf8')).modules.length, 0);
    assert.ok(statSync(join(target, '.githooks/pre-push')).mode & 0o100, 'hooks stay executable');
  });

  test('writes --owner as the approver the /next check reads from the brief', () => {
    const target = join(sandbox, 'approver-app');
    assert.equal(apply(['--target', target, '--owner', 'octocat']).status, 0);
    const brief = readFileSync(join(target, '.sdd/PROJECT-BRIEF.md'), 'utf8');
    assert.deepEqual(parseApprovers(brief), { ok: true, approvers: ['octocat'] });
  });

  test('never overwrites an existing file and lists it', () => {
    const target = join(sandbox, 'existing-app');
    mkdirSync(target);
    writeFileSync(join(target, 'AGENTS.md'), 'mine');

    const result = apply(['--target', target, '--owner', 'octocat']);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(join(target, 'AGENTS.md'), 'utf8'), 'mine');
    assert.match(result.stdout, /AGENTS\.md/);
  });

  test('reapplying the same version to an untouched project lists nothing to compare', () => {
    const target = join(sandbox, 'reapplied-app');
    apply(['--target', target, '--owner', 'octocat']);
    const result = apply(['--target', target, '--owner', 'octocat']);

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Created 0 files/);
    assert.doesNotMatch(result.stdout, /only in the template|compare by hand/);
    assert.ok(Object.keys(readManifest(target).files).length > 0, 'hashes recorded');
  });

  test('groups each existing file by what changed and overwrites none', () => {
    const target = join(sandbox, 'updated-app');
    apply(['--target', target, '--owner', 'octocat']);
    const manifest = readManifest(target);
    // AGENTS.md still has what was applied, and the template changed since
    writeFileSync(join(target, 'AGENTS.md'), APPLIED);
    manifest.files['AGENTS.md'] = sha256(APPLIED);
    // SECURITY.md changed in the project only
    writeFileSync(join(target, 'SECURITY.md'), PROJECT);
    // CLAUDE.md changed in both
    writeFileSync(join(target, 'CLAUDE.md'), PROJECT);
    manifest.files['CLAUDE.md'] = sha256(APPLIED);
    writeManifest(target, manifest);

    const result = apply(['--target', target, '--owner', 'octocat']);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(join(target, 'AGENTS.md'), 'utf8'), APPLIED);
    assert.equal(readFileSync(join(target, 'SECURITY.md'), 'utf8'), PROJECT);
    assert.equal(readFileSync(join(target, 'CLAUDE.md'), 'utf8'), PROJECT);
    assert.match(result.stdout, /only in the template[^\n]*\n {2}AGENTS\.md\n/);
    assert.match(result.stdout, /compare by hand\):\n {2}CLAUDE\.md\n/);
    assert.match(result.stdout, /1 changed only in the project/);
    assert.doesNotMatch(result.stdout, /^ {2}SECURITY\.md$/m);
    assert.equal(readManifest(target).files['AGENTS.md'], sha256(APPLIED), 'keeps what was applied');
  });

  test('a .boilerplate.json from before the hashes still reapplies, comparing content', () => {
    const target = join(sandbox, 'old-manifest-app');
    apply(['--target', target, '--owner', 'octocat']);
    const oldManifest = readManifest(target);
    delete oldManifest.files;
    writeManifest(target, oldManifest);
    writeFileSync(join(target, 'AGENTS.md'), PROJECT);

    const result = apply(['--target', target, '--owner', 'octocat']);

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /compare by hand\):\n {2}AGENTS\.md\n/);
    assert.doesNotMatch(result.stdout, /^ {2}CLAUDE\.md$/m);
    const { files } = readManifest(target);
    assert.ok(files['CLAUDE.md'], 'an identical file gets its hash');
    assert.equal(files['AGENTS.md'], undefined, 'an edited file with no record gets none');
  });

  test('adds a module and its rows to the core tables', () => {
    const target = join(sandbox, 'llm-app');
    const result = apply(['--target', target, '--owner', 'octocat', '--modules', 'llm']);

    assert.equal(result.status, 0, result.stderr);
    assert.ok(existsSync(join(target, 'packages/llm-evals/run-injection-suite.ts')));
    assert.match(readFileSync(join(target, '.sdd/knowledge/README.md'), 'utf8'), /\|\n\| \[`contexts\/llm\.md`\]/);
    assert.match(readFileSync(join(target, '.sdd/MAP.md'), 'utf8'), /\|\n\| `packages\/llm-evals`/);
    assert.match(
      readFileSync(join(target, '.sdd/NON-FUNCTIONAL-REQUIREMENTS.md'), 'utf8'),
      /\|\n\| Chamadas a modelo por usuário/,
    );
    assert.match(
      readFileSync(join(target, '.sdd/NON-FUNCTIONAL-REQUIREMENTS.md'), 'utf8'),
      /\|---\|---\|\n\| Chamadas a modelo: teto por usuário por mês/,
    );
    assert.match(
      readFileSync(join(target, '.sdd/NON-FUNCTIONAL-REQUIREMENTS.md'), 'utf8'),
      /\| Backups \| herda \|  \|  \|\n\| Prompts e respostas de modelo guardados/,
    );
  });

  // The database module's playbooks are found by trigger, from a row of the core's playbook index (#122)
  test('adds the playbooks of a module and their rows to the playbook index', () => {
    const target = join(sandbox, 'database-app');
    const result = apply(['--target', target, '--owner', 'octocat', '--modules', 'database']);

    assert.equal(result.status, 0, result.stderr);
    for (const file of ['contexts/database.md', 'playbooks/migracao.md', 'playbooks/operacao-de-dados.md']) {
      assert.ok(existsSync(join(target, '.sdd/knowledge', file)), file);
    }
    assert.match(readFileSync(join(target, '.sdd/knowledge/README.md'), 'utf8'), /\|\n\| \[`contexts\/database\.md`\]/);
    const index = readFileSync(join(target, '.sdd/knowledge/playbooks/README.md'), 'utf8');
    assert.match(index, /\|\n\| \[`migracao\.md`\]\(migracao\.md\) \|[^\n]*\|\n\| \[`operacao-de-dados\.md`\]/);
  });

  test('shows the playbook rows to add by hand and leaves an existing index as it is', () => {
    const target = join(sandbox, 'later-database-app');
    apply(['--target', target, '--owner', 'octocat']);
    const indexPath = join(target, '.sdd/knowledge/playbooks/README.md');
    const before = readFileSync(indexPath, 'utf8');

    const result = apply(['--target', target, '--owner', 'octocat', '--modules', 'database']);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(indexPath, 'utf8'), before);
    assert.match(
      result.stdout,
      /\.sdd\/knowledge\/playbooks\/README\.md already existed: add these rows[^\n]*\n {2}\| \[`migracao\.md`\][^\n]*\n {2}\| \[`operacao-de-dados\.md`\]/,
    );
  });

  test('leaves no module placeholder behind without modules', () => {
    const target = join(sandbox, 'plain-app');
    apply(['--target', target, '--owner', 'octocat']);
    for (const file of [
      '.sdd/knowledge/README.md',
      '.sdd/knowledge/playbooks/README.md',
      '.sdd/MAP.md',
      '.sdd/NON-FUNCTIONAL-REQUIREMENTS.md',
      'eslint.config.mjs',
      '.github/workflows/ci.yml',
      ...GATE_FILES,
    ]) {
      assert.doesNotMatch(readFileSync(join(target, file), 'utf8'), /MODULE_/, file);
    }
  });

  test('a module without CI leaves the workflow and the license policy as the core alone has them', () => {
    const target = join(sandbox, 'llm-ci-app');
    apply(['--target', target, '--owner', 'octocat', '--modules', 'llm']);
    const core = (path) => readFileSync(join(dirname(APPLY), 'core', path), 'utf8');
    assert.equal(
      readFileSync(join(target, '.github/workflows/ci.yml'), 'utf8'),
      core('.github/workflows/ci.yml').replace(/\{\{MODULE_CI_[A-Z]+\}\}/g, ''),
    );
    assert.equal(readFileSync(join(target, '.github/license-policy.json'), 'utf8'), core('.github/license-policy.json'));
  });

  test('the playwright module adds its context and its job behind a guard on apps only, with no package, exception or gate', () => {
    const target = join(sandbox, 'playwright-app');
    const result = apply(['--target', target, '--owner', 'octocat', '--modules', 'web,playwright']);

    assert.equal(result.status, 0, result.stderr);
    const workflow = readFileSync(join(target, '.github/workflows/ci.yml'), 'utf8');
    assert.match(workflow, /\n {6}playwright: \$\{\{ steps\.detect\.outputs\.playwright \}\}\n/);
    assert.match(
      workflow,
      /\n {12}echo "playwright=\$\(git ls-files 'apps\/\*\/playwright\.config\.\*' \| grep -q \. && echo true/,
    );
    assert.match(
      workflow,
      /\n {2}playwright:\n {4}name: playwright\n {4}needs: detect\n {4}if: needs\.detect\.outputs\.playwright == 'true'\n[\s\S]*\n {6}- run: pnpm test:e2e\n\n {2}ci-ok:\n/,
    );
    assert.match(workflow, /\n {6}- trivy\n {6}- playwright\n/);
    assert.match(
      readFileSync(join(target, '.sdd/knowledge/README.md'), 'utf8'),
      /\n\| \[`contexts\/playwright\.md`\]\(contexts\/playwright\.md\) \|/,
    );
    assert.ok(existsSync(join(target, '.sdd/knowledge/contexts/playwright.md')));
    // axe-core once, the lint's of web: the browser tests' axe is the app's, which records its own
    assert.deepEqual(readExceptedPackages(target), [...CORE_EXCEPTED, 'axe-core']);
    assert.doesNotMatch(readFileSync(join(target, '.github/CODEOWNERS'), 'utf8'), /browser-a11y/);
    assert.ok(!existsSync(join(target, 'packages/browser-a11y')));
  });

  test('without a module that declares gates, CODEOWNERS and the gate lists stay as the core has them', () => {
    const target = join(sandbox, 'llm-gates-app');
    apply(['--target', target, '--owner', 'octocat', '--modules', 'llm']);
    assert.match(
      readFileSync(join(target, '.github/CODEOWNERS'), 'utf8'),
      /\n\/packages\/eslint-config\/ {5}@octocat\n\/pnpm-workspace\.yaml {9}@octocat\n$/,
    );
    for (const file of GATE_LIST_FILES) {
      assert.match(readFileSync(join(target, file), 'utf8'), /`packages\/eslint-config\/`(?!, `)/, file);
    }
  });

  describe('with a module that declares gates', () => {
    const gates = ['packages/web-lint/', 'packages/security-headers/'];

    test('owns each gate in CODEOWNERS and names it in the gate:human list and its mirrors', () => {
      const target = join(sandbox, 'web-app');
      const result = apply(['--target', target, '--owner', 'octocat', '--modules', 'web']);

      assert.equal(result.status, 0, result.stderr);
      assert.match(
        readFileSync(join(target, '.github/CODEOWNERS'), 'utf8'),
        /\n\/pnpm-workspace\.yaml {9}@octocat\n\/packages\/web-lint\/ {10}@octocat\n\/packages\/security-headers\/ {2}@octocat\n$/,
      );
      for (const file of GATE_LIST_FILES) {
        assert.match(
          readFileSync(join(target, file), 'utf8'),
          /`packages\/eslint-config\/`, `packages\/web-lint\/`, `packages\/security-headers\/`(?!, `)/,
          file,
        );
      }
      // The applied project's own test checks its contract list against its CODEOWNERS. Without
      // NODE_TEST_CONTEXT the child reports to its stdout instead of to this test runner.
      const { NODE_TEST_CONTEXT: _runnerContext, ...env } = process.env;
      const scriptsTest = join(target, 'scripts', 'scripts.test.mjs');
      const check = spawnSync(
        process.execPath,
        ['--test', '--test-reporter=tap', '--test-name-pattern=CODEOWNERS', scriptsTest],
        { encoding: 'utf8', env },
      );
      assert.equal(check.status, 0, check.stdout);
      for (const gate of gates) assert.match(check.stdout, new RegExp(`ok .* for ${gate}`));
    });

    test('prints the gates to add by hand when the files already existed, and leaves them as they were', () => {
      const target = join(sandbox, 'later-web-app');
      apply(['--target', target, '--owner', 'octocat']);
      const originals = GATE_FILES.map((file) => readFileSync(join(target, file), 'utf8'));

      const result = apply(['--target', target, '--owner', 'octocat', '--modules', 'web']);

      assert.equal(result.status, 0, result.stderr);
      assert.deepEqual(GATE_FILES.map((file) => readFileSync(join(target, file), 'utf8')), originals);
      assert.match(
        result.stdout,
        /\.github\/CODEOWNERS already existed: add these lines[^\n]*\n {2}\/packages\/web-lint\/ +@octocat\n {2}\/packages\/security-headers\/ +@octocat\n/,
      );
      const listed = '(gate:human) by hand:\n  `packages/web-lint/`\n  `packages/security-headers/`';
      for (const file of GATE_LIST_FILES) {
        assert.ok(result.stdout.includes(`${file} already existed: add these paths to its list of gates ${listed}`), file);
      }
    });
  });

  test('a module without lint leaves the lint config as the core alone has it', () => {
    const target = join(sandbox, 'llm-lint-app');
    apply(['--target', target, '--owner', 'octocat', '--scope', 'acme', '--modules', 'llm']);
    const config = readFileSync(join(target, 'eslint.config.mjs'), 'utf8');
    assert.match(
      config,
      /import \{ codeStandards \} from '@acme\/eslint-config';\n\nconst config = codeStandards\(\{ rootDir: import\.meta\.dirname \}\);\n\nexport default config;\n$/,
    );
  });

  describe('with a module that brings lint', () => {
    let applyWithFixtures;

    before(() => {
      const script = copyBoilerplate({ into: join(sandbox, 'boilerplate') });
      applyWithFixtures = (args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
    });

    test('imports the module lint and pushes its block after codeStandards()', () => {
      const target = join(sandbox, 'lint-app');
      const result = applyWithFixtures(['--target', target, '--owner', 'octocat', '--modules', 'lint-fixture']);

      assert.equal(result.status, 0, result.stderr);
      assert.ok(existsSync(join(target, 'lint-fixture.mjs')));
      assert.match(
        readFileSync(join(target, 'eslint.config.mjs'), 'utf8'),
        /eslint-config';\nimport \{ lintFixture \} from '\.\/lint-fixture\.mjs';\n\nconst config = codeStandards\(\{ rootDir: import\.meta\.dirname \}\);\nconfig\.push\(\.\.\.lintFixture\(\)\);\n\nexport default config;\n$/,
      );
    });

    test('prints the lint to add by hand when the lint config already existed, and leaves it as it was', () => {
      const target = join(sandbox, 'later-lint-app');
      applyWithFixtures(['--target', target, '--owner', 'octocat']);
      const original = readFileSync(join(target, 'eslint.config.mjs'), 'utf8');

      const result = applyWithFixtures(['--target', target, '--owner', 'octocat', '--modules', 'lint-fixture']);

      assert.equal(result.status, 0, result.stderr);
      assert.equal(readFileSync(join(target, 'eslint.config.mjs'), 'utf8'), original);
      assert.match(
        result.stdout,
        /eslint\.config\.mjs already existed: add the module lint by hand[^\n]*\n {2}import \{ lintFixture \} from '\.\/lint-fixture\.mjs';\n {2}config\.push\(\.\.\.lintFixture\(\)\);\n/,
      );
    });
  });

  describe('with a module that brings CI and license exceptions', () => {
    let applyWithFixtures;

    before(() => {
      const script = copyBoilerplate({ into: join(sandbox, 'boilerplate-ci') });
      applyWithFixtures = (args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
    });

    test('puts its guard in detect, its job before ci-ok and the job in the needs of ci-ok', () => {
      const target = join(sandbox, 'ci-app');
      const result = applyWithFixtures(['--target', target, '--owner', 'octocat', '--modules', 'ci-fixture']);

      assert.equal(result.status, 0, result.stderr);
      const workflow = readFileSync(join(target, '.github/workflows/ci.yml'), 'utf8');
      assert.match(
        workflow,
        /images: \$\{\{ steps\.detect\.outputs\.images \}\}\n {6}ci_fixture: \$\{\{ steps\.detect\.outputs\.ci_fixture \}\}\n/,
      );
      assert.match(
        workflow,
        /echo false\)"\n {12}echo "ci_fixture=\$\(test -f packages\/ci-fixture\/package\.json && echo true \|\| echo false\)"\n/,
      );
      assert.match(
        workflow,
        /exit \$status\n\n {2}ci-fixture:\n {4}name: ci-fixture\n {4}needs: detect\n {4}if: needs\.detect\.outputs\.ci_fixture == 'true'\n[\s\S]* {6}- run: pnpm test:e2e\n\n {2}ci-ok:\n/,
      );
      assert.match(workflow, /\n {6}- trivy\n {6}- ci-fixture\n/);
    });

    test("adds its license exceptions to the policy, after the core's own", () => {
      const target = join(sandbox, 'ci-license-app');
      applyWithFixtures(['--target', target, '--owner', 'octocat', '--modules', 'ci-fixture']);
      assert.deepEqual(readExceptedPackages(target), [...CORE_EXCEPTED, 'ci-fixture-excepted']);
    });

    test('prints the CI and the exceptions to add by hand to a project applied before, and changes neither', () => {
      const target = join(sandbox, 'later-ci-app');
      applyWithFixtures(['--target', target, '--owner', 'octocat']);
      const workflow = readFileSync(join(target, '.github/workflows/ci.yml'), 'utf8');
      const policy = readFileSync(join(target, '.github/license-policy.json'), 'utf8');

      const result = applyWithFixtures(['--target', target, '--owner', 'octocat', '--modules', 'ci-fixture']);

      assert.equal(result.status, 0, result.stderr);
      assert.equal(readFileSync(join(target, '.github/workflows/ci.yml'), 'utf8'), workflow);
      assert.equal(readFileSync(join(target, '.github/license-policy.json'), 'utf8'), policy);
      assert.match(
        result.stdout,
        /ci\.yml already existed: add the module CI by hand[^\n]*\n {6}ci_fixture: [^\n]*\n {12}echo "ci_fixture=[^\n]*\n\n {2}ci-fixture:\n[\s\S]*\n {6}- ci-fixture\n/,
      );
      assert.match(result.stdout, /license-policy\.json already existed: add these exceptions[^\n]*\n\[\n {2}\{\n {4}"package": "ci-fixture-excepted"/);
    });
  });

  test('shows the rows to add by hand when a module joins an existing project', () => {
    const target = join(sandbox, 'later-llm-app');
    apply(['--target', target, '--owner', 'octocat']);
    const result = apply(['--target', target, '--owner', 'octocat', '--modules', 'llm']);

    assert.equal(result.status, 0, result.stderr);
    assert.ok(existsSync(join(target, '.sdd/knowledge/contexts/llm.md')));
    assert.match(result.stdout, /\.sdd\/knowledge\/README\.md already existed: add these rows/);
    assert.match(result.stdout, /contexts\/llm\.md/);
  });

  test('writes nothing on a dry run', () => {
    const target = join(sandbox, 'dry-app');
    const result = apply(['--target', target, '--dry-run']);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(target), false);
    assert.match(result.stdout, /Would create/);
  });

  test('warns when no owner is given', () => {
    const result = apply(['--target', join(sandbox, 'no-owner'), '--dry-run']);
    assert.match(result.stdout, /No --owner given/);
  });
});

// A project records its own license exceptions; the template starts every project with only the one
// its own test tooling needs (lightningcss, via vitest, #119)
describe('what the core ships', () => {
  const policy = readFileSync(join(dirname(APPLY), 'core', '.github', 'license-policy.json'), 'utf8');

  test('the license policy excepts only lightningcss and its platform binaries', () => {
    for (const exception of JSON.parse(policy).exceptions) {
      assert.match(exception.package, /^lightningcss(-[a-z0-9]+)*$/);
    }
  });

  // The installer puts a module's exceptions before this exact text
  test('the license policy ends its exceptions list once, where the file ends', () => {
    assert.equal(policy.split(LICENSE_EXCEPTIONS_END).length, 2);
    assert.ok(policy.endsWith(`${LICENSE_EXCEPTIONS_END}\n`));
  });
});
