// Pure decision of the auditor's read-only Bash hook (readonly-bash.mjs reads stdin and exits).
// One literal command at a time: anything the shell would chain, redirect or expand is refused,
// because the check cannot see what the shell will run after it.
import {
  ENV_FILE_PATTERN,
  GIT_BLOCKED_OPTION_PREFIX,
  GIT_BLOCKED_OPTIONS,
  GIT_GREP_BLOCKED_LONG_OPTIONS,
  GIT_GREP_PAGER_SHORT_OPTION,
  GIT_READ_SUBCOMMANDS,
  LINE_BREAK_PATTERN,
  MESSAGES,
  OUTSIDE_REPOSITORY_PATTERN,
  PACKAGE_MANAGERS,
  READ_SCRIPTS,
  SCRIPT_RUNNERS,
  SHELL_SPECIAL_CHARS,
} from './readonly-bash.constants.mjs';

const allow = () => ({ allowed: true });
const deny = (reason) => ({ allowed: false, reason });

/** Splits a command into arguments as the shell would; null when anything is not a literal argument. */
export function tokenize(command) {
  if (LINE_BREAK_PATTERN.test(command)) return null;

  const tokens = [];
  let current = '';
  let hasToken = false;
  let quote = null;

  for (let index = 0; index < command.length; index += 1) {
    const char = command[index] ?? '';

    if (quote === "'" && char === "'") {
      quote = null;
      continue;
    }
    if (quote === "'") {
      current += char;
      continue;
    }

    if (quote === '"') {
      if (char === '$' || char === '`') return null;
      if (char === '"') {
        quote = null;
        continue;
      }
      if (char === '\\') {
        index += 1;
        if (index >= command.length) return null;
        current += command[index];
        continue;
      }
      current += char;
      continue;
    }

    if (SHELL_SPECIAL_CHARS.includes(char)) return null;
    // At the start of a word, ~ becomes the home folder and, in zsh, `=cmd` the program's path;
    // in the middle (`HEAD~1`, `--format=x`) they are literal.
    if ((char === '~' || char === '=') && !hasToken) return null;

    if (char === "'" || char === '"') {
      quote = char;
      hasToken = true;
      continue;
    }

    if (char === '\\') {
      index += 1;
      if (index >= command.length) return null;
      current += command[index];
      hasToken = true;
      continue;
    }

    if (char === ' ' || char === '\t') {
      if (hasToken) tokens.push(current);
      current = '';
      hasToken = false;
      continue;
    }

    current += char;
    hasToken = true;
  }

  if (quote !== null) return null;
  if (hasToken) tokens.push(current);
  return tokens;
}

const LONG_OPTION_MARK = '--';

const isBlockedGrepOption = (option) => {
  if (option.startsWith(LONG_OPTION_MARK)) {
    const [name = ''] = option.split('=');
    // `--` alone ends the options; anything longer may be an abbreviation git grep expands
    return (
      name.length > LONG_OPTION_MARK.length &&
      GIT_GREP_BLOCKED_LONG_OPTIONS.some((blocked) => blocked.startsWith(name))
    );
  }
  return option.startsWith('-') && option.includes(GIT_GREP_PAGER_SHORT_OPTION);
};

const checkGit = (args) => {
  const [subcommand = '', ...options] = args;
  if (!GIT_READ_SUBCOMMANDS.includes(subcommand)) return deny(MESSAGES.gitSubcommand(subcommand));

  const blockedOption = options.find(
    (option) =>
      GIT_BLOCKED_OPTIONS.includes(option) ||
      option.startsWith(GIT_BLOCKED_OPTION_PREFIX) ||
      (subcommand === 'grep' && isBlockedGrepOption(option)),
  );
  if (blockedOption) return deny(MESSAGES.gitOption(blockedOption));

  const outsidePath = options.find((option) => OUTSIDE_REPOSITORY_PATTERN.test(option));
  if (outsidePath) return deny(MESSAGES.outsidePath(outsidePath));

  const envFile = options.find((option) => ENV_FILE_PATTERN.test(option));
  if (envFile) return deny(MESSAGES.envFile(envFile));
  return allow();
};

const checkScript = (tokens) => {
  const runner = tokens.slice(0, -1).join(' ');
  const isReadScript = SCRIPT_RUNNERS.includes(runner) && READ_SCRIPTS.includes(tokens.at(-1) ?? '');
  return isReadScript ? allow() : deny(MESSAGES.script);
};

/** @returns {{ allowed: true } | { allowed: false, reason: string }} */
export function checkAuditorCommand(command) {
  if (typeof command !== 'string' || command.trim() === '') return deny(MESSAGES.empty);

  const tokens = tokenize(command);
  if (tokens === null) return deny(MESSAGES.shell);

  const [program, ...args] = tokens;
  if (program === undefined) return deny(MESSAGES.empty);
  if (PACKAGE_MANAGERS.includes(program)) return checkScript(tokens);
  if (program === 'git') return checkGit(args);
  return deny(MESSAGES.program(program));
}
