// Pure decisions for the PreToolUse guard. No I/O here: guard.mjs reads stdin, git and .nvmrc, and
// passes the facts in. Each function returns a verdict or null (no opinion).
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

import { COMMIT_SHA, ISSUE_NUMBER } from '../scripts/next-check.constants.mjs';
import {
  ADMIN_MERGE_FLAG,
  ASSIGNING_BUILTINS,
  BODY_FILE_FLAGS,
  BODY_FILE_INLINE,
  BUILT_BODY,
  CHECKED_MERGE_FLAGS,
  COMMAND_PREFIXES,
  COMMENT_ACTIONS,
  COMMENTS_FIELD,
  COMMENTS_FLAG,
  COMMENTS_SHORT,
  COMMIT_NO_VERIFY_SHORT,
  DEV_DECISION_LINE,
  ENV_ASSIGNMENT,
  ENV_EXAMPLE_PATTERN,
  ENV_FILE_IN_COMMAND,
  ENV_FILE_PATTERN,
  ENV_GLOB_PATTERN,
  ESCAPED_IN_DOUBLE_QUOTES,
  FILE_TOOLS,
  FORCE_PUSH_FLAGS,
  GATE_PATHS,
  GH_THREAD_COMMAND,
  HEREDOC,
  HIDDEN_CONTEXT_PATTERN,
  HIDDEN_PUSH_PATTERN,
  ISSUE_LABEL_ACTIONS,
  JSON_FLAG,
  LABEL_FLAG_INLINE,
  LABEL_FLAG_MENTION,
  LABEL_FLAGS,
  MATCH_HEAD_FLAG,
  MESSAGES,
  NO_VERIFY_FLAG,
  NODE_RUNTIMES,
  NVM_ACTIVATION,
  PACKAGE_RUNNERS,
  PRISMA_BLOCKED_SUBCOMMANDS,
  PRISMA_CONSENT_VARIABLE,
  PRISMA_DATA_LOSS_FLAGS,
  PRISMA_FLAGS_WITH_VALUE,
  PRISMA_PROGRAM,
  PROTECTED_BRANCHES,
  PUSH_ALL_FLAGS,
  PUSH_FLAGS_WITH_VALUE,
  READY_LABEL,
  REVIEW_WORKTREE_PREFIX,
  RG_EXEC_FLAG,
  SCOPED_READ_COMMANDS,
  SHELL_EXPANSION,
  SHELL_VARIABLE,
  SQUASH_FLAGS,
  STDIN_FILE,
  WRAPPED_COMMENT,
  WRITE_TOOLS,
} from './guard.constants.mjs';

const deny = (reason) => ({ decision: 'deny', reason });
const ask = (reason) => ({ decision: 'ask', reason });

/** Splits a command line into simple commands on unquoted ; & | and newlines, keeping quoted text whole. */
export function splitShell(command) {
  const segments = [];
  let tokens = [];
  let current = '';
  let quote = null;
  let hasToken = false;

  const endToken = () => {
    if (hasToken) tokens.push(current);
    current = '';
    hasToken = false;
  };
  const endSegment = () => {
    endToken();
    if (tokens.length > 0) segments.push(tokens);
    tokens = [];
  };

  for (let index = 0; index < command.length; index += 1) {
    const char = command[index];
    const next = command[index + 1];
    const isEscape =
      char === '\\' &&
      next !== undefined &&
      (quote === null || (quote === '"' && ESCAPED_IN_DOUBLE_QUOTES.includes(next)));
    if (isEscape) {
      index += 1;
      // The shell drops a backslash before a line break: the command goes on in the next line
      if (next === '\n') continue;
      current += next;
      hasToken = true;
      continue;
    }
    if (quote && char === quote) {
      quote = null;
      continue;
    }
    if (quote) {
      current += char;
      continue;
    }
    if (char === "'" || char === '"') {
      quote = char;
      hasToken = true;
      continue;
    }
    if (char === ';' || char === '&' || char === '|' || char === '\n') {
      endSegment();
      continue;
    }
    if (char === ' ' || char === '\t') {
      endToken();
      continue;
    }
    current += char;
    hasToken = true;
  }
  endSegment();
  return segments;
}

/** Drops `FOO=1`, `env`, `command`... so the first token is the program that runs. */
export function stripPrefixes(tokens) {
  let start = 0;
  while (start < tokens.length) {
    const token = tokens[start];
    if (!ENV_ASSIGNMENT.test(token) && !COMMAND_PREFIXES.includes(token)) break;
    start += 1;
  }
  return tokens.slice(start);
}

/** `git -C dir push ...` → { repoDir: 'dir', args: ['push', ...] }; anything else → null. */
export function parseGit(tokens) {
  const words = stripPrefixes(tokens);
  if (words[0] !== 'git') return null;
  let rest = words.slice(1);
  let repoDir = null;
  while (rest[0] === '-C' || rest[0] === '-c') {
    if (rest[0] === '-C') repoDir = rest[1] ?? null;
    rest = rest.slice(2);
  }
  return { repoDir, args: rest };
}

/** The git pushes in a command line, each with its flags, remote and refspecs. */
export function findPushes(command) {
  return splitShell(command)
    .map(parseGit)
    .filter((git) => git?.args[0] === 'push')
    .map(({ repoDir, args }) => {
      const flags = [];
      const positional = [];
      for (let index = 1; index < args.length; index += 1) {
        const arg = args[index];
        if (PUSH_FLAGS_WITH_VALUE.includes(arg)) {
          index += 1;
          continue;
        }
        if (arg.startsWith('-')) flags.push(arg);
        if (!arg.startsWith('-')) positional.push(arg);
      }
      return { repoDir, flags, remote: positional[0] ?? null, refspecs: positional.slice(1) };
    });
}

const branchName = ({ ref, currentBranch }) => {
  const name = ref === 'HEAD' ? currentBranch : ref;
  return (name ?? '').replace(/^refs\/heads\//, '');
};

/** Target branch of each refspec: `src:dst` goes to dst, `src` alone goes to src. */
export function pushTargets({ refspecs, currentBranch }) {
  return refspecs.map((spec) => {
    const withoutForce = spec.replace(/^\+/, '');
    const [source, destination] = withoutForce.split(':');
    return branchName({ ref: destination || source, currentBranch });
  });
}

/**
 * @param {{ push: ReturnType<typeof findPushes>[number], currentBranch: string | null, upstreamBranch: string | null }} input
 */
export function judgePush({ push, currentBranch, upstreamBranch }) {
  if (push.flags.some((flag) => PUSH_ALL_FLAGS.includes(flag))) return deny(MESSAGES.pushAll);
  if (push.flags.some((flag) => FORCE_PUSH_FLAGS.includes(flag))) return deny(MESSAGES.forcePush);
  if (push.refspecs.some((spec) => spec.startsWith('+'))) return deny(MESSAGES.forcePush);
  if (push.flags.includes(NO_VERIFY_FLAG)) return deny(MESSAGES.noVerify);

  const targets =
    push.refspecs.length > 0
      ? pushTargets({ refspecs: push.refspecs, currentBranch })
      : [currentBranch ?? '', upstreamBranch ?? ''];
  if (targets.some((target) => PROTECTED_BRANCHES.includes(target))) return deny(MESSAGES.pushMain);
  return null;
}

/** `git commit --no-verify` / `-n`, and pointing core.hooksPath away from .githooks. */
export function judgeGitBypass(command) {
  for (const segment of splitShell(command)) {
    const git = parseGit(segment);
    if (!git) continue;
    const [subcommand, ...args] = git.args;
    if (
      subcommand === 'commit' &&
      args.some((arg) => arg === NO_VERIFY_FLAG || COMMIT_NO_VERIFY_SHORT.test(arg))
    )
      return deny(MESSAGES.noVerify);
    const hooksPathIndex = args.indexOf('core.hooksPath');
    const isConfigChange =
      subcommand === 'config' && hooksPathIndex !== -1 && args.length > hooksPathIndex + 1;
    if (isConfigChange && args[hooksPathIndex + 1] !== '.githooks') return deny(MESSAGES.hooksPath);
  }
  return null;
}

export const isEnvFile = (path) => ENV_FILE_PATTERN.test(path) && !ENV_EXAMPLE_PATTERN.test(path);

export const mentionsEnvFile = (command) => ENV_FILE_IN_COMMAND.test(command);

/** The flags and arguments of each `gh pr merge` in a command line. */
export const findPrMerges = (command) =>
  splitShell(command)
    .map(stripPrefixes)
    .filter(([program, group, action]) => program === 'gh' && group === 'pr' && action === 'merge')
    .map((words) => words.slice(3));

/** `--admin` merges past the required checks: never. */
export const judgePrMergeFlags = (merges) =>
  merges.some((args) => args.includes(ADMIN_MERGE_FLAG)) ? deny(MESSAGES.adminMerge) : null;

/**
 * The PR and SHA of the one merge that next-check.mjs merge can check: a single
 * `gh pr merge <n> --squash --match-head-commit <full sha>`, with --delete-branch at most. Any other
 * shape (a second merge, another flag, no number) is null, and the guard asks.
 * @param {string[][]} merges
 * @returns {{ pr: string, sha: string } | null}
 */
export function findCheckedMerge(merges) {
  if (merges.length !== 1) return null;
  const args = (merges[0] ?? []).flatMap((arg) =>
    arg.startsWith(`${MATCH_HEAD_FLAG}=`) ? [MATCH_HEAD_FLAG, arg.slice(MATCH_HEAD_FLAG.length + 1)] : [arg],
  );
  const shaAt = args.indexOf(MATCH_HEAD_FLAG);
  if (shaAt === -1 || args.lastIndexOf(MATCH_HEAD_FLAG) !== shaAt) return null;
  const sha = args[shaAt + 1] ?? '';
  const rest = args.filter((_, index) => index !== shaAt && index !== shaAt + 1);
  const numbers = rest.filter((arg) => !arg.startsWith('-'));
  const flags = rest.filter((arg) => arg.startsWith('-'));
  const isChecked =
    COMMIT_SHA.test(sha) &&
    numbers.length === 1 &&
    ISSUE_NUMBER.test(numbers[0] ?? '') &&
    flags.some((flag) => SQUASH_FLAGS.includes(flag)) &&
    flags.every((flag) => CHECKED_MERGE_FLAGS.includes(flag));
  return isChecked ? { pr: numbers[0] ?? '', sha } : null;
}

export const looksLikeHiddenPush = (command) =>
  HIDDEN_CONTEXT_PATTERN.test(command) && HIDDEN_PUSH_PATTERN.test(command);

const labelValues = (args) =>
  args
    .flatMap((arg, index) => {
      if (LABEL_FLAGS.includes(arg)) return [args[index + 1] ?? ''];
      const inline = LABEL_FLAG_INLINE.exec(arg);
      return inline ? [inline[1] ?? ''] : [];
    })
    .flatMap((value) => value.split(','))
    .map((label) => label.trim().toLowerCase());

/** The labels each `gh issue edit` or `gh issue create` in a command line adds. */
export const findAddedIssueLabels = (command) =>
  splitShell(command)
    .map(stripPrefixes)
    .filter(
      ([program, group, ...rest]) =>
        program === 'gh' && group === 'issue' && rest.some((word) => ISSUE_LABEL_ACTIONS.includes(word)),
    )
    .flatMap((words) => labelValues(words.slice(2)));

const jsonFields = (args) =>
  args
    .flatMap((arg, index) => {
      if (arg === JSON_FLAG) return [args[index + 1] ?? ''];
      return arg.startsWith(`${JSON_FLAG}=`) ? [arg.slice(JSON_FLAG.length + 1)] : [];
    })
    .flatMap((value) => value.split(','))
    .map((field) => field.trim());

const readsComments = (args) =>
  args.some(
    (arg) => arg === COMMENTS_FLAG || arg.startsWith(`${COMMENTS_FLAG}=`) || COMMENTS_SHORT.test(arg),
  ) || jsonFields(args).includes(COMMENTS_FIELD);

/** `gh issue view` with the comments would show other accounts' comments to /next: it asks. */
export function judgeIssueComments(command) {
  const viewsComments = splitShell(command)
    .map(stripPrefixes)
    .some(
      ([program, group, ...rest]) =>
        program === 'gh' && group === 'issue' && rest.includes('view') && readsComments(rest),
    );
  return viewsComments ? ask(MESSAGES.issueComments) : null;
}

/** status:ready is set by an approver on GitHub, never by the agent; a label it cannot read asks. */
export function judgeReadyLabel(command) {
  const labels = findAddedIssueLabels(command);
  if (labels.includes(READY_LABEL)) return deny(MESSAGES.readyLabel);
  const isBuiltAtRunTime = labels.some((label) => SHELL_EXPANSION.test(label));
  const isHidden = HIDDEN_CONTEXT_PATTERN.test(command) && LABEL_FLAG_MENTION.test(command);
  return isBuiltAtRunTime || isHidden ? ask(MESSAGES.hiddenLabel) : null;
}

const findThreadCommands = (command) =>
  splitShell(command)
    .map(stripPrefixes)
    .filter(([program, group]) => program === 'gh' && (group === 'issue' || group === 'pr'));

const bodyFilesOf = (words) =>
  words.flatMap((word, index) => {
    if (BODY_FILE_FLAGS.includes(word)) return [words[index + 1] ?? ''];
    const inline = BODY_FILE_INLINE.exec(word);
    return inline ? [inline[1] ?? ''] : [];
  });

/** The files that the `gh issue` and `gh pr` commands of a command line publish as text. */
export const findBodyFiles = (command) => findThreadCommands(command).flatMap(bodyFilesOf);

const changesFolder = (command) =>
  splitShell(command).some((words) => ['cd', 'pushd'].includes(stripPrefixes(words)[0] ?? ''));

/**
 * The dev's answer to the AI review is never the agent's to write, inline or in a body file. A comment
 * whose text cannot be read here asks.
 * @param {{ command: string, bodies: { file: string, text: string | null }[] }} input
 */
export function judgeDevDecision({ command, bodies }) {
  if (!GH_THREAD_COMMAND.test(command)) return null;
  // The words too: there the shell's escapes are already gone
  const texts = [command, ...splitShell(command).flat(), ...bodies.map(({ text }) => text ?? '')];
  // NFC: a decomposed "ã" looks the same on GitHub and would not match
  if (texts.some((text) => DEV_DECISION_LINE.test(text.normalize('NFC')))) return deny(MESSAGES.devDecision);

  const comments = findThreadCommands(command).filter((words) =>
    words.some((word) => COMMENT_ACTIONS.includes(word)),
  );
  const isUnreadable = (file) => {
    if (file === STDIN_FILE) return !HEREDOC.test(command);
    if (!isAbsolute(file) && changesFolder(command)) return true;
    return !bodies.some((body) => body.file === file && body.text !== null);
  };
  const isHidden = comments.some(
    (words) => words.some((word) => BUILT_BODY.test(word)) || bodyFilesOf(words).some(isUnreadable),
  );
  return isHidden || WRAPPED_COMMENT.test(command) ? ask(MESSAGES.hiddenComment) : null;
}

/**
 * The arguments of each `ls` and `rg` in a command line that could name a path, and whether an `rg`
 * runs a program. Flags are skipped; a search pattern is kept, and resolving it finds nothing.
 */
export function findScopedReads(command) {
  const reads = splitShell(command)
    .map(stripPrefixes)
    .filter(([program]) => SCOPED_READ_COMMANDS.includes(program ?? ''));
  return {
    runsProgram: reads.some(
      ([program, ...args]) => program === 'rg' && args.some((arg) => RG_EXEC_FLAG.test(arg)),
    ),
    pathTokens: reads.flatMap(([, ...args]) => args.filter((arg) => !arg.startsWith('-'))),
  };
}

/** `~/x` and relative tokens become absolute; a token with a shell variable cannot: null. */
export function resolveReadPath({ token, cwd, home }) {
  if (SHELL_VARIABLE.test(token)) return null;
  if (token === '~' || token.startsWith(`~${sep}`)) return join(home, token.slice(1));
  if (token.startsWith('~')) return null;
  return resolve(cwd, token);
}

const isInside = ({ path, root }) => {
  const fromRoot = relative(root, path);
  return fromRoot === '' || (!fromRoot.startsWith('..') && !isAbsolute(fromRoot));
};

/** Inside the project, or inside a /review worktree next to it (`<raiz>/../review-<id>`). */
export function isInReadScope({ path, projectRoot }) {
  if (isInside({ path, root: projectRoot })) return true;
  const fromParent = relative(dirname(projectRoot), path);
  const [worktree] = fromParent.split(sep);
  return (
    isInside({ path, root: dirname(projectRoot) }) && (worktree ?? '').startsWith(REVIEW_WORKTREE_PREFIX)
  );
}

/** `rg --pre` runs a program; a read of an existing path outside the scope could publish it. */
export function judgeScopedReads({ runsProgram, outsidePath }) {
  if (runsProgram) return deny(MESSAGES.rgPre);
  if (outsidePath) return deny(MESSAGES.readOutsideProject(outsidePath));
  return null;
}

/** Whether a command line starts a Node runtime anywhere (and does not switch Node itself first). */
export function runsNode(command) {
  if (NVM_ACTIVATION.test(command)) return false;
  return splitShell(command).some((segment) => {
    const program = stripPrefixes(segment)[0] ?? '';
    return NODE_RUNTIMES.includes(program.split('/').at(-1) ?? '');
  });
}

const programName = (token) => token.split('/').at(-1) ?? '';

/** The arguments after each `prisma` a command line runs, directly or through a package runner. */
export function findPrismaRuns(command) {
  return splitShell(command)
    .map(stripPrefixes)
    .flatMap((words) => {
      const program = programName(words[0] ?? '');
      if (PRISMA_PROGRAM.test(program)) return [words.slice(1)];
      if (!PACKAGE_RUNNERS.includes(program)) return [];
      return words.flatMap((word, index) =>
        index > 0 && PRISMA_PROGRAM.test(programName(word)) ? [words.slice(index + 1)] : [],
      );
    });
}

const prismaPositionals = (args) =>
  args.filter(
    (arg, index) => !arg.startsWith('-') && !PRISMA_FLAGS_WITH_VALUE.includes(args[index - 1] ?? ''),
  );

/** reset, deploy, resolve, db push, db execute and the data-loss flags are the dev's to run. */
export function isDestructivePrismaRun(args) {
  const losesData = args.some((arg) =>
    PRISMA_DATA_LOSS_FLAGS.some((flag) => arg === flag || arg.startsWith(`${flag}=`)),
  );
  if (losesData) return true;
  const [group, action] = prismaPositionals(args);
  return PRISMA_BLOCKED_SUBCOMMANDS.includes(`${group} ${action}`);
}

const isConsentAssignment = (token) =>
  token === PRISMA_CONSENT_VARIABLE || token.startsWith(`${PRISMA_CONSENT_VARIABLE}=`);

/** `VAR=1 cmd`, `env VAR=1 cmd`, `export VAR=1`: assignments only, never the text of an argument. */
function setsPrismaConsent(segment) {
  const prefixLength = segment.length - stripPrefixes(segment).length;
  if (segment.slice(0, prefixLength).some(isConsentAssignment)) return true;
  const [program = '', ...args] = segment.slice(prefixLength);
  return ASSIGNING_BUILTINS.includes(program) && args.some(isConsentAssignment);
}

/** The Prisma CLI's destructive commands, by any runner, and turning off its own agent guard. */
export function judgePrismaCli(command) {
  if (splitShell(command).some(setsPrismaConsent)) return deny(MESSAGES.prismaConsent);
  if (findPrismaRuns(command).some(isDestructivePrismaRun)) return deny(MESSAGES.prismaCli);
  return null;
}

/**
 * @param {{ toolName: string, toolInput: Record<string, unknown> }} input
 */
export function judgeFileTool({ toolName, toolInput }) {
  const paths = [toolInput.file_path, toolInput.notebook_path, toolInput.path, toolInput.glob].filter(
    (value) => typeof value === 'string',
  );
  const globReachesEnv = typeof toolInput.glob === 'string' && ENV_GLOB_PATTERN.test(toolInput.glob);
  const touchesEnv = paths.some(isEnvFile) || globReachesEnv;
  // Grep (also in the settings.json matcher) serves Claude Code versions that still have that tool;
  // the others search through Bash, where mentionsEnvFile covers the command.
  const isFileTool = FILE_TOOLS.includes(toolName) || toolName === 'Grep';
  if (isFileTool && touchesEnv) return deny(MESSAGES.envFile);
  const editsGate =
    WRITE_TOOLS.includes(toolName) && paths.some((path) => GATE_PATHS.some((gate) => gate.test(path)));
  if (editsGate) return ask(MESSAGES.gateEdit);
  return null;
}

/**
 * Everything about a Bash command except the push target, which needs git state. `node` is what
 * node-runtime.mjs resolved: the active Node is fine, an installed one is first in the session's PATH
 * (node-env.mjs), or none fits.
 * @param {{ command: string, node: { status: string, wanted?: string, active?: string, hint?: string } }} input
 */
export function judgeBashCommand({ command, node }) {
  if (mentionsEnvFile(command)) return deny(MESSAGES.envFile);
  const bypass = judgeGitBypass(command) ?? judgePrismaCli(command);
  if (bypass) return bypass;
  const labelVerdict = judgeReadyLabel(command);
  if (labelVerdict) return labelVerdict;
  const isWrongNode = node.status === 'missing' && runsNode(command);
  if (isWrongNode) return deny(MESSAGES.nodeMissing(node));
  return null;
}
