// Pure decisions for the reads that settings.json allows without a prompt: `git fetch`, `gh api` and the
// comments of an issue (contract §3.2, "Permissões"). The allow rule matches the start of the command,
// so what makes one of them write or run a program is judged here. No I/O.
import { HIDDEN_CONTEXT_PATTERN, ENV_ASSIGNMENT, MESSAGES } from './guard.constants.mjs';
import {
  BUILT_BY_SHELL,
  BUILT_BY_SHELL_IN_QUOTES,
  DISCARDED_OUTPUT,
  EXPANDED_UNQUOTED,
  FETCH_CONFIG_FLAG,
  FETCH_PROGRAM_OPTION,
  FETCH_TRANSPORT_HELPER,
  GH_API_BOOLEAN_FLAGS,
  GH_API_METHOD_FLAGS,
  GH_API_PATH,
  GH_API_READ_METHOD,
  GH_API_SHORT_FLAG,
  GH_API_VALUE_FLAGS,
  GIT_FLAGS_WITH_VALUE,
  GRAPHQL_PATH,
  HIDDEN_FETCH_PROGRAM,
  HIDDEN_GH_API,
  REDIRECT_CUT_AT_AMPERSAND,
  RELATIVE_PATH_STEP,
  SHELL_GROUPING,
} from './guard-reads.constants.mjs';
import { judgeIssueComments, splitShell } from './guard.rules.mjs';

const ask = (reason) => ({ decision: 'ask', reason });

export const programName = (token) => token.replace(SHELL_GROUPING, '').split('/').at(-1);

/**
 * Each run of a program in a command line, wherever it sits in the segment (`(gh`, `timeout 5 gh`,
 * `if gh`): its arguments, and whether a variable set before it could change what it does.
 */
export const findRuns = ({ command, program }) =>
  splitShell(command).flatMap((tokens) =>
    tokens.flatMap((token, at) => {
      if (programName(token) !== program) return [];
      const setsVariable = tokens.slice(0, at).some((word) => ENV_ASSIGNMENT.test(word));
      return [{ args: tokens.slice(at + 1), setsVariable }];
    }),
  );

/** The words after `git` up to its subcommand (`-C dir`, `-c x=y`), and the subcommand. */
function splitGitArguments(args) {
  let at = 0;
  while ((args[at] ?? '').startsWith('-')) at += GIT_FLAGS_WITH_VALUE.includes(args[at]) ? 2 : 1;
  return { globals: args.slice(0, at), subcommand: args[at] };
}

function isRiskyFetch({ args, setsVariable }) {
  const { globals, subcommand } = splitGitArguments(args);
  if (subcommand !== 'fetch') return false;
  if (setsVariable || globals.some((arg) => FETCH_CONFIG_FLAG.test(arg))) return true;
  return args.some(
    (arg) =>
      arg.includes(FETCH_PROGRAM_OPTION) || arg.includes(FETCH_TRANSPORT_HELPER) || BUILT_BY_SHELL.test(arg),
  );
}

/** `git fetch` runs a program through --upload-pack, `-c`, a GIT_* variable or a `<helper>::` remote. */
export function judgeFetch(command) {
  const isHidden = HIDDEN_CONTEXT_PATTERN.test(command) && HIDDEN_FETCH_PROGRAM.test(command);
  const isRisky = findRuns({ command, program: 'git' }).some(isRiskyFetch);
  return isHidden || isRisky ? ask(MESSAGES.riskyFetch) : null;
}

/** One option of `gh api`, with its value read as gh reads it (`-Xv`, `-X=v`, `-iX v`, `--method=v`). */
function parseGhApiOption({ arg, next }) {
  if (GH_API_BOOLEAN_FLAGS.test(arg)) return { flag: arg, takesNext: false };
  const short = GH_API_SHORT_FLAG.exec(arg);
  const [longFlag, ...longValue] = arg.split('=');
  const flag = short ? `-${short[1]}` : longFlag;
  if (!GH_API_VALUE_FLAGS.includes(flag)) return null;
  const rest = short ? short[2] : arg.slice(longFlag.length);
  const isInline = short ? rest !== '' : longValue.length > 0;
  return { flag, value: isInline ? rest.replace(/^=/, '') : next, takesNext: !isInline };
}

/** Whether the shell passes the value as one word, as written: in quotes, or with nothing to expand. */
const isLiteralValue = ({ command, value }) =>
  !EXPANDED_UNQUOTED.test(value) ||
  command.includes(`'${value}'`) ||
  (!BUILT_BY_SHELL_IN_QUOTES.test(value) && command.includes(`"${value}"`));

const isGitHubPath = (path) =>
  GH_API_PATH.test(path) && !GRAPHQL_PATH.test(path) && !RELATIVE_PATH_STEP.test(path);

/** `2>/dev/null` and `2>&1` are the shell's, not arguments; a redirect to a file stays, and asks. */
export const withoutDiscardedOutput = (args) =>
  args.filter((arg, at) => {
    const isCut = at === args.length - 1 && REDIRECT_CUT_AT_AMPERSAND.test(arg);
    return !isCut && !DISCARDED_OUTPUT.test(arg);
  });

/** A GET of a single GitHub path, with read options only. Anything it does not know is not a read. */
function isGhApiRead({ command, args }) {
  const words = withoutDiscardedOutput(args);
  const paths = [];
  for (let index = 0; index < words.length; index += 1) {
    const arg = words[index];
    if (!arg.startsWith('-')) {
      paths.push(arg);
      continue;
    }
    const option = parseGhApiOption({ arg, next: words[index + 1] });
    if (!option) return false;
    if (GH_API_BOOLEAN_FLAGS.test(option.flag)) continue;
    if (option.value === undefined || !isLiteralValue({ command, value: option.value })) return false;
    if (GH_API_METHOD_FLAGS.includes(option.flag) && option.value !== GH_API_READ_METHOD) return false;
    if (option.takesNext) index += 1;
  }
  return paths.length === 1 && isGitHubPath(paths[0]);
}

const findGhApiRuns = (command) =>
  findRuns({ command, program: 'gh' })
    .filter(({ args }) => args.find((arg) => !arg.startsWith('-')) === 'api')
    .map(({ args, setsVariable }) => ({
      args: args.filter((_, at) => at !== args.indexOf('api')),
      setsVariable,
    }));

const hidesGhApi = (command) => HIDDEN_CONTEXT_PATTERN.test(command) && HIDDEN_GH_API.test(command);

/** `gh api` writes with another method, a field, a body or GraphQL: only the plain GET passes. */
export function judgeGhApi(command) {
  const isWrite = findGhApiRuns(command).some(
    ({ args, setsVariable }) => setsVariable || !isGhApiRead({ command, args }),
  );
  return isWrite || hidesGhApi(command) ? ask(MESSAGES.ghApiNotRead) : null;
}

const judgeUnattendedGhApi = (command) =>
  findGhApiRuns(command).length > 0 || hidesGhApi(command) ? ask(MESSAGES.ghApiUnattended) : null;

/** With the dev present: only the form of a read that writes or runs a program asks. */
export const judgeReads = (command) => judgeFetch(command) ?? judgeGhApi(command);

/** In a session of next-loop.mjs, what could bring other accounts' text to /next asks too. */
export const judgeUnattendedReads = (command) =>
  judgeFetch(command) ?? judgeIssueComments(command) ?? judgeUnattendedGhApi(command);
