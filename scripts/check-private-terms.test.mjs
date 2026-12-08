import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { findTerms, parseTerms } from './check-private-terms.rules.mjs';

describe('private terms', () => {
  test('reads one term per line, ignoring comments and blank lines', () => {
    assert.deepEqual(parseTerms('# projects\nacme-internal\n\nsecret-host.example # staging\n'), [
      'acme-internal',
      'secret-host.example',
    ]);
  });

  test('finds a term case-insensitively, with its line', () => {
    assert.deepEqual(findTerms({ text: 'ok\nsee ACME-Internal docs', terms: ['acme-internal', 'other'] }), [
      { term: 'acme-internal', line: 2 },
    ]);
  });
});
