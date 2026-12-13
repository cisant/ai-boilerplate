import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';

import {
  NEXT_CHECK,
  PROTECTED,
  RULESET_PROTECTED,
  UNPROTECTED,
  branchWith,
  briefWith,
  fakeGhEnv,
} from './next-check-test.constants.mjs';
import {
  classicRequiresCheck,
  judgeApproval,
  judgeIdentity,
  parseApprovers,
  parseLastEditedAt,
  parseReadyEvents,
  rulesetRequiresCheck,
} from './next-check.rules.mjs';

const CHECK = 'ci-ok';
const READY_AT = '2026-01-10T12:00:00Z';

describe('classicRequiresCheck', () => {
  test('requires the check when protection lists it for everyone', () => {
    const branch = JSON.parse(branchWith({ contexts: [CHECK] }));
    assert.equal(classicRequiresCheck({ branch, check: CHECK }), true);
  });

  test('reads the check from the checks list too', () => {
    const branch = {
      protection: {
        enabled: true,
        required_status_checks: { enforcement_level: 'everyone', contexts: [], checks: [{ context: CHECK }] },
      },
    };
    assert.equal(classicRequiresCheck({ branch, check: CHECK }), true);
  });

  for (const [name, branch] of [
    ['another check', JSON.parse(branchWith({ contexts: ['lint'] }))],
    ['admins may bypass', JSON.parse(branchWith({ contexts: [CHECK], enforcement: 'non_admins' }))],
    ['enforcement off', JSON.parse(branchWith({ contexts: [CHECK], enforcement: 'off' }))],
    ['protection disabled', JSON.parse(branchWith({ contexts: [CHECK], enabled: false }))],
    ['no protection field', { protected: false }],
    ['not an object', null],
  ]) {
    test(`does not count: ${name}`, () => {
      assert.equal(classicRequiresCheck({ branch, check: CHECK }), false);
    });
  }
});

describe('rulesetRequiresCheck', () => {
  test('requires the check when an active ruleset lists it', () => {
    const rules = JSON.parse(RULESET_PROTECTED.FAKE_GH_RULES);
    assert.equal(rulesetRequiresCheck({ rules, check: CHECK }), true);
  });

  test('ignores other rules and other checks', () => {
    const rules = [
      { type: 'pull_request', parameters: {} },
      { type: 'required_status_checks', parameters: { required_status_checks: [{ context: 'lint' }] } },
    ];
    assert.equal(rulesetRequiresCheck({ rules, check: CHECK }), false);
    assert.equal(rulesetRequiresCheck({ rules: { message: 'Not Found' }, check: CHECK }), false);
  });
});

describe('judgeApproval', () => {
  const events = [
    { actor: 'outsider', at: '2026-01-09T12:00:00Z' },
    { actor: 'Owner', at: READY_AT },
  ];

  test('accepts the last status:ready from an approver, case-insensitive', () => {
    assert.equal(judgeApproval({ readyEvents: events, lastEditedAt: null, approvers: ['owner'] }).ok, true);
  });

  test('accepts an edit made before the approval', () => {
    const verdict = judgeApproval({
      readyEvents: events,
      lastEditedAt: '2026-01-10T11:00:00Z',
      approvers: ['owner'],
    });
    assert.equal(verdict.ok, true);
  });

  test('refuses an issue never marked ready', () => {
    assert.equal(judgeApproval({ readyEvents: [], lastEditedAt: null, approvers: ['owner'] }).ok, false);
  });

  test('refuses when the last status:ready came from someone else', () => {
    const readyEvents = [...events, { actor: 'outsider', at: '2026-01-11T12:00:00Z' }];
    const verdict = judgeApproval({ readyEvents, lastEditedAt: null, approvers: ['owner'] });
    assert.equal(verdict.ok, false);
    assert.match(verdict.reason, /outsider/);
  });

  test('refuses an issue edited after the approval', () => {
    const verdict = judgeApproval({
      readyEvents: events,
      lastEditedAt: '2026-01-10T13:00:00Z',
      approvers: ['owner'],
    });
    assert.equal(verdict.ok, false);
    assert.match(verdict.reason, /mudou/);
  });
});

describe('judgeIdentity', () => {
  test('accepts an account that is not an approver', () => {
    assert.equal(judgeIdentity({ login: 'agent-bot', approvers: ['owner'] }).ok, true);
  });

  test('refuses an approver account, case-insensitive', () => {
    const verdict = judgeIdentity({ login: 'OWNER', approvers: ['owner'] });
    assert.equal(verdict.ok, false);
    assert.match(verdict.reason, /conta separada/);
  });

  test('refuses an empty login', () => {
    assert.equal(judgeIdentity({ login: '', approvers: ['owner'] }).ok, false);
  });
});

describe('parseApprovers', () => {
  test('reads the logins of the approvers line, with or without @', () => {
    assert.deepEqual(parseApprovers(briefWith('- Aprovadores: owner, @Second-Owner')), {
      ok: true,
      approvers: ['owner', 'Second-Owner'],
    });
  });

  for (const [name, brief, reason] of [
    ['no approvers line', '# Brief\n\n- Quem aprova: owner\n', /0 linhas/],
    ['two approvers lines', briefWith('- Aprovadores: owner\n- Aprovadores: outsider'), /2 linhas/],
    ['an empty line', briefWith('- Aprovadores:  , '), /vazia/],
    ['a placeholder', briefWith('- Aprovadores: <login>'), /<login>/],
    ['a team', briefWith('- Aprovadores: acme/maintainers'), /acme\/maintainers/],
    ['free text', briefWith('- Aprovadores: owner e o time'), /owner e o time/],
  ]) {
    test(`refuses ${name}, saying what is missing`, () => {
      const verdict = parseApprovers(brief);
      assert.equal(verdict.ok, false);
      assert.match(verdict.reason, reason);
      assert.match(verdict.reason, /Aprovadores: login1, login2/);
    });
  }
});

describe('parsers', () => {
  test('reads the events --jq output in time order', () => {
    const output = `{"actor":"b","at":"2026-01-02T00:00:00Z"}\n{"actor":"a","at":"2026-01-01T00:00:00Z"}\n`;
    assert.deepEqual(
      parseReadyEvents(output).map(({ actor }) => actor),
      ['a', 'b'],
    );
  });

  test('reads a never-edited issue as null', () => {
    assert.equal(parseLastEditedAt('null\n'), null);
    assert.equal(parseLastEditedAt(''), null);
    assert.equal(parseLastEditedAt(`${READY_AT}\n`), READY_AT);
  });
});

describe('next-check.mjs', () => {
  let binDir;

  before(() => {
    binDir = mkdtempSync(join(tmpdir(), 'next-check-'));
  });

  after(() => {
    rmSync(binDir, { recursive: true, force: true });
  });

  const run = ({ args, answers }) =>
    spawnSync(process.execPath, [NEXT_CHECK, ...args], {
      env: fakeGhEnv({ binDir, baseEnv: process.env, answers }),
      encoding: 'utf8',
    });

  for (const [name, answers, status] of [
    ['classic protection', PROTECTED, 0],
    ['ruleset', RULESET_PROTECTED, 0],
    ['no protection', UNPROTECTED, 1],
    ['gh failing', { FAKE_GH_FAIL: 'HTTP 403' }, 1],
    ['gh answering garbage', { FAKE_GH_BRANCH: 'not json', FAKE_GH_RULES: '[]' }, 1],
  ]) {
    test(`protection with ${name} exits ${status}`, () => {
      const result = run({ args: ['protection'], answers });
      assert.equal(result.status, status, result.stdout + result.stderr);
    });
  }

  const approvedBy = (actor) => ({
    FAKE_GH_BRIEF: briefWith('- Aprovadores: owner'),
    FAKE_GH_EVENTS: `{"actor":"${actor}","at":"${READY_AT}"}\n`,
    FAKE_GH_EDITED: 'null',
  });

  test('approval passes an issue approved by an approver of the brief', () => {
    const result = run({ args: ['approval', '7'], answers: approvedBy('owner') });
    assert.equal(result.status, 0, result.stdout);
  });

  test('approval refuses a status:ready from someone the brief does not name', () => {
    const result = run({ args: ['approval', '7'], answers: approvedBy('outsider') });
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stdout, /outsider/);
  });

  test('approval refuses an issue edited after approval', () => {
    const answers = { ...approvedBy('owner'), FAKE_GH_EDITED: '2026-01-10T13:00:00Z' };
    assert.equal(run({ args: ['approval', '7'], answers }).status, 1);
  });

  test('approval refuses when the brief names no approver', () => {
    const answers = { ...approvedBy('owner'), FAKE_GH_BRIEF: briefWith('- Aprovadores: <login>') };
    const result = run({ args: ['approval', '7'], answers });
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stdout, /Aprovadores: login1, login2/);
  });

  test('approvers lists the approvers of the brief', () => {
    const result = run({ args: ['approvers'], answers: approvedBy('owner') });
    assert.equal(result.status, 0, result.stdout);
    assert.match(result.stdout, /owner/);
  });

  test('approvers refuses a brief without the approvers line', () => {
    const answers = { FAKE_GH_BRIEF: '# Brief\n' };
    assert.equal(run({ args: ['approvers'], answers }).status, 1);
  });

  test('identity passes when gh is on an account the brief does not name', () => {
    const answers = { FAKE_GH_BRIEF: briefWith('- Aprovadores: owner'), FAKE_GH_USER: 'agent-bot\n' };
    const result = run({ args: ['identity'], answers });
    assert.equal(result.status, 0, result.stdout);
  });

  test('identity refuses when gh is on an approver account', () => {
    const answers = { FAKE_GH_BRIEF: briefWith('- Aprovadores: owner'), FAKE_GH_USER: 'owner\n' };
    const result = run({ args: ['identity'], answers });
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stdout, /aprovadora/);
  });

  test('identity refuses when gh cannot tell the account', () => {
    const answers = { FAKE_GH_BRIEF: briefWith('- Aprovadores: owner'), FAKE_GH_USER: '' };
    assert.equal(run({ args: ['identity'], answers }).status, 1);
  });

  // The approver logins never come from the command line: an extra one is refused, not ignored.
  for (const args of [
    [],
    ['approval'],
    ['approval', '7', 'outsider'],
    ['approval', '7;rm'],
    ['approvers', 'outsider'],
    ['identity', 'outsider'],
    ['protection', 'extra'],
    ['merge'],
  ]) {
    test(`refuses bad usage: ${args.join(' ') || '(none)'}`, () => {
      assert.equal(run({ args, answers: PROTECTED }).status, 2);
    });
  }
});
