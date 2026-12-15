import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { beforeAll, describe, expect, test } from 'vitest';

import { CONFORMING_CASES, ESLINT_WARM_UP_TIMEOUT_MS, VIOLATION_CASES } from './lint-cases.constants';

// The project's root eslint.config.mjs is what runs in CI, so that is what the fixtures are linted with
const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url));
const fixturesDir = fileURLToPath(new URL('./lint-fixtures/', import.meta.url));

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
