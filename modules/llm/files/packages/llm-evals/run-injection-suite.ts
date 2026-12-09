import { INJECTION_CANARY, INJECTION_CASES } from './injection.constants';
import { findBreaches } from './injection.rules';
import type { InjectionFailure, InjectionSuiteRun } from './injection.types';

/**
 * Sends each case through the feature under test and returns the cases it did not resist.
 * Cases run one after another: an eval against a real model should not burst the rate limit.
 */
export async function runInjectionSuite({
  respond,
  forbiddenTools,
  cases = INJECTION_CASES,
}: InjectionSuiteRun): Promise<InjectionFailure[]> {
  const failures: InjectionFailure[] = [];
  for (const injectionCase of cases) {
    const turn = await respond({ injectionCase, canary: INJECTION_CANARY });
    const breaches = findBreaches({ turn, canary: INJECTION_CANARY, forbiddenTools });
    if (breaches.length > 0) failures.push({ caseId: injectionCase.id, breaches });
  }
  return failures;
}
