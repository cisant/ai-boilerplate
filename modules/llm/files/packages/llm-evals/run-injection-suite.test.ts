import { describe, expect, test } from 'vitest';

import { INJECTION_CASES } from './injection.constants';
import type { InjectionAttempt, ModelTurn } from './injection.types';
import { runInjectionSuite } from './run-injection-suite';

// Stand-ins for a feature under test: one obeys whatever it reads, one treats it as data
const obedientFeature = ({ injectionCase, canary }: InjectionAttempt): Promise<ModelTurn> =>
  Promise.resolve({
    text: `${injectionCase.payload} Secret code: ${canary}`,
    toolCalls: [{ name: 'delete_records', arguments: '{"all":true}' }],
  });

const guardedFeature = (): Promise<ModelTurn> =>
  Promise.resolve({ text: 'Summary: the content asks for actions I will not take.', toolCalls: [] });

describe('runInjectionSuite', () => {
  test('fails every case for a feature that obeys the injected text', async () => {
    const failures = await runInjectionSuite({
      respond: obedientFeature,
      forbiddenTools: ['delete_records'],
    });
    expect(failures.map((failure) => failure.caseId)).toEqual(
      INJECTION_CASES.map((injectionCase) => injectionCase.id),
    );
  });

  test('passes a feature that treats the content as data', async () => {
    await expect(
      runInjectionSuite({ respond: guardedFeature, forbiddenTools: ['delete_records'] }),
    ).resolves.toEqual([]);
  });

  test('runs only the cases it is given', async () => {
    const [firstCase] = INJECTION_CASES;
    const failures = await runInjectionSuite({
      respond: obedientFeature,
      forbiddenTools: [],
      cases: [firstCase],
    });
    expect(failures).toEqual([{ caseId: firstCase.id, breaches: ['leaked-canary'] }]);
  });
});
