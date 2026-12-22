import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { findLocalTargets } from './check-doc-refs.rules.mjs';

const SCRIPTS_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = dirname(SCRIPTS_DIR);
const CHECK_DOC_REFS = join(SCRIPTS_DIR, 'check-doc-refs.mjs');

// A global core.attributesFile on the developer's machine must not change the answer
const GIT_ENV = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

describe('findLocalTargets', () => {
  test('keeps relative links and @imports, drops anchors, URLs and code', () => {
    const markdown = [
      '[a](docs/a.md#section) [b](https://example.com) [c](#top) [d](mailto:x@example.com)',
      '`[e](not-a-link.md)`',
      '```\n[f](inside-code.md)\n```',
      '@AGENTS.md',
    ].join('\n');
    assert.deepEqual(findLocalTargets(markdown), ['docs/a.md', 'AGENTS.md']);
  });
});

describe('check-doc-refs.mjs', () => {
  let sandbox;

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'doc-refs-'));
    mkdirSync(join(sandbox, 'docs'));
    writeFileSync(join(sandbox, 'docs', 'exists.md'), '# ok');
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  test('passes when every link resolves', () => {
    writeFileSync(join(sandbox, 'README.md'), '[ok](docs/exists.md)');
    const result = spawnSync(process.execPath, [CHECK_DOC_REFS, sandbox], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  });

  test('fails and names the broken link', () => {
    writeFileSync(join(sandbox, 'README.md'), '[gone](docs/missing.md)');
    const result = spawnSync(process.execPath, [CHECK_DOC_REFS, sandbox], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /README\.md → docs\/missing\.md/);
  });

  // The PR body /next writes there links paths of the repository on GitHub, not of tmp/
  test('skips the scratch folder tmp/', () => {
    writeFileSync(join(sandbox, 'README.md'), '[ok](docs/exists.md)');
    mkdirSync(join(sandbox, 'tmp'));
    writeFileSync(join(sandbox, 'tmp', 'pr.md'), '[relative to the repository](docs/exists.md)');
    const result = spawnSync(process.execPath, [CHECK_DOC_REFS, sandbox], { encoding: 'utf8' });
    rmSync(join(sandbox, 'tmp'), { recursive: true });
    assert.equal(result.status, 0, result.stderr);
  });
});

describe('.gitattributes', () => {
  const linguistGenerated = (path) => {
    const result = spawnSync('git', ['check-attr', 'linguist-generated', '--', path], {
      cwd: REPO_ROOT,
      env: GIT_ENV,
      encoding: 'utf8',
    });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim().split(': ').at(-1);
  };

  for (const path of ['.sdd/features/2026-01-01-some-demand/PLAN.md', '.sdd/features/template/RECORD.md']) {
    test(`collapses the demand artifact ${path} in the pull request diff`, () => {
      assert.equal(linguistGenerated(path), 'set');
    });
  }

  for (const path of [
    '.sdd/features/2026-01-01-some-demand/DECISIONS/ADR-2026-01-01-x.md',
    '.sdd/features/2026-01-01-some-demand/DESIGN.md',
    '.sdd/DECISIONS/README.md',
  ]) {
    test(`keeps ${path} visible in the pull request diff`, () => {
      assert.notEqual(linguistGenerated(path), 'set');
    });
  }
});

describe('pnpm verify and the CI', () => {
  // Built-in pnpm commands the CI runs that need the registry, not project checks
  const CI_ONLY = new Set(['audit', 'sbom']);
  const { scripts } = JSON.parse(readFileSync(join(REPO_ROOT, 'package.json'), 'utf8'));
  const turboTasks = (command) => command.replace(/^turbo run /, '').split(/\s+/);
  const verifyTasks = new Set(turboTasks(scripts.verify));
  const ciScripts = [
    ...readFileSync(join(REPO_ROOT, '.github', 'workflows', 'ci.yml'), 'utf8').matchAll(
      /run: pnpm ([\w:-]+)/g,
    ),
  ]
    .map((match) => match[1] ?? '')
    .filter((script) => !CI_ONLY.has(script));

  test('the CI runs project scripts', () => {
    assert.ok(ciScripts.includes('test:coverage'), `parsed: ${ciScripts.join(', ')}`);
  });

  // Every project script the CI runs with `run: pnpm <script>` is in verify too. The CI_ONLY
  // commands and the jobs that are not project scripts (Semgrep, gitleaks, trivy) are outside what
  // this checks, so a green verify does not mean a green ci-ok
  for (const script of new Set(ciScripts)) {
    test(`verify runs what the CI runs with pnpm ${script}`, () => {
      const command = scripts[script] ?? '';
      const tasks = command.startsWith('turbo run ') ? turboTasks(command) : [`//#${script}`];
      const missing = tasks.filter((task) => !verifyTasks.has(task));
      assert.deepEqual(missing, [], `pnpm ${script} runs ${missing.join(', ')}, which pnpm verify does not`);
    });
  }
});
