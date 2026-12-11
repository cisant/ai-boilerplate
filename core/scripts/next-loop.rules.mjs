// Pure decisions of the autonomous loop: its arguments, the claude -p arguments of each session and
// whether the loop goes on after one. next-loop.mjs runs the sessions and the timer.
import {
  CONTINUE_LINE,
  DEFAULT_RUNS,
  LOOP_ACTIONS,
  MESSAGES,
  NEXT_PROMPT,
  STOP_LINE,
} from './next-loop.constants.mjs';

const NUMBER_OPTIONS = ['--hours', '--cost', '--runs'];

const positiveNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
};

/** argv (without node and the script) → { hours, cost, runs }, or { error }. */
export function parseLoopArguments(argv) {
  const raw = {};
  for (let index = 0; index < argv.length; index += 2) {
    const option = argv[index] ?? '';
    if (!NUMBER_OPTIONS.includes(option)) return { error: MESSAGES.unknownOption(option) };
    raw[option.slice(2)] = argv[index + 1] ?? '';
  }
  if (raw.hours === undefined || raw.cost === undefined) return { error: MESSAGES.missingBudget };

  const hours = positiveNumber(raw.hours);
  if (hours === null) return { error: MESSAGES.invalidNumber('--hours', raw.hours) };
  const cost = positiveNumber(raw.cost);
  if (cost === null) return { error: MESSAGES.invalidNumber('--cost', raw.cost) };
  const runs = raw.runs === undefined ? DEFAULT_RUNS : positiveNumber(raw.runs);
  if (runs === null || !Number.isInteger(runs)) return { error: MESSAGES.invalidRuns(raw.runs) };
  return { hours, cost, runs };
}

/** The claude -p arguments of one session: the cost cap and the start and limits shown to the model. */
export function claudeArguments({ start, hours, cost }) {
  return [
    '-p',
    '--permission-mode',
    'acceptEdits',
    '--max-budget-usd',
    String(cost),
    '--append-system-prompt',
    MESSAGES.appendedPrompt({ start, hours, cost }),
    NEXT_PROMPT,
  ];
}

const lastLine = (output) =>
  output
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .at(-1) ?? '';

const FAILED_EXIT_CODE = 1;

/**
 * Whether the loop runs another session. Only a session that ended by itself with code 0 and
 * `NEXT: CONTINUE` as its last line lets it go on. A stop carries the loop's own exit code: 0 when
 * /next said there is nothing to do, 1 when the session failed, hit a cap or gave no verdict.
 * @param {{ hours: number, timedOut: boolean, exitCode: number | null, output: string }} session
 */
export function decideAfterSession({ hours, timedOut, exitCode, output }) {
  const stop = (reason, loopExitCode = FAILED_EXIT_CODE) => ({
    action: LOOP_ACTIONS.stop,
    reason,
    exitCode: loopExitCode,
  });
  if (timedOut) return stop(MESSAGES.timedOut(hours));
  if (exitCode !== 0) return stop(MESSAGES.failed(exitCode));
  const verdict = lastLine(output);
  if (verdict === CONTINUE_LINE) return { action: LOOP_ACTIONS.continue };
  if (verdict === STOP_LINE) return stop(MESSAGES.stopped, 0);
  return stop(MESSAGES.noVerdict);
}
