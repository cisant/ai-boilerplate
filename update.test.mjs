import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';

import { FILE_STATES, MANIFEST_FILE } from './apply.constants.mjs';
import { manifestText } from './apply.rules.mjs';
import { MERGE_ACTIONS } from './update.constants.mjs';
import {
  followRenames,
  isInsideProject,
  matchesRecord,
  mergeAction,
  parseRenames,
  parseUpdateArguments,
  projectPath,
  renamedPaths,
  searchUntil,
  splitRemoved,
} from './update.rules.mjs';
import { commitAll, copyBoilerplate } from './scripts/boilerplate-copy.mjs';

const sha256 = (content) => createHash('sha256').update(content).digest('hex');

describe('update rules', () => {
  test('parses the command, the options and the paths to accept', () => {
    assert.deepEqual(parseUpdateArguments(['accept', '--target', 'p', '--out', 'o', 'AGENTS.md']), {
      command: 'accept',
      options: { target: 'p', out: 'o', modules: [] },
      paths: ['AGENTS.md'],
    });
    assert.match(parseUpdateArguments(['merge']).error ?? '', /Unknown command "merge"/);
    assert.match(parseUpdateArguments(['plan', '--target', 'p']).error ?? '', /Missing --target or --out/);
    assert.match(parseUpdateArguments(['plan', '--target', 'p', '--out', 'o', 'x']).error ?? '', /plan takes no paths/);
    assert.match(parseUpdateArguments(['accept', '--target', 'p', '--out', 'o']).error ?? '', /accept needs the paths/);
  });

  test('searches the commits up to the end of the day after the one it was applied', () => {
    assert.equal(searchUntil('2026-12-13'), '2026-12-15T00:00:00.000Z');
  });

  test('a render matches when every recorded file it renders has the recorded hash', () => {
    const recorded = { a: '1', b: '2', '.DS_Store': '9' };
    assert.equal(matchesRecord({ recorded, rendered: { a: '1', b: '2', c: '3' } }), true);
    assert.equal(matchesRecord({ recorded, rendered: { a: '1', b: 'x' } }), false);
    assert.equal(matchesRecord({ recorded: {}, rendered: { a: '1' } }), false);
    assert.equal(matchesRecord({ recorded, rendered: {} }), false, 'a render that failed');
  });

  test('merges a file both sides changed on the applied base, or on a presumed one when none was recorded', () => {
    const { bothChanged, projectChanged } = FILE_STATES;
    assert.equal(mergeAction({ state: bothChanged, baseHash: 'h', appliedHash: 'h' }), MERGE_ACTIONS.merge);
    assert.equal(mergeAction({ state: bothChanged, baseHash: 'x', appliedHash: 'h' }), MERGE_ACTIONS.byHand);
    assert.equal(mergeAction({ state: bothChanged, baseHash: undefined, appliedHash: 'h' }), MERGE_ACTIONS.byHand);
    assert.equal(mergeAction({ state: bothChanged, baseHash: 'x', appliedHash: undefined }), MERGE_ACTIONS.presumedMerge);
    assert.equal(mergeAction({ state: bothChanged, baseHash: undefined, appliedHash: undefined }), MERGE_ACTIONS.byHand);
    assert.equal(mergeAction({ state: projectChanged, baseHash: 'h', appliedHash: 'h' }), null);
  });

  test('lists a file the template no longer renders under the unchosen module that brings it now', () => {
    const moduleFiles = { 'code-style': ['.githooks/commit-msg', 'scripts/check-coverage.mjs'], web: ['apps/web/x.ts'] };
    const renamed = new Map();
    assert.deepEqual(splitRemoved({ removed: ['.githooks/commit-msg', '.sdd/local/README.md'], moduleFiles, renamed }), {
      removed: ['.sdd/local/README.md'],
      moved: { 'code-style': ['.githooks/commit-msg'] },
    });
    assert.deepEqual(splitRemoved({ removed: ['a'], moduleFiles: {}, renamed }), { removed: ['a'], moved: {} });
  });

  test('lists a renamed file under the module its new path is in, and shows the new path in either list', () => {
    const moduleFiles = { 'code-style': ['packages/style-lint/selectors.mjs'] };
    const renamed = new Map([
      ['packages/eslint-config/selectors.mjs', 'packages/style-lint/selectors.mjs'],
      ['docs/old.md', 'docs/new.md'],
    ]);
    assert.deepEqual(
      splitRemoved({ removed: ['packages/eslint-config/selectors.mjs', 'docs/old.md', 'gone.md'], moduleFiles, renamed }),
      {
        removed: ['docs/old.md → docs/new.md', 'gone.md'],
        moved: { 'code-style': ['packages/eslint-config/selectors.mjs → packages/style-lint/selectors.mjs'] },
      },
    );
  });

  test('reads the renames git lists, as paths in the project', () => {
    // Two commits, the second starting after the empty --format= line
    const output = [
      'R100',
      'core/packages/eslint-config/selectors.mjs',
      'modules/code-style/files/packages/style-lint/selectors.mjs',
      'R087',
      'core/gitignore',
      'core/.sdd/ADR-{{DATE}}.md',
      '',
      '\nR100',
      'core/.githooks/commit-msg',
      'modules/code-style/files/.githooks/commit-msg',
      'R100',
      'apply.mjs',
      'core/scripts/apply.mjs',
      '',
    ].join('\0');
    const renames = parseRenames(output);
    assert.equal(renames.length, 4);
    assert.deepEqual(renames[0], {
      from: 'core/packages/eslint-config/selectors.mjs',
      to: 'modules/code-style/files/packages/style-lint/selectors.mjs',
    });
    assert.deepEqual(renames[2], { from: 'core/.githooks/commit-msg', to: 'modules/code-style/files/.githooks/commit-msg' });
    assert.equal(projectPath({ sourcePath: 'modules/web/files/packages/web-lint/index.mjs', values: {} }), 'packages/web-lint/index.mjs');
    assert.equal(projectPath({ sourcePath: 'update.mjs', values: {} }), null);
    assert.deepEqual(
      renamedPaths({ renames, values: { DATE: '2026-12-13' } }),
      new Map([
        ['packages/eslint-config/selectors.mjs', 'packages/style-lint/selectors.mjs'],
        ['.gitignore', '.sdd/ADR-2026-12-13.md'],
      ]),
      'the same path in the project, and a file the installer does not write, need no entry',
    );
    assert.deepEqual(parseRenames(''), []);
  });

  test('joins the renames of one commit after another into one per file', () => {
    const renames = [
      { from: 'core/a.mjs', to: 'core/b.mjs' },
      { from: 'core/x.md', to: 'core/y.md' },
      { from: 'core/b.mjs', to: 'modules/m/files/c.mjs' },
    ];
    assert.deepEqual(followRenames(renames), [
      { from: 'core/a.mjs', to: 'modules/m/files/c.mjs' },
      { from: 'core/x.md', to: 'core/y.md' },
    ]);
    assert.deepEqual(followRenames([]), []);
  });

  test('accepts only paths inside the project', () => {
    assert.equal(isInsideProject('.sdd/MAP.md'), true);
    for (const path of ['', '/etc/passwd', '../outside', 'a/../../b']) assert.equal(isInsideProject(path), false, path);
  });
});

describe('update.mjs', () => {
  let sandbox;
  let root;
  let applied;
  let target;
  let out;

  const run = (script, args) => spawnSync(process.execPath, [join(root, script), ...args], { encoding: 'utf8' });
  const plan = (args = []) => run('update.mjs', ['plan', '--target', target, '--out', out, ...args]);
  const readManifest = () => JSON.parse(readFileSync(join(target, MANIFEST_FILE), 'utf8'));
  const writeManifest = (manifest) => writeFileSync(join(target, MANIFEST_FILE), `${JSON.stringify(manifest, null, 2)}\n`);
  const replaceIn = (path, from, to) => writeFileSync(path, readFileSync(path, 'utf8').replace(from, to));

  // The boilerplate at a first commit is applied; then the project and the boilerplate both change
  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'update-'));
    root = join(sandbox, 'boilerplate');
    copyBoilerplate({ into: root });
    applied = commitAll({ root, message: 'applied' });
    target = join(sandbox, 'app');
    out = join(sandbox, 'out');
    const result = run('apply.mjs', ['--target', target, '--owner', 'octocat', '--scope', 'acme', '--modules', 'llm']);
    assert.equal(result.status, 0, result.stderr);

    // AGENTS.md: the project edits the top, the boilerplate the bottom
    replaceIn(join(target, 'AGENTS.md'), '# AGENTS.md', '# AGENTS.md do projeto');
    appendFileSync(join(root, 'core', 'AGENTS.md'), '\nLinha nova do boilerplate.\n');
    // SECURITY.md: both edit the same line
    replaceIn(join(target, 'SECURITY.md'), /^# .*$/m, '# Segurança do projeto');
    replaceIn(join(root, 'core', 'SECURITY.md'), /^# .*$/m, '# Segurança do boilerplate');
    // .editorconfig: only the project; .sdd/local/README.md: the boilerplate drops it
    appendFileSync(join(target, '.editorconfig'), '\n# do projeto\n');
    rmSync(join(root, 'core', '.sdd', 'local', 'README.md'));
    // .githooks/pre-push: the boilerplate moves it to a module the project does not have
    renameSync(join(root, 'core', '.githooks', 'pre-push'), join(root, 'modules', 'code-style', 'files', '.githooks', 'pre-push'));
    // restricted-apis.mjs: the boilerplate moves it to that module under another path
    renameSync(
      join(root, 'core', 'packages', 'eslint-config', 'restricted-apis.mjs'),
      join(root, 'modules', 'code-style', 'files', 'packages', 'style-lint', 'restricted-apis.mjs'),
    );
    // .sdd/README.md: both edit apart, and the manifest has no hash for it, as for a file the
    // project had before applying
    replaceIn(join(target, '.sdd', 'README.md'), /^# .*$/m, '# Como trabalhamos');
    appendFileSync(join(root, 'core', '.sdd', 'README.md'), '\nLinha nova do boilerplate.\n');
    const manifest = readManifest();
    assert.ok(manifest.files['.sdd/README.md']);
    delete manifest.files['.sdd/README.md'];
    writeManifest(manifest);
    // NOTES.md: new in the boilerplate, and the project already has its own, so the base has none
    writeFileSync(join(root, 'core', 'NOTES.md'), 'Notas do boilerplate.\n');
    writeFileSync(join(target, 'NOTES.md'), 'Notas do projeto.\n');
    commitAll({ root, message: 'later' });
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  test('plans from the recorded commit: merges each file both sides changed, and lists the rest', () => {
    const result = plan();

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, new RegExp(`^Base: ${applied} \\(recorded`));
    assert.match(result.stdout, /Merged without conflicts[^\n]*\n {2}AGENTS\.md\n/);
    assert.match(result.stdout, /Merged with conflicts[^\n]*\n {2}SECURITY\.md\n/);
    assert.match(result.stdout, /Changed only in the project[^\n]*\n(?: {2}[^\n]+\n)* {2}\.editorconfig\n/);
    const movedSection = /Now only in the module code-style[^\n]*\n((?: {2}[^\n]+\n)+)/.exec(result.stdout)?.[1] ?? '';
    assert.deepEqual(movedSection.trimEnd().split('\n').map((line) => line.trim()).sort(), [
      '.githooks/pre-push',
      'packages/eslint-config/restricted-apis.mjs → packages/style-lint/restricted-apis.mjs',
    ]);
    assert.match(result.stdout, /No longer in the boilerplate[^\n]*\n {2}\.sdd\/local\/README\.md\n(?! )/);
    const merged = readFileSync(join(out, 'merged', 'AGENTS.md'), 'utf8');
    assert.match(merged, /^# AGENTS\.md do projeto\n/);
    assert.match(merged, /Linha nova do boilerplate\.\n$/);
    assert.match(readFileSync(join(out, 'merged', 'SECURITY.md'), 'utf8'), /<<<<<<< project\n# Segurança do projeto\n/);
    assert.equal(existsSync(join(out, '.sources')), false, 'the unpacked commit is removed');

    const withModule = plan(['--modules', 'code-style']);
    assert.equal(withModule.status, 0, withModule.stderr);
    assert.doesNotMatch(withModule.stdout, /Now only in the module|\.githooks\/pre-push/, 'the chosen module renders it');
    assert.match(
      withModule.stdout,
      /No longer in the boilerplate[^\n]*\n(?: {2}[^\n]+\n)* {2}packages\/eslint-config\/restricted-apis\.mjs → packages\/style-lint\/restricted-apis\.mjs\n/,
      'the chosen module renders the new path, and the old one is left to the dev',
    );
  });

  test('accepts an approved merge, recording it as up to date, and refuses one with conflicts left', () => {
    plan();
    const before = readManifest();
    const refused = run('update.mjs', ['accept', '--target', target, '--out', out, 'AGENTS.md', 'SECURITY.md']);
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /"SECURITY\.md" still has conflict markers/);
    assert.match(readFileSync(join(target, 'AGENTS.md'), 'utf8'), /^# AGENTS\.md do projeto\n(?![\s\S]*Linha nova)/, 'nothing written');

    const result = run('update.mjs', ['accept', '--target', target, '--out', out, 'AGENTS.md']);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(join(target, 'AGENTS.md'), 'utf8'), readFileSync(join(out, 'merged', 'AGENTS.md'), 'utf8'));
    const { files } = readManifest();
    assert.equal(files['AGENTS.md'], sha256(readFileSync(join(out, 'template', 'AGENTS.md'))));
    assert.equal(files['SECURITY.md'], before.files['SECURITY.md']);
    assert.match(run('update.mjs', ['accept', '--target', target, '--out', out, '../x']).stderr, /not a path inside/);
  });

  test('finds the commit by the hashes in a manifest without one, and says so when none matches', () => {
    plan();
    const { commit, parameters, ...legacy } = readManifest();
    // As it was before the merge of the previous test was accepted
    legacy.files['AGENTS.md'] = sha256(readFileSync(join(out, 'base', 'AGENTS.md')));
    writeManifest(legacy);
    const given = ['--owner', 'octocat', '--name', 'app', '--scope', 'acme'];

    assert.match(plan().stderr, /does not record --owner, --name, --scope/);
    const found = plan(given);
    assert.equal(found.status, 0, found.stderr);
    assert.match(found.stdout, new RegExp(`^Base: ${commit} \\(found by the hashes`));
    assert.match(found.stdout, /Merged without conflicts on a presumed base[^\n]*\n {2}\.sdd\/README\.md\n/);
    assert.equal(commit, applied);

    writeManifest({ ...legacy, files: { ...legacy.files, 'CLAUDE.md': sha256('never rendered') } });
    const none = plan(given);
    assert.equal(none.status, 0, none.stderr);
    assert.match(none.stdout, /^Base: none\./);
    assert.match(none.stdout, /No base to merge[^\n]*\n(?: {2}[^\n]+\n)* {2}AGENTS\.md\n/);
    assert.match(none.stdout, /No base to merge[^\n]*\n(?: {2}[^\n]+\n)* {2}\.sdd\/README\.md\n/);
    assert.match(
      none.stdout,
      /No longer in the boilerplate[^\n]*\n(?: {2}[^\n]+\n)* {2}packages\/eslint-config\/restricted-apis\.mjs\n/,
      'without a base there is no rename to follow',
    );
    writeManifest({ commit, parameters, ...legacy });
  });

  // Last: accepting records the hash the manifest lacked, which the search by hashes above would see
  test('merges on a presumed base a file the manifest has no hash for, and leaves one the base lacks by hand', () => {
    const result = plan();

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Merged without conflicts on a presumed base[^\n]*\n {2}\.sdd\/README\.md\n/);
    assert.match(result.stdout, /No base to merge[^\n]*\n {2}NOTES\.md\n(?! )/);
    const merged = readFileSync(join(out, 'merged', '.sdd', 'README.md'), 'utf8');
    assert.match(merged, /^# Como trabalhamos\n/);
    assert.match(merged, /Linha nova do boilerplate\.\n$/);
    assert.equal(existsSync(join(out, 'merged', 'NOTES.md')), false);

    const accepted = run('update.mjs', ['accept', '--target', target, '--out', out, '.sdd/README.md']);

    assert.equal(accepted.status, 0, accepted.stderr);
    assert.equal(readFileSync(join(target, '.sdd', 'README.md'), 'utf8'), merged);
    assert.equal(readManifest().files['.sdd/README.md'], sha256(readFileSync(join(out, 'template', '.sdd', 'README.md'))));
    const text = readFileSync(join(target, MANIFEST_FILE), 'utf8');
    assert.equal(text, manifestText(JSON.parse(text)), 'the hash the manifest lacked goes in its place, as apply.mjs writes it');
  });
});
