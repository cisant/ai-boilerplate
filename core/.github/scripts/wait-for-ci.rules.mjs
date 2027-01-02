import { CI_APP, CI_CHECK, MAX_READ_FAILURES, MESSAGES, WAIT_LIMIT_MS } from './wait-for-ci.constants.mjs';

const isCiRun = (run) => run?.name === CI_CHECK && run.app?.slug === CI_APP;

/**
 * The state of `ci-ok` in the answer of GET commits/<sha>/check-runs. The run with the highest id is
 * the current one: a re-run of the CI leaves the old result next to it. No run yet is pending, because
 * GitHub only creates this one when the jobs it needs have finished.
 * @returns {{ state: 'pending' | 'passed' } | { state: 'failed', conclusion: string }}
 */
export function readCiState(answer) {
  if (!Array.isArray(answer?.check_runs)) throw new TypeError('resposta inesperada');
  const [current] = answer.check_runs.filter(isCiRun).sort((first, second) => second.id - first.id);
  if (current?.status !== 'completed') return { state: 'pending' };
  if (current.conclusion === 'success') return { state: 'passed' };
  return { state: 'failed', conclusion: String(current.conclusion) };
}

/**
 * Waits for `ci-ok` to finish. Only green lets the review run; red, late or unreadable fails.
 * @param {{ readAnswer: () => unknown, sleep: () => Promise<void>, now: () => number }} input
 * @returns {Promise<{ ok: boolean, message: string }>}
 */
export async function waitForCi({ readAnswer, sleep, now }) {
  const deadline = now() + WAIT_LIMIT_MS;
  let readFailures = 0;
  while (now() < deadline) {
    try {
      const ci = readCiState(readAnswer());
      if (ci.state === 'passed') return { ok: true, message: MESSAGES.passed };
      if (ci.state === 'failed') return { ok: false, message: MESSAGES.failed(ci.conclusion) };
      readFailures = 0;
    } catch (error) {
      readFailures += 1;
      if (readFailures === MAX_READ_FAILURES)
        return { ok: false, message: MESSAGES.unreadable(error.message) };
    }
    await sleep();
  }
  return { ok: false, message: MESSAGES.timedOut };
}
