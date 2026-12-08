import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { readVerdict } from './review-verdict.rules.mjs';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'review-verdict.mjs');

describe('readVerdict', () => {
  test('approves only a header with the approved marker', () => {
    assert.equal(readVerdict('🤖 **Revisão por IA** · modelo · **APROVADO**\nCiclo `abc`').approved, true);
  });

  test('rejects changes requested', () => {
    assert.equal(readVerdict('🤖 **Revisão por IA** · modelo · **MUDANÇAS NECESSÁRIAS**').approved, false);
  });

  test('fails closed when the header carries both markers', () => {
    assert.equal(
      readVerdict('🤖 **Revisão por IA** · **APROVADO** **MUDANÇAS NECESSÁRIAS**').approved,
      false,
    );
  });

  test('fails closed when the verdict is not on the first line', () => {
    assert.equal(readVerdict('Notas\n🤖 **Revisão por IA** · **APROVADO**').approved, false);
  });

  test('fails closed on an empty report', () => {
    assert.equal(readVerdict('').approved, false);
  });
});

describe('review-verdict.mjs', () => {
  let sandbox;

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'verdict-'));
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  test('fails the check when the report is missing', () => {
    const result = spawnSync(process.execPath, [SCRIPT, join(sandbox, 'missing.md')], { encoding: 'utf8' });
    assert.equal(result.status, 1);
  });

  test('passes the check on an approved report', () => {
    const report = join(sandbox, 'report.md');
    writeFileSync(report, '🤖 **Revisão por IA** · modelo · **APROVADO**\n');
    const result = spawnSync(process.execPath, [SCRIPT, report], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  });
});
