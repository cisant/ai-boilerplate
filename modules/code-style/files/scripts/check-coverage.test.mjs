import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { GAPS } from './check-coverage.constants.mjs';
import {
  findCoverageGaps,
  findVitestConfig,
  hasTypeScriptSource,
  listPackageDirs,
  readThresholds,
} from './check-coverage.rules.mjs';

const SCRIPTS_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = dirname(SCRIPTS_DIR);
const CHECK_COVERAGE = join(SCRIPTS_DIR, 'check-coverage.mjs');
const FLOOR_CONFIG = `export default defineConfig({
  test: {
    coverage: {
      // Floor for every package
      thresholds: { lines: 80, functions: 85, branches: 80, statements: 90 },
    },
  },
});
`;
const COVERAGE_SCRIPTS = { test: 'vitest run', 'test:coverage': 'vitest run --coverage' };

describe('listPackageDirs and hasTypeScriptSource', () => {
  const files = [
    'apps/web/package.json',
    'apps/web/src/page.tsx',
    'packages/tsconfig/package.json',
    'packages/tsconfig/base.json',
    'packages/types-only/package.json',
    'packages/types-only/index.d.ts',
    'packages/nested/deep/package.json',
  ];

  test('lists only the direct folders of apps/ and packages/', () => {
    assert.deepEqual(listPackageDirs(files), ['apps/web', 'packages/tsconfig', 'packages/types-only']);
  });

  test('counts .ts, .tsx, .mts and .cts as source, but not declaration files or JSON', () => {
    assert.equal(hasTypeScriptSource({ files, dir: 'apps/web' }), true);
    assert.equal(hasTypeScriptSource({ files, dir: 'packages/tsconfig' }), false);
    assert.equal(hasTypeScriptSource({ files, dir: 'packages/types-only' }), false);
  });

  test('a folder whose name starts like another does not borrow its files', () => {
    assert.equal(hasTypeScriptSource({ files, dir: 'apps/we' }), false);
  });
});

describe('findVitestConfig', () => {
  test('finds the config at the root of the package, preferring .mts', () => {
    const files = ['packages/a/vitest.config.ts', 'packages/a/vitest.config.mts'];
    assert.equal(findVitestConfig({ files, dir: 'packages/a' }), 'packages/a/vitest.config.mts');
  });

  test('ignores a config in a subfolder', () => {
    assert.equal(
      findVitestConfig({ files: ['packages/a/src/vitest.config.ts'], dir: 'packages/a' }),
      undefined,
    );
  });
});

describe('readThresholds', () => {
  test('reads the four metrics written in the config', () => {
    assert.deepEqual(readThresholds(FLOOR_CONFIG), {
      lines: 80,
      functions: 85,
      branches: 80,
      statements: 90,
    });
  });

  test("reads vitest's 100: true shorthand as every metric at 100", () => {
    assert.deepEqual(readThresholds('coverage: { thresholds: { 100: true } }'), {
      lines: 100,
      functions: 100,
      branches: 100,
      statements: 100,
    });
  });

  test('ignores a commented-out thresholds block', () => {
    const config = `// thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
/* thresholds: { lines: 90 } */
coverage: { provider: 'v8' }`;
    assert.equal(readThresholds(config), undefined);
  });
});

describe('findCoverageGaps', () => {
  test('passes a package with the script and the four metrics at the floor or above', () => {
    assert.deepEqual(findCoverageGaps({ scripts: COVERAGE_SCRIPTS, configText: FLOOR_CONFIG }), []);
  });

  test('flags a missing test:coverage script', () => {
    assert.deepEqual(findCoverageGaps({ scripts: { test: 'vitest run' }, configText: FLOOR_CONFIG }), [
      GAPS.noScript,
    ]);
  });

  test('flags a test:coverage script that does not collect coverage', () => {
    const scripts = { 'test:coverage': 'vitest run' };
    assert.deepEqual(findCoverageGaps({ scripts, configText: FLOOR_CONFIG }), [GAPS.noScript]);
  });

  test('flags a package with no vitest config', () => {
    assert.deepEqual(findCoverageGaps({ scripts: COVERAGE_SCRIPTS, configText: undefined }), [GAPS.noConfig]);
  });

  test('flags a config without thresholds', () => {
    const configText = "export default defineConfig({ test: { coverage: { provider: 'v8' } } });";
    assert.deepEqual(findCoverageGaps({ scripts: COVERAGE_SCRIPTS, configText }), [GAPS.noThresholds]);
  });

  test('flags each metric under the floor or missing', () => {
    const configText = 'thresholds: { lines: 79, functions: 80, statements: 80 }';
    assert.deepEqual(findCoverageGaps({ scripts: COVERAGE_SCRIPTS, configText }), [
      GAPS.lowMetric('lines', 79),
      GAPS.lowMetric('branches', undefined),
    ]);
  });
});

describe('check-coverage.mjs', () => {
  let sandbox;

  const writeFile = (path, content) => {
    mkdirSync(dirname(join(sandbox, path)), { recursive: true });
    writeFileSync(join(sandbox, path), content);
  };
  const writePackage = ({ dir, scripts }) =>
    writeFile(`${dir}/package.json`, JSON.stringify({ name: dir, scripts }));
  const run = () => spawnSync(process.execPath, [CHECK_COVERAGE, sandbox], { encoding: 'utf8' });

  beforeEach(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'check-coverage-'));
    spawnSync('git', ['init', '-q'], { cwd: sandbox });
    writePackage({ dir: 'packages/tsconfig', scripts: {} });
    writeFile('packages/tsconfig/base.json', '{}');
    writePackage({ dir: 'packages/covered', scripts: COVERAGE_SCRIPTS });
    writeFile('packages/covered/index.ts', 'export const answer = 42;\n');
    writeFile('packages/covered/vitest.config.mts', FLOOR_CONFIG);
  });

  afterEach(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  test('passes when every package with TypeScript enforces the floor', () => {
    const result = run();
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /1 pacotes com TypeScript/);
  });

  test('fails and names a new app that declares no coverage', () => {
    writePackage({ dir: 'apps/new-app', scripts: { test: 'vitest run' } });
    writeFile('apps/new-app/src/main.ts', 'export const ready = true;\n');
    const result = run();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /apps\/new-app → sem o script "test:coverage"/);
    assert.match(result.stderr, /apps\/new-app → sem vitest\.config\.mts/);
  });

  test('skips TypeScript under node_modules, which git ignores', () => {
    writeFile('.gitignore', 'node_modules\n');
    writeFile('packages/tsconfig/node_modules/dep/index.ts', 'export {};\n');
    assert.equal(run().status, 0);
  });
});

// The check of this project itself: test:tooling runs it in pnpm verify and in the CI test job, so a
// package or app without the floor fails both
describe('the apps and packages of this project', () => {
  test('every one with TypeScript enforces the coverage floor', () => {
    const result = spawnSync(process.execPath, [CHECK_COVERAGE, REPO_ROOT], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  });
});
