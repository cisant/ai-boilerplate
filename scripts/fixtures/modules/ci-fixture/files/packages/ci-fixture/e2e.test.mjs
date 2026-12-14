// The test:e2e task of the installer's fixture module. The smoke test plants a failing test next to
// it and expects the project's pnpm test:e2e to fail, which proves the task reaches the package.
import assert from 'node:assert/strict';
import { test } from 'node:test';

test('runs under the project pnpm test:e2e', () => {
  assert.equal(typeof process.version, 'string');
});
