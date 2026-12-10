import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  collectModuleRows,
  destinationPath,
  fillPlaceholders,
  parseArguments,
  placeholderValues,
  resolveSettings,
  rowsToAddByHand,
} from './apply.rules.mjs';

const APPLY = join(dirname(fileURLToPath(import.meta.url)), 'apply.mjs');

const apply = (args) => spawnSync(process.execPath, [APPLY, ...args], { encoding: 'utf8' });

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
      availableModules: ['web-next'],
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
      MODULE_LIMIT_ROWS: [],
      MODULE_COST_ROWS: [],
      MODULE_RETENTION_ROWS: [],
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
      moduleRows: { MODULE_CONTEXT_ROWS: ['| a |', '| b |'], MODULE_PACKAGE_ROWS: [] },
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

  test('never overwrites an existing file and lists it', () => {
    const target = join(sandbox, 'existing-app');
    mkdirSync(target);
    writeFileSync(join(target, 'AGENTS.md'), 'mine');

    const result = apply(['--target', target, '--owner', 'octocat']);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(join(target, 'AGENTS.md'), 'utf8'), 'mine');
    assert.match(result.stdout, /AGENTS\.md/);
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

  test('leaves no row placeholder behind without modules', () => {
    const target = join(sandbox, 'plain-app');
    apply(['--target', target, '--owner', 'octocat']);
    for (const file of ['.sdd/knowledge/README.md', '.sdd/MAP.md', '.sdd/NON-FUNCTIONAL-REQUIREMENTS.md']) {
      assert.doesNotMatch(readFileSync(join(target, file), 'utf8'), /MODULE_/, file);
    }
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
