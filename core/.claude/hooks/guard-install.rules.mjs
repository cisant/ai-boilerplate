// Pure decision for `pnpm install` (contract §3.2, "Permissões"). settings.json allows only the exact
// `pnpm install --frozen-lockfile`, so nothing else is let through if this hook does not run; here every
// other form asks, even when the developer's own settings allow more. No I/O.
import { BUILT_BY_SHELL } from './guard-reads.constants.mjs';
import { findRuns, programName, withoutDiscardedOutput } from './guard-reads.rules.mjs';
import { ASSIGNING_BUILTINS, ENV_ASSIGNMENT, MESSAGES } from './guard.constants.mjs';
import {
  DIRECTORY_CHANGERS,
  HIDDEN_INSTALL,
  INSTALL_SUBCOMMANDS,
  SAFE_INSTALL_ARGS,
} from './guard-install.constants.mjs';
import { splitShell, stripPrefixes } from './guard.rules.mjs';

const isFlag = (arg) => (arg ?? '').startsWith('-');

/**
 * The words that could be the subcommand. A word right after a flag may be its value (`-C dir install`)
 * or the subcommand itself (`-r install`), so both count; the first word after no flag ends the search,
 * which leaves `pnpm exec playwright install` out.
 */
function findSubcommandWords(args) {
  const last = args.findIndex((arg, at) => !isFlag(arg) && !isFlag(args[at - 1]));
  const leading = last === -1 ? args : args.slice(0, last + 1);
  return leading.filter((arg) => !isFlag(arg));
}

function isInstall({ args }) {
  const words = findSubcommandWords(args);
  return words.some((word) => INSTALL_SUBCOMMANDS.includes(word)) || BUILT_BY_SHELL.test(words.at(-1) ?? '');
}

function isSafeInstall({ args, setsVariable }) {
  const words = withoutDiscardedOutput(args);
  return (
    !setsVariable &&
    words.length === SAFE_INSTALL_ARGS.length &&
    words.every((word, at) => word === SAFE_INSTALL_ARGS[at])
  );
}

/** `cd x`, `export X=1` or a bare `X=1` in the same line changes what the install after it does. */
function changesContext(segment) {
  const [program] = stripPrefixes(segment);
  if (program === undefined) return segment.some((word) => ENV_ASSIGNMENT.test(word));
  return [...DIRECTORY_CHANGERS, ...ASSIGNING_BUILTINS].includes(programName(program));
}

/** Only `pnpm install --frozen-lockfile`, with no other argument, passes without a question. */
export function judgeInstall(command) {
  const installs = findRuns({ command, program: 'pnpm' }).filter(isInstall);
  const isRisky =
    installs.length > 0 && (!installs.every(isSafeInstall) || splitShell(command).some(changesContext));
  return isRisky || HIDDEN_INSTALL.test(command) ? { decision: 'ask', reason: MESSAGES.riskyInstall } : null;
}
