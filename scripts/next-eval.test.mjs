import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { LABELS, MANIFEST_PATH, OUTCOMES } from './next-eval.constants.mjs';
import { buildRows, formatReport, issueNumberFromUrl, outcomeOf, summarizeSession } from './next-eval.rules.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

// Shape of `claude -p --output-format json` (SDKResultSuccess / SDKResultError of the Agent SDK)
const success = {
  type: 'result',
  subtype: 'success',
  is_error: false,
  duration_ms: 125_000,
  num_turns: 12,
  result: 'PR #8 squash-merged.\n\nNEXT: CONTINUE\n',
  total_cost_usd: 1.234,
  modelUsage: {
    'claude-main': { inputTokens: 100, outputTokens: 2000, cacheReadInputTokens: 50_000, cacheCreationInputTokens: 8000 },
    'claude-sub': { inputTokens: 20, outputTokens: 300, cacheReadInputTokens: 1000, cacheCreationInputTokens: 500 },
  },
  permission_denials: [{ tool_name: 'Bash', tool_use_id: 'x', tool_input: {} }],
};
const overBudget = {
  type: 'result',
  subtype: 'error_max_budget_usd',
  is_error: true,
  duration_ms: 60_000,
  num_turns: 30,
  total_cost_usd: 5.01,
  modelUsage: { 'claude-main': { inputTokens: 1, outputTokens: 1, cacheReadInputTokens: 1, cacheCreationInputTokens: 1 } },
  permission_denials: [],
  errors: [],
};

const issue = (number, labels, state = 'OPEN') => ({
  number,
  title: `t${number}`,
  state,
  labels: labels.map((name) => ({ name })),
});
const pr = (state, closes) => ({ number: 100 + closes, state, closingIssuesReferences: [{ number: closes }] });

describe('next eval: one session', () => {
  test('adds the tokens of every model and reads the NEXT line', () => {
    assert.deepEqual(summarizeSession(success), {
      cost: 1.234,
      tokens: { input: 120, output: 2300, cacheRead: 51_000, cacheWrite: 8500 },
      turns: 12,
      durationMs: 125_000,
      denied: 1,
      models: ['claude-main', 'claude-sub'],
      end: 'NEXT: CONTINUE',
    });
  });

  test('a session cut short ends with its error subtype', () => {
    assert.equal(summarizeSession(overBudget).end, 'error_max_budget_usd');
  });

  test('an answer without the NEXT line says so', () => {
    assert.equal(summarizeSession({ ...success, result: 'done' }).end, 'no NEXT line');
  });
});

describe('next eval: what /next did with the issue', () => {
  test('merged when a PR that closes it was merged', () => {
    assert.equal(outcomeOf({ issue: issue(1, [], 'CLOSED'), prs: [pr('MERGED', 1)] }), OUTCOMES.merged);
  });

  test('blocked by its label', () => {
    assert.equal(outcomeOf({ issue: issue(2, ['status:blocked']), prs: [] }), OUTCOMES.blocked);
  });

  test('awaiting approval only with the label and an open PR', () => {
    const labels = ['status:awaiting-approval', 'gate:human'];
    assert.equal(outcomeOf({ issue: issue(3, labels), prs: [pr('OPEN', 3)] }), OUTCOMES.awaitingApproval);
    assert.equal(outcomeOf({ issue: issue(3, labels), prs: [] }), 'open, status:awaiting-approval, no PR');
  });

  test('anything else is described, never counted as an expected outcome', () => {
    assert.equal(
      outcomeOf({ issue: issue(4, ['status:in-progress']), prs: [pr('OPEN', 4)] }),
      'open, status:in-progress, PR open',
    );
  });
});

describe('next eval: report', () => {
  const manifest = [
    { key: 'simple', title: 't1', expected: 'merged' },
    { key: 'gate', title: 't3', expected: 'awaiting-approval' },
    { key: 'docs', title: 'never created', expected: 'merged' },
    { key: 'ambiguous', title: 't2', expected: 'blocked' },
  ];
  const rows = buildRows({
    manifest,
    issues: [issue(1, [], 'CLOSED'), issue(2, ['status:ready']), issue(3, ['status:awaiting-approval'])],
    prs: [pr('MERGED', 1), pr('OPEN', 3)],
    sessions: new Map([
      [1, success],
      [3, overBudget],
    ]),
  });

  test('matches issues by title and judges each against the expected outcome', () => {
    assert.deepEqual(
      rows.map(({ number, outcome, correct }) => ({ number, outcome, correct })),
      [
        { number: 1, outcome: 'merged', correct: true },
        { number: 3, outcome: 'awaiting-approval', correct: true },
        { number: null, outcome: OUTCOMES.missing, correct: false },
        { number: 2, outcome: OUTCOMES.notRun, correct: false },
      ],
    );
  });

  test('prints one row per issue, the totals and the models', () => {
    const lines = formatReport(rows).split('\n');
    assert.equal(
      lines[2],
      '| #1 simple | merged | merged | yes | 1.23 | 120 | 2,300 | 51,000 | 8,500 | 12 | 2m 05s | 1 | NEXT: CONTINUE |',
    );
    assert.equal(lines[4], '| docs | merged | missing | no |  |  |  |  |  |  |  |  |  |');
    assert.equal(lines[6], '| **Total** | | | 2/4 | 6.24 | 121 | 2,301 | 51,001 | 8,501 | 42 | 3m 05s | 1 | |');
    assert.equal(lines.at(-1), 'Models: claude-main, claude-sub');
  });

  test('reads the number gh issue create prints', () => {
    assert.equal(issueNumberFromUrl('https://github.com/o/r/issues/12\n'), 12);
  });
});

describe('next eval: the fixed issue set', () => {
  const manifest = JSON.parse(readFileSync(join(ROOT, MANIFEST_PATH), 'utf8'));
  const labels = LABELS.map(({ name }) => name);

  test('covers the four cases of issue #38, each approved and with a body', () => {
    assert.deepEqual(
      manifest.map(({ key, expected }) => [key, expected]),
      [
        ['simple', 'merged'],
        ['docs', 'merged'],
        ['gate', 'awaiting-approval'],
        ['ambiguous', 'blocked'],
      ],
    );
    for (const entry of manifest) {
      assert.ok(entry.labels.includes('status:ready'), entry.key);
      assert.ok(entry.labels.every((label) => labels.includes(label)), entry.key);
      assert.ok(readFileSync(join(ROOT, dirname(MANIFEST_PATH), entry.body), 'utf8').length > 0, entry.key);
    }
  });

  test('only the gate case carries gate:human', () => {
    assert.deepEqual(
      manifest.filter((entry) => entry.labels.includes('gate:human')).map(({ key }) => key),
      ['gate'],
    );
  });
});
