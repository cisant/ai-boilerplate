import { fileURLToPath } from 'node:url';
import { ESLint, type Linter } from 'eslint';
import { beforeAll, describe, expect, test } from 'vitest';

import { styleStandards } from './index.mjs';
import { CONFORMING_CASES, ESLINT_WARM_UP_TIMEOUT_MS, VIOLATION_CASES } from './lint-cases.constants';

// The project's root eslint.config.mjs is what runs in CI, so that is what the fixtures are linted with
const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url));
const fixturesDir = fileURLToPath(new URL('./lint-fixtures/', import.meta.url));

const isOn = (setting: Linter.RuleEntry | undefined) => {
  const severity = Array.isArray(setting) ? setting[0] : setting;
  return severity !== undefined && severity !== 'off' && severity !== 0;
};

describe('code style lint (.sdd/knowledge/contexts/code.md, code-style module)', () => {
  // ignore: false lints lint-fixtures/, which the config skips on purpose
  const eslint = new ESLint({ cwd: repositoryRoot, ignore: false });

  const lintFixture = async (fixture: string) => {
    const [result] = await eslint.lintFiles([`${fixturesDir}${fixture}`]);
    return result?.messages ?? [];
  };

  // Pays the one-time load outside the per-test timeout, so each case only measures its own lint
  beforeAll(async () => {
    await lintFixture('conforming.ts');
  }, ESLINT_WARM_UP_TIMEOUT_MS);

  test('every rule the module turns on has a violation case', () => {
    const rules = styleStandards().flatMap((config) => Object.entries(config.rules ?? {}));
    const proven = new Set(VIOLATION_CASES.map(({ ruleId }) => ruleId));
    const unproven = rules.filter(([ruleId, setting]) => isOn(setting) && !proven.has(ruleId));

    expect(unproven.map(([ruleId]) => ruleId)).toEqual([]);
  });

  test.each(VIOLATION_CASES)('$fixture: $ruleId', async ({ fixture, ruleId, messageIncludes }) => {
    const messages = await lintFixture(fixture);
    const matching = messages.filter(
      (message) => message.ruleId === ruleId && message.message.includes(messageIncludes),
    );

    expect(matching, JSON.stringify(messages)).not.toEqual([]);
  });

  test.each(CONFORMING_CASES)('$fixture passes', async ({ fixture }) => {
    expect(await lintFixture(fixture)).toEqual([]);
  });
});
