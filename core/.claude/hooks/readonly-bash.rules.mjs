// Pure decision of the auditor's read-only Bash hook (readonly-bash.mjs reads stdin and exits).
import { parseGit, splitShell, stripPrefixes } from './guard.rules.mjs';
import {
  FIND_ACTIONS,
  NVM_ARGUMENTS,
  NVM_SETUP,
  PNPM_FLAGS_WITH_VALUE,
  READ_ONLY_GIT,
  READ_ONLY_PROGRAMS,
  READ_ONLY_SCRIPTS,
  UNSAFE_SHELL,
} from './readonly-bash.constants.mjs';

const isReadOnlyPnpm = (args) => {
  const words = [];
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (PNPM_FLAGS_WITH_VALUE.includes(arg)) {
      index += 1;
      continue;
    }
    if (!arg.startsWith('-')) words.push(arg);
  }
  const scripts = words[0] === 'run' ? words.slice(1) : words;
  return scripts.length > 0 && scripts.every((script) => READ_ONLY_SCRIPTS.includes(script));
};

const isNvmSetup = (words) =>
  NVM_SETUP.some((pattern) => pattern.test(words[0] ?? '')) &&
  words.slice(1).every((word) => NVM_ARGUMENTS.test(word));

/** Whether one simple command (already split from the line) only reads. */
export function isReadOnlySegment(segment) {
  const words = stripPrefixes(segment);
  const program = words[0] ?? '';
  const git = parseGit(segment);
  if (git) return READ_ONLY_GIT.includes(git.args[0] ?? '');
  if (program === 'pnpm') return isReadOnlyPnpm(words.slice(1));
  if (program === 'find') return !words.some((word) => FIND_ACTIONS.includes(word));
  if (READ_ONLY_PROGRAMS.includes(program)) return true;
  return isNvmSetup(words);
}

export function isReadOnlyCommand(command) {
  if (UNSAFE_SHELL.test(command.replace(/>\/dev\/null/g, ''))) return false;
  const segments = splitShell(command);
  return segments.length > 0 && segments.every(isReadOnlySegment);
}
