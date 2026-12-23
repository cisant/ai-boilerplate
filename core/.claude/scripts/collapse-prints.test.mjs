import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const COLLAPSE_PRINTS = join(dirname(fileURLToPath(import.meta.url)), 'collapse-prints.mjs');
const DEMAND = '.sdd/features/2026-01-01-some-demand';

// Stands in for gh: lists the files of the PR and logs each mutation
const FAKE_GH = `#!/bin/sh
[ -n "$FAKE_GH_FAIL" ] && { echo "$FAKE_GH_FAIL" >&2; exit 1; }
case "$*" in
  *pulls/5/files*) printf '%s' "$FAKE_GH_FILES" ;;
  "pr view 5 "*) echo PR_id ;;
  *markFileAsViewed*) echo "$4 $6" >> "$FAKE_GH_LOG" ;;
  *) exit 1 ;;
esac
`;

describe('collapse-prints.mjs', () => {
  let sandbox;
  let log;

  beforeEach(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'collapse-prints-'));
    log = join(sandbox, 'log');
    const gh = join(sandbox, 'gh');
    writeFileSync(gh, FAKE_GH);
    chmodSync(gh, 0o755);
  });

  afterEach(() => rmSync(sandbox, { recursive: true }));

  const run = ({ args = ['5'], files = [], fail = '' } = {}) =>
    spawnSync(process.execPath, [COLLAPSE_PRINTS, ...args], {
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${sandbox}${delimiter}${process.env.PATH ?? ''}`,
        FAKE_GH_FILES: files.join('\n'),
        FAKE_GH_LOG: log,
        FAKE_GH_FAIL: fail,
      },
    });

  test('marks each screenshot of the demand as viewed, and nothing else', () => {
    const result = run({
      files: [
        `${DEMAND}/prints/1.png`,
        `${DEMAND}/prints/8-dark.png`,
        `${DEMAND}/PLAN.md`,
        `${DEMAND}/prints/notes.md`,
        `${DEMAND}/DECISIONS/ADR-2026-01-01-x.md`,
        'apps/web/public/logo.png',
        'apps/web/app/page.tsx',
      ],
    });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /^ok: 2 print/);
    assert.equal(
      readFileSync(log, 'utf8'),
      `id=PR_id path=${DEMAND}/prints/1.png\nid=PR_id path=${DEMAND}/prints/8-dark.png\n`,
    );
  });

  test('does nothing in a pull request without screenshots', () => {
    const result = run({ files: ['README.md'] });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /^ok: 0 print/);
    assert.equal(existsSync(log), false);
  });

  test('says the reason when gh fails', () => {
    const result = run({ fail: 'HTTP 403: Resource not accessible' });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /^aviso: .*HTTP 403/);
  });

  for (const args of [[], ['0'], ['5', '6'], ['5/files'], ['--help']]) {
    test(`refuses the arguments ${JSON.stringify(args)}`, () => {
      const result = run({ args });
      assert.equal(result.status, 2);
      assert.match(result.stderr, /^Uso:/);
    });
  }
});
