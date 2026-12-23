import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  FILE_STATES,
  MANIFEST_FILE,
  MESSAGES,
  MODULE_GATE_OWNERS,
  MODULE_LINT_PLACES,
  MODULE_ROW_TARGETS,
  WRITTEN_ON_APPLY,
  WRITTEN_ON_UPDATE,
} from './apply.constants.mjs';
import { parseApprovers } from './core/.claude/scripts/next-check.rules.mjs';
import {
  ciToAddByHand,
  classifyFile,
  collectModuleCi,
  collectModuleGates,
  collectModuleLint,
  collectModuleRows,
  destinationPath,
  displayTarget,
  fillPlaceholders,
  gateOwnerLines,
  gatesToAddByHand,
  hashToRecord,
  lintToAddByHand,
  manifestText,
  moduleLintLines,
  parseArguments,
  placeholderValues,
  refuseLicenseExceptions,
  resolveSettings,
  rowsToAddByHand,
  updateOptions,
} from './apply.rules.mjs';
import { commitAll, copyBoilerplate } from './scripts/boilerplate-copy.mjs';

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

// Where a module's gates land: CODEOWNERS, the one list of the gates
const GATE_FILE = MODULE_GATE_OWNERS.file;

const LICENSE_POLICY = '.github/license-policy.json';
const readCore = (path) => readFileSync(join(dirname(APPLY), 'core', path), 'utf8');

const TODAY = '2026-01-01';

describe('apply rules', () => {
  test('parses options and the module list', () => {
    assert.deepEqual(parseArguments(['--target', 'x', '--modules', 'web, api', '--date', TODAY, '--dry-run']), {
      target: 'x',
      modules: ['web', 'api'],
      date: TODAY,
      dryRun: true,
      update: false,
    });
  });

  test('rejects an unknown option and a word that is not an option', () => {
    assert.ok(parseArguments(['--force']).error);
    assert.match(parseArguments(['--target', 'x', 'stray']).error ?? '', /Unknown option stray/);
  });

  test('rejects a date that is not YYYY-MM-DD', () => {
    const settings = resolveSettings({
      options: { target: 'x', date: '13/12/2026', modules: [], dryRun: false },
      targetName: 'app',
      availableModules: [],
      today: TODAY,
    });
    assert.match(settings.error ?? '', /Invalid --date "13\/12\/2026"/);
  });

  test('defaults the name and scope to the target folder', () => {
    const settings = resolveSettings({
      options: { target: 'x', modules: [], dryRun: false },
      targetName: 'My-App',
      availableModules: [],
      today: TODAY,
    });
    assert.equal(settings.name, 'my-app');
    assert.equal(settings.scope, 'my-app');
  });

  test('rejects an owner that is not a GitHub user or team', () => {
    const settings = resolveSettings({
      options: { target: 'x', owner: 'a b', modules: [], dryRun: false },
      targetName: 'app',
      availableModules: [],
      today: TODAY,
    });
    assert.ok(settings.error);
  });

  test('rejects a module that does not exist', () => {
    const settings = resolveSettings({
      options: { target: 'x', modules: ['nope'], dryRun: false },
      targetName: 'app',
      availableModules: ['web'],
      today: TODAY,
    });
    assert.match(settings.error, /Unknown module "nope"/);
  });

  test('declined modules: an unknown one is refused, a chosen one dropped, the rest sorted', () => {
    const resolve = (declined) =>
      resolveSettings({
        options: { target: 'x', modules: ['web'], declined, dryRun: false },
        targetName: 'app',
        availableModules: ['llm', 'web', 'market-check'],
        today: TODAY,
      });
    assert.match(resolve(['nope']).error, /Unknown module "nope"/);
    assert.deepEqual(resolve(['web', 'market-check', 'llm', 'llm']).declined, ['llm', 'market-check']);
    assert.deepEqual(resolve(undefined).declined, []);
  });

  test('parses --declined as a module list, empty when given ""', () => {
    assert.deepEqual(parseArguments(['--target', 'x', '--declined', 'llm, web']).declined, ['llm', 'web']);
    assert.deepEqual(parseArguments(['--target', 'x', '--declined', '']).declined, []);
    assert.equal(parseArguments(['--target', 'x']).declined, undefined);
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

  test('lists the rows a table that already existed did not get, naming the table', () => {
    const moduleRows = { MODULE_CONTEXT_ROWS: ['| a |'], MODULE_PACKAGE_ROWS: ['| p |'], MODULE_LOOKUP_ROWS: [] };
    assert.deepEqual(rowsToAddByHand({ moduleRows, existingPaths: ['.sdd/MAP.md', 'AGENTS.md'] }), [
      { file: '.sdd/MAP.md', table: 'Apps e pacotes', rows: ['| p |'] },
    ]);
  });

  test('each table it names is the one whose last row holds the placeholder', () => {
    for (const [key, { file, table }] of Object.entries(MODULE_ROW_TARGETS)) {
      const text = readCore(file);
      const placeholder = text.indexOf(`{{${key}}}`);
      const heading = text.lastIndexOf('\n## ', placeholder);
      assert.ok(placeholder > 0, `${key} in ${file}`);
      assert.equal(text.slice(heading + 4, text.indexOf('\n', heading + 4)), table, key);
    }
  });
});

describe('module lint', () => {
  test('merges the imports and blocks, and the template pushes each block after codeStandards()', () => {
    const collected = collectModuleLint([
      { module: 'a', manifest: { lint: { imports: ["import { a } from './a.mjs';"], blocks: ['a()'] } } },
      { module: 'b', manifest: { rows: {} } },
      { module: 'c', manifest: { lint: { blocks: ['c({ strict: true })'] } } },
    ]);
    assert.deepEqual(collected, { imports: ["import { a } from './a.mjs';"], blocks: ['a()', 'c({ strict: true })'] });
    assert.deepEqual(moduleLintLines(collected), {
      MODULE_LINT_IMPORTS: ["import { a } from './a.mjs';"],
      MODULE_LINT_BLOCKS: ['config.push(...a());', 'config.push(...c({ strict: true }));'],
    });
  });

  test('rejects a lint field the installer does not know', () => {
    const collected = collectModuleLint([{ module: 'a', manifest: { lint: { rules: ['x'] } } }]);
    assert.match(collected.error, /Module "a" has lint field "rules"/);
  });

  test('lists the lint an eslint.config.mjs that already existed did not get, spreading each block', () => {
    const lint = { imports: ['import a;'], blocks: ['a()'] };
    assert.deepEqual(lintToAddByHand({ ...lint, existingPaths: ['eslint.config.mjs'] }), [
      {
        file: 'eslint.config.mjs',
        parts: [
          { place: MODULE_LINT_PLACES.imports, lines: ['  import a;'] },
          { place: MODULE_LINT_PLACES.blocks, lines: ['  ...a(),'] },
        ],
      },
    ]);
    assert.deepEqual(lintToAddByHand({ ...lint, existingPaths: ['AGENTS.md'] }), []);
    assert.deepEqual(lintToAddByHand({ imports: [], blocks: [], existingPaths: ['eslint.config.mjs'] }), []);
  });

  test('says where the lint goes without assuming the shape of the file', () => {
    const message = MESSAGES.lintByHand({
      file: 'eslint.config.mjs',
      parts: [{ place: MODULE_LINT_PLACES.blocks, lines: ['  ...a(),'] }],
    });
    assert.equal(message, `eslint.config.mjs already existed: add the module lint by hand:\n${MODULE_LINT_PLACES.blocks}\n  ...a(),`);
    assert.doesNotMatch(message, /codeStandards|const config/);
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

  test('lists the CI a workflow that already existed did not get, each part under where it goes', () => {
    const moduleCi = { MODULE_CI_OUTPUTS: ['o'], MODULE_CI_DETECT: [], MODULE_CI_JOBS: ['j'], MODULE_CI_NEEDS: ['n'] };
    assert.deepEqual(ciToAddByHand({ moduleCi, existingPaths: ['.github/workflows/ci.yml'] }), [
      {
        file: '.github/workflows/ci.yml',
        parts: [
          { place: 'Under the outputs of the job detect:', lines: ['o'] },
          { place: 'Under jobs, before the job ci-ok:', lines: ['j'] },
          { place: 'In the needs of the job ci-ok:', lines: ['n'] },
        ],
      },
    ]);
    assert.deepEqual(ciToAddByHand({ moduleCi, existingPaths: ['AGENTS.md'] }), []);
    const noCi = { MODULE_CI_OUTPUTS: [], MODULE_CI_DETECT: [], MODULE_CI_JOBS: [], MODULE_CI_NEEDS: [] };
    assert.deepEqual(ciToAddByHand({ moduleCi: noCi, existingPaths: ['.github/workflows/ci.yml'] }), []);
  });
});

// A license exception is the project's (security.md §5): the installer no longer writes one (#132)
describe('module license exceptions', () => {
  test('refuses a module that still brings them, naming the module and where the exception goes', () => {
    const refused = refuseLicenseExceptions([
      { module: 'a', manifest: { rows: {} } },
      { module: 'b', manifest: { licenseExceptions: [] } },
    ]);
    assert.match(refused.error ?? '', /^Module "b" has "licenseExceptions", which the installer no longer takes/);
    assert.match(refused.error ?? '', /\.github\/license-policy\.json/);
  });

  test('lets through modules without the field', () => {
    assert.deepEqual(refuseLicenseExceptions([{ module: 'a', manifest: { gates: [] } }]), {});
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

  test('appends a CODEOWNERS line per gate', () => {
    const gates = ['packages/a/', 'packages/b/'];
    assert.equal(
      fill('/x  @{{OWNER}}{{MODULE_GATE_OWNERS}}\n', gates),
      `/x  @octocat\n${'/packages/a/'.padEnd(28)} @octocat\n${'/packages/b/'.padEnd(28)} @octocat\n`,
    );
  });

  test('without gates the placeholder vanishes', () => {
    assert.equal(fill('/x  @{{OWNER}}{{MODULE_GATE_OWNERS}}\n', []), '/x  @octocat\n');
  });

  test('lists the gates a CODEOWNERS that already existed did not get', () => {
    const paths = ['packages/a/'];
    const existingPaths = ['.github/CODEOWNERS', '.sdd/REVIEW-CONTRACT.md', 'AGENTS.md'];
    const messages = gatesToAddByHand({ paths, owner: 'octocat', existingPaths });
    assert.equal(messages.length, 1);
    assert.match(messages[0] ?? '', /^\.github\/CODEOWNERS already existed[^\n]*\n {2}\/packages\/a\/ +@octocat$/);
    assert.deepEqual(gatesToAddByHand({ paths: [], owner: 'octocat', existingPaths }), []);
    assert.deepEqual(gatesToAddByHand({ paths, owner: 'octocat', existingPaths: ['AGENTS.md'] }), []);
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
    const record = (state, appliedHash) =>
      hashToRecord({ state, writtenStates: WRITTEN_ON_APPLY, templateHash: TEMPLATE, appliedHash });
    assert.equal(record(FILE_STATES.created, undefined), TEMPLATE);
    assert.equal(record(FILE_STATES.identical, APPLIED), TEMPLATE);
    assert.equal(record(FILE_STATES.templateChanged, APPLIED), APPLIED);
    assert.equal(record(FILE_STATES.projectChanged, APPLIED), APPLIED);
    assert.equal(record(FILE_STATES.bothChanged, APPLIED), APPLIED);
    assert.equal(record(FILE_STATES.bothChanged, undefined), undefined);
  });

  test('an update records the template output for the file it overwrote, and the old record for the rest', () => {
    const record = (state) =>
      hashToRecord({ state, writtenStates: WRITTEN_ON_UPDATE, templateHash: TEMPLATE, appliedHash: APPLIED });
    assert.equal(record(FILE_STATES.templateChanged), TEMPLATE);
    assert.equal(record(FILE_STATES.projectChanged), APPLIED);
    assert.equal(record(FILE_STATES.bothChanged), APPLIED);
  });
});

describe('update options', () => {
  const options = { target: 'x', modules: [], dryRun: false, update: true };
  const recorded = { owner: 'octocat', name: 'app', scope: 'acme', date: '2026-12-13' };

  test('reuses the parameters and modules the manifest recorded, adding the given modules', () => {
    const manifest = { parameters: recorded, modules: ['llm'], appliedAt: '2026-12-20' };
    assert.deepEqual(updateOptions({ options: { ...options, modules: ['web', 'llm'] }, manifest }), {
      ...options,
      ...recorded,
      modules: ['llm', 'web'],
    });
  });

  test('a parameter given on the command line wins over the recorded one', () => {
    const manifest = { parameters: recorded, modules: [] };
    assert.equal(updateOptions({ options: { ...options, scope: 'other' }, manifest }).scope, 'other');
  });

  test('keeps a project applied without an owner without one', () => {
    const manifest = { parameters: { ...recorded, owner: null }, modules: [] };
    assert.equal(updateOptions({ options, manifest }).owner, null);
  });

  test('a manifest from before the parameters needs them given, and dates from when it was applied', () => {
    const legacy = { modules: ['llm'], appliedAt: '2026-12-13' };
    assert.match(updateOptions({ options, manifest: legacy }).error ?? '', /does not record --owner, --name, --scope/);
    const given = updateOptions({ options: { ...options, owner: 'octocat', name: 'app', scope: 'app' }, manifest: legacy });
    assert.equal(given.date, '2026-12-13');
    assert.deepEqual(given.modules, ['llm']);
  });

  test('refuses a target without a manifest', () => {
    assert.match(updateOptions({ options, manifest: null }).error ?? '', /--update needs the \.boilerplate\.json/);
  });

  test('carries the recorded declined modules over, and the given ones replace them', () => {
    const manifest = { parameters: recorded, modules: [], declinedModules: ['market-check'] };
    assert.deepEqual(updateOptions({ options, manifest }).declined, ['market-check']);
    assert.deepEqual(updateOptions({ options: { ...options, declined: [] }, manifest }).declined, []);
  });
});

describe('manifest text', () => {
  test('sorts the files by path, by code unit, and keeps the other keys as given', () => {
    const manifest = { version: '1', modules: ['llm'], files: { 'b/c.md': 'h1', 'a.md': 'h2', '.env': 'h3', 'B.md': 'h4' } };
    const text = manifestText(manifest);

    assert.ok(text.endsWith('}\n'));
    const parsed = JSON.parse(text);
    assert.deepEqual(Object.keys(parsed), ['version', 'modules', 'files']);
    assert.deepEqual(Object.keys(parsed.files), ['.env', 'B.md', 'a.md', 'b/c.md']);
    assert.deepEqual(parsed.files, manifest.files);
  });

  test('the same hashes gathered in another order give the same text', () => {
    const files = { 'AGENTS.md': 'h1', '.gitignore': 'h2', 'package.json': 'h3' };
    const reversed = Object.fromEntries(Object.entries(files).reverse());
    assert.equal(manifestText({ version: '1', files }), manifestText({ version: '1', files: reversed }));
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

  test('records the parameters, and the commit of a clean clone of the boilerplate', () => {
    const root = join(sandbox, 'clean-clone');
    const script = copyBoilerplate({ into: root });
    const commit = commitAll({ root, message: 'boilerplate' });
    const target = join(sandbox, 'recorded-app');

    const run = (into) => spawnSync(process.execPath, [script, '--target', into, '--owner', 'octocat', '--scope', 'acme'], { encoding: 'utf8' });
    assert.equal(run(target).status, 0);

    const manifest = readManifest(target);
    assert.equal(manifest.commit, commit);
    assert.deepEqual(manifest.parameters, { owner: 'octocat', name: 'recorded-app', scope: 'acme', date: manifest.appliedAt });

    // A change in what it copies makes the commit a lie: none is recorded
    writeFileSync(join(root, 'core', 'AGENTS.md'), PROJECT);
    run(join(sandbox, 'dirty-clone-app'));
    assert.equal(readManifest(join(sandbox, 'dirty-clone-app')).commit, undefined);
  });

  test('records no commit for a copy inside another repository', () => {
    const outer = join(sandbox, 'outer-repo');
    const script = copyBoilerplate({ into: join(outer, 'vendor', 'boilerplate') });
    commitAll({ root: outer, message: 'project' });
    const target = join(sandbox, 'vendored-app');
    assert.equal(spawnSync(process.execPath, [script, '--target', target], { encoding: 'utf8' }).status, 0);
    assert.equal(readManifest(target).commit, undefined);
  });

  test('leaves out what the git of its clone ignores, and still copies a new file it does not', () => {
    const root = join(sandbox, 'clone-with-ignored');
    const script = copyBoilerplate({ into: root });
    writeFileSync(join(root, '.gitignore'), '.DS_Store\n');
    const commit = commitAll({ root, message: 'boilerplate' });
    writeFileSync(join(root, 'core', '.DS_Store'), 'finder');
    const run = (into) => spawnSync(process.execPath, [script, '--target', into, '--owner', 'octocat'], { encoding: 'utf8' });

    const target = join(sandbox, 'ignored-app');
    assert.equal(run(target).status, 0);
    assert.ok(!existsSync(join(target, '.DS_Store')));
    const manifest = readManifest(target);
    assert.equal(manifest.files['.DS_Store'], undefined);
    assert.equal(manifest.commit, commit, 'what is ignored does not change what the commit copies');

    // A file not committed yet but not ignored is part of what is being applied
    writeFileSync(join(root, 'core', 'NEW.md'), PROJECT);
    const withNew = join(sandbox, 'untracked-app');
    assert.equal(run(withNew).status, 0);
    assert.equal(readFileSync(join(withNew, 'NEW.md'), 'utf8'), PROJECT);
  });

  describe('--update', () => {
    test('reuses the recorded parameters, creates and overwrites what only the template changed, and touches nothing the project changed', () => {
      const target = join(sandbox, 'update-app');
      apply(['--target', target, '--owner', 'octocat', '--scope', 'acme', '--date', '2026-12-13']);
      const manifest = readManifest(target);
      // AGENTS.md still has what was applied, and the template changed since
      writeFileSync(join(target, 'AGENTS.md'), APPLIED);
      manifest.files['AGENTS.md'] = sha256(APPLIED);
      // SECURITY.md changed in the project only, CLAUDE.md in both
      writeFileSync(join(target, 'SECURITY.md'), PROJECT);
      writeFileSync(join(target, 'CLAUDE.md'), PROJECT);
      manifest.files['CLAUDE.md'] = sha256(APPLIED);
      // A file the boilerplate added since
      rmSync(join(target, '.sdd/MAP.md'));
      delete manifest.files['.sdd/MAP.md'];
      writeManifest(target, manifest);

      const result = apply(['--target', target, '--update']);

      assert.equal(result.status, 0, result.stderr);
      assert.equal(readFileSync(join(target, 'AGENTS.md'), 'utf8'), readCore('AGENTS.md').replaceAll('{{PROJECT_NAME}}', 'update-app'));
      assert.equal(readFileSync(join(target, 'SECURITY.md'), 'utf8'), PROJECT);
      assert.equal(readFileSync(join(target, 'CLAUDE.md'), 'utf8'), PROJECT);
      assert.ok(existsSync(join(target, '.sdd/MAP.md')));
      assert.match(readFileSync(join(target, 'package.json'), 'utf8'), /"@acme\/eslint-config"/);
      assert.ok(existsSync(join(target, '.sdd/DECISIONS/ADR-2026-12-13-adocao-do-boilerplate.md')), 'the first date');
      assert.match(result.stdout, /Overwrote the files changed only in the template[^\n]*\n {2}AGENTS\.md\n/);
      assert.match(result.stdout, /merge them with update\.mjs\):\n {2}CLAUDE\.md\n/);
      assert.match(result.stdout, /^Created 1 files; \d+ already existed and were left untouched\.$/m);
      const { files, parameters } = readManifest(target);
      assert.equal(files['AGENTS.md'], sha256(readFileSync(join(target, 'AGENTS.md'))), 'up to date');
      assert.equal(files['CLAUDE.md'], sha256(APPLIED), 'still the applied one, until it is merged');
      assert.equal(parameters.scope, 'acme');
    });

    test('lists nothing to add by hand: a file changed in both goes through the merge, one changed in the project has the module lines', () => {
      const target = join(sandbox, 'update-by-hand-app');
      apply(['--target', target, '--owner', 'octocat', '--modules', 'llm,web,playwright']);
      const manifest = readManifest(target);
      // The project filled the llm rows of its tables and added an owner line: changed in the project only
      for (const path of ['.sdd/NON-FUNCTIONAL-REQUIREMENTS.md', GATE_FILE]) {
        writeFileSync(join(target, path), `${readFileSync(join(target, path), 'utf8')}\n${PROJECT}\n`);
      }
      // Changed in both: the merge brings the module lines the template has
      for (const path of ['.sdd/MAP.md', 'eslint.config.mjs', '.github/workflows/ci.yml']) {
        writeFileSync(join(target, path), PROJECT);
        manifest.files[path] = sha256(APPLIED);
      }
      writeManifest(target, manifest);

      // A new apply over the same project still lists each of them
      const fresh = apply(['--target', target, '--owner', 'octocat', '--modules', 'llm,web,playwright', '--dry-run']);
      for (const file of ['NON-FUNCTIONAL-REQUIREMENTS.md', 'CODEOWNERS', 'MAP.md', 'eslint.config.mjs', 'ci.yml']) {
        assert.match(fresh.stdout, new RegExp(`${file.replaceAll('.', '\\.')} already existed: add`), file);
      }

      const result = apply(['--target', target, '--update']);

      assert.equal(result.status, 0, result.stderr);
      assert.doesNotMatch(result.stdout, /already existed: add|by hand/);
      assert.match(result.stdout, /merge them with update\.mjs\):\n {2}\.github\/workflows\/ci\.yml\n {2}\.sdd\/MAP\.md\n {2}eslint\.config\.mjs\n/);
      assert.match(result.stdout, /which brings the module lines too/);
    });

    test('an update that changes no file leaves the manifest as it was, whatever order its files were in', () => {
      const target = join(sandbox, 'update-same-app');
      apply(['--target', target, '--owner', 'octocat', '--modules', 'llm', '--date', '2026-12-13']);
      const path = join(target, MANIFEST_FILE);
      const applied = readFileSync(path, 'utf8');
      assert.equal(applied, manifestText(JSON.parse(applied)), 'an apply writes the files sorted');
      // As update.mjs accept left it before: a file recorded after the rest, at the end
      const manifest = JSON.parse(applied);
      const { 'AGENTS.md': agents, ...rest } = manifest.files;
      writeManifest(target, { ...manifest, files: { ...rest, 'AGENTS.md': agents } });

      const result = apply(['--target', target, '--update']);

      assert.equal(result.status, 0, result.stderr);
      assert.equal(readFileSync(path, 'utf8'), applied);
    });

    test('adds the given modules to the recorded ones', () => {
      const target = join(sandbox, 'update-modules-app');
      apply(['--target', target, '--owner', 'octocat', '--modules', 'llm']);
      const result = apply(['--target', target, '--update', '--modules', 'market-check']);

      assert.equal(result.status, 0, result.stderr);
      assert.deepEqual(readManifest(target).modules, ['llm', 'market-check']);
      assert.ok(existsSync(join(target, '.claude/skills/market-check/SKILL.md')));
    });

    test('records the declined modules, keeps them on the next update and drops one once it is chosen', () => {
      const target = join(sandbox, 'update-declined-app');
      apply(['--target', target, '--owner', 'octocat', '--modules', 'llm']);
      assert.equal(readManifest(target).declinedModules, undefined, 'none declined, no key');

      apply(['--target', target, '--update', '--declined', 'market-check,web']);
      assert.deepEqual(readManifest(target).declinedModules, ['market-check', 'web']);

      apply(['--target', target, '--update']);
      assert.deepEqual(readManifest(target).declinedModules, ['market-check', 'web'], 'carried over');

      apply(['--target', target, '--update', '--modules', 'web']);
      assert.deepEqual(readManifest(target).declinedModules, ['market-check'], 'web applied, no longer declined');

      apply(['--target', target, '--update', '--declined', '']);
      assert.equal(readManifest(target).declinedModules, undefined, 'cleared');
    });

    test('writes nothing on a dry run', () => {
      const target = join(sandbox, 'update-dry-app');
      apply(['--target', target, '--owner', 'octocat']);
      writeFileSync(join(target, 'AGENTS.md'), APPLIED);
      const manifest = readManifest(target);
      manifest.files['AGENTS.md'] = sha256(APPLIED);
      writeManifest(target, manifest);

      const result = apply(['--target', target, '--update', '--dry-run']);

      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /Would overwrite[^\n]*\n {2}AGENTS\.md\n/);
      assert.equal(readFileSync(join(target, 'AGENTS.md'), 'utf8'), APPLIED);
    });

    test('refuses a target that was never applied, and one whose manifest lacks the parameters', () => {
      assert.match(apply(['--target', join(sandbox, 'never-applied'), '--update']).stderr, /--update needs/);
      const target = join(sandbox, 'legacy-update-app');
      apply(['--target', target, '--owner', 'octocat']);
      const { parameters, ...legacy } = readManifest(target);
      writeManifest(target, legacy);
      const result = apply(['--target', target, '--update']);
      assert.equal(result.status, 1);
      assert.match(result.stderr, /does not record --owner, --name, --scope/);
      assert.equal(apply(['--target', target, '--update', '--owner', 'octocat', '--name', 'legacy-update-app', '--scope', parameters.scope]).status, 0);
    });
  });

  test('adds a module and its rows to the core tables', () => {
    const target = join(sandbox, 'llm-app');
    const result = apply(['--target', target, '--owner', 'octocat', '--modules', 'llm']);

    assert.equal(result.status, 0, result.stderr);
    assert.ok(existsSync(join(target, '.sdd/knowledge/contexts/llm.md')));
    assert.match(readFileSync(join(target, '.sdd/knowledge/README.md'), 'utf8'), /\|\n\| \[`contexts\/llm\.md`\]/);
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
      GATE_FILE,
      '.sdd/EXECUTION-CONTRACT.md',
      '.sdd/REVIEW-CONTRACT.md',
    ]) {
      assert.doesNotMatch(readFileSync(join(target, file), 'utf8'), /MODULE_/, file);
    }
  });

  test('a module without CI leaves the workflow as the core alone has it', () => {
    const target = join(sandbox, 'llm-ci-app');
    apply(['--target', target, '--owner', 'octocat', '--modules', 'llm']);
    assert.equal(
      readFileSync(join(target, '.github/workflows/ci.yml'), 'utf8'),
      readCore('.github/workflows/ci.yml').replace(/\{\{MODULE_CI_[A-Z]+\}\}/g, ''),
    );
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
    // axe-core is in the core's policy; @axe-core/playwright is the app's, which records its own
    assert.equal(readFileSync(join(target, LICENSE_POLICY), 'utf8'), readCore(LICENSE_POLICY));
    assert.doesNotMatch(readFileSync(join(target, '.github/CODEOWNERS'), 'utf8'), /browser-a11y/);
    assert.ok(!existsSync(join(target, 'packages/browser-a11y')));
  });

  test('the seo module adds its context, playbook, targets and ADR template through rows only', () => {
    const target = join(sandbox, 'seo-app');
    const result = apply(['--target', target, '--owner', 'octocat', '--modules', 'web,seo']);

    assert.equal(result.status, 0, result.stderr);
    const read = (file) => readFileSync(join(target, '.sdd', file), 'utf8');
    for (const file of [
      'knowledge/contexts/seo.md',
      'knowledge/playbooks/lancamento-de-site.md',
      'DECISIONS/robos-de-ia-template.md',
    ]) {
      assert.ok(existsSync(join(target, '.sdd', file)), file);
    }
    assert.match(read('knowledge/README.md'), /\n\| \[`contexts\/seo\.md`\]\(contexts\/seo\.md\) \|/);
    assert.match(read('knowledge/playbooks/README.md'), /\n\| \[`lancamento-de-site\.md`\]\(lancamento-de-site\.md\) \|/);
    assert.match(read('NON-FUNCTIONAL-REQUIREMENTS.md'), /\n\| Core Web Vitals [^\n]*LCP ≤ 2,5 s; INP ≤ 200 ms; CLS ≤ 0,1/);
    assert.match(read('MAP.md'), /\]\(DECISIONS\/robos-de-ia-template\.md\)/);
  });

  describe('the audit module', () => {
    const AUDIT_FILES = [
      '.claude/skills/auditar/SKILL.md',
      '.claude/agents/auditor-padroes.md',
      '.claude/hooks/readonly-bash.mjs',
      '.claude/hooks/readonly-bash.rules.mjs',
      '.claude/hooks/readonly-bash.constants.mjs',
    ];
    const LOOKUP_ROW = /\]\(\.\.\/\.claude\/skills\/auditar\/SKILL\.md\)/;

    test('adds the skill, the agent and the hook, found from the map, with no gate of its own', () => {
      const target = join(sandbox, 'audit-app');
      const result = apply(['--target', target, '--owner', 'octocat', '--modules', 'audit']);

      assert.equal(result.status, 0, result.stderr);
      for (const file of AUDIT_FILES) assert.ok(existsSync(join(target, file)), file);
      assert.match(readFileSync(join(target, '.sdd/MAP.md'), 'utf8'), LOOKUP_ROW);
      // The core's /.claude/ line already covers the three pieces
      assert.match(readFileSync(join(target, GATE_FILE), 'utf8'), /\n\/\.claude\/ +@octocat\n/);
    });

    test('leaves none of its files, nor a link to them, in a project without it', () => {
      const target = join(sandbox, 'no-audit-app');
      apply(['--target', target, '--owner', 'octocat']);

      for (const file of AUDIT_FILES) assert.ok(!existsSync(join(target, file)), file);
      assert.doesNotMatch(readFileSync(join(target, '.sdd/MAP.md'), 'utf8'), LOOKUP_ROW);
    });

    // /next may only call a skill the model is free to invoke
    test('the skill can be called by /next', () => {
      const skill = readFileSync(join(dirname(APPLY), 'modules/audit/files/.claude/skills/auditar/SKILL.md'), 'utf8');
      assert.doesNotMatch(skill, /disable-model-invocation/);
    });
  });

  test('without a module that declares gates, CODEOWNERS stays as the core has it', () => {
    const target = join(sandbox, 'llm-gates-app');
    apply(['--target', target, '--owner', 'octocat', '--modules', 'llm']);
    assert.match(
      readFileSync(join(target, GATE_FILE), 'utf8'),
      /\n\/packages\/eslint-config\/ {5}@octocat\n\/pnpm-workspace\.yaml {9}@octocat\n$/,
    );
  });

  describe('with a module that declares gates', () => {
    test('owns each gate in CODEOWNERS, the one list the contracts point to', () => {
      const target = join(sandbox, 'web-app');
      const result = apply(['--target', target, '--owner', 'octocat', '--modules', 'web']);

      assert.equal(result.status, 0, result.stderr);
      assert.match(
        readFileSync(join(target, GATE_FILE), 'utf8'),
        /\n\/pnpm-workspace\.yaml {9}@octocat\n\/packages\/web-lint\/ {10}@octocat\n\/packages\/security-headers\/ {2}@octocat\n$/,
      );
      for (const contract of ['.sdd/EXECUTION-CONTRACT.md', '.sdd/REVIEW-CONTRACT.md']) {
        const text = readFileSync(join(target, contract), 'utf8');
        assert.match(text, /\.github\/CODEOWNERS/, contract);
        assert.doesNotMatch(text, /web-lint/, contract);
      }
    });

    test('prints the gates to add by hand when CODEOWNERS already existed, and leaves it as it was', () => {
      const target = join(sandbox, 'later-web-app');
      apply(['--target', target, '--owner', 'octocat']);
      const original = readFileSync(join(target, GATE_FILE), 'utf8');

      const result = apply(['--target', target, '--owner', 'octocat', '--modules', 'web']);

      assert.equal(result.status, 0, result.stderr);
      assert.equal(readFileSync(join(target, GATE_FILE), 'utf8'), original);
      assert.match(
        result.stdout,
        /\.github\/CODEOWNERS already existed: add these lines[^\n]*\n {2}\/packages\/web-lint\/ +@octocat\n {2}\/packages\/security-headers\/ +@octocat\n/,
      );
      assert.doesNotMatch(result.stdout, /list of gates/);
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

  // The real modules prove the lint and CI fields (#132): web brings lint, playwright brings CI
  describe('with a module that brings lint', () => {
    test('imports the module lint and pushes its block after codeStandards()', () => {
      const target = join(sandbox, 'lint-app');
      const result = apply(['--target', target, '--owner', 'octocat', '--modules', 'web']);

      assert.equal(result.status, 0, result.stderr);
      assert.match(
        readFileSync(join(target, 'eslint.config.mjs'), 'utf8'),
        /eslint-config';\nimport \{ webStandards \} from '\.\/packages\/web-lint\/index\.mjs';\n\nconst config = codeStandards\(\{ rootDir: import\.meta\.dirname \}\);\nconfig\.push\(\.\.\.webStandards\(\{ rootDir: import\.meta\.dirname \}\)\);\n\nexport default config;\n$/,
      );
    });

    test('prints the lint to add by hand when the lint config already existed, and leaves it as it was', () => {
      const target = join(sandbox, 'later-lint-app');
      apply(['--target', target, '--owner', 'octocat']);
      const original = readFileSync(join(target, 'eslint.config.mjs'), 'utf8');

      const result = apply(['--target', target, '--owner', 'octocat', '--modules', 'web']);

      assert.equal(result.status, 0, result.stderr);
      assert.equal(readFileSync(join(target, 'eslint.config.mjs'), 'utf8'), original);
      assert.match(
        result.stdout,
        /eslint\.config\.mjs already existed: add the module lint by hand:\nWith the other imports:\n {2}import \{ webStandards \} from '\.\/packages\/web-lint\/index\.mjs';\nIn the list of configs the file exports[^\n]*\n {2}\.\.\.webStandards\(\{ rootDir: import\.meta\.dirname \}\),\n/,
      );
    });
  });

  test('prints the CI to add by hand to a project applied before, and leaves the workflow as it was', () => {
    const target = join(sandbox, 'later-ci-app');
    apply(['--target', target, '--owner', 'octocat']);
    const workflow = readFileSync(join(target, '.github/workflows/ci.yml'), 'utf8');

    const result = apply(['--target', target, '--owner', 'octocat', '--modules', 'playwright']);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(join(target, '.github/workflows/ci.yml'), 'utf8'), workflow);
    assert.match(
      result.stdout,
      /ci\.yml already existed: add the module CI by hand[^\n]*\nUnder the outputs of the job detect:\n {6}playwright: [^\n]*\nIn the run of the step detect[^\n]*\n {12}echo "playwright=[^\n]*\nUnder jobs, before the job ci-ok:\n\n {2}playwright:\n[\s\S]*\nIn the needs of the job ci-ok:\n {6}- playwright\n/,
    );
  });

  test('refuses a module.json that still brings license exceptions, and writes nothing', () => {
    const script = copyBoilerplate({ into: join(sandbox, 'boilerplate') });
    const legacy = join(dirname(script), 'modules', 'legacy');
    mkdirSync(join(legacy, 'files'), { recursive: true });
    writeFileSync(join(legacy, 'files', 'legacy.md'), 'legacy\n');
    writeFileSync(
      join(legacy, 'module.json'),
      JSON.stringify({ licenseExceptions: [{ package: 'p', reason: 'r' }] }),
    );
    const target = join(sandbox, 'legacy-app');

    const result = spawnSync(process.execPath, [script, '--target', target, '--modules', 'legacy'], {
      encoding: 'utf8',
    });

    assert.equal(result.status, 1);
    assert.match(result.stderr, /^Module "legacy" has "licenseExceptions", which the installer no longer takes/);
    assert.equal(existsSync(target), false);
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

// A project records its own license exceptions; the template starts every project with the ones its
// own test tooling needs (lightningcss, via vitest, #119) and axe-core, which the web module's lint
// and the playwright module's browser tests bring (#132)
describe('what the core ships', () => {
  test('the license policy excepts only lightningcss, its platform binaries and axe-core', () => {
    for (const exception of JSON.parse(readCore(LICENSE_POLICY)).exceptions) {
      assert.match(exception.package, /^(lightningcss(-[a-z0-9]+)*|axe-core)$/);
    }
  });

  // An issue of this repository, cited as (#123), reads as an issue of the project that got the file
  test('no copied file cites an issue number', () => {
    const root = dirname(APPLY);
    const modules = readdirSync(join(root, 'modules'), { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && existsSync(join(root, 'modules', entry.name, 'files')))
      .map((entry) => join('modules', entry.name, 'files'));
    const citing = ['core', ...modules].flatMap((source) =>
      readdirSync(join(root, source), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name))
        .filter((path) => /\(#\d+\)/.test(readFileSync(path, 'utf8')))
        .map((path) => path.slice(root.length + 1)),
    );
    assert.deepEqual(citing, []);
  });
});
