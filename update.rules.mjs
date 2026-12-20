// Pure parts of update.mjs: its arguments, which commits to search, and what to do with each file.
// update.mjs does the I/O.
import { isAbsolute } from 'node:path';

import { FILE_STATES } from './apply.constants.mjs';
import { parseOptions } from './apply.rules.mjs';
import {
  COMMANDS,
  DAY_MS,
  MERGE_ACTIONS,
  MESSAGES,
  SEARCH_DAYS_AFTER,
  UPDATE_OPTIONS_WITH_VALUE,
} from './update.constants.mjs';

/** argv (without node and the script) → { command, options, paths }, or { error }. */
export function parseUpdateArguments(argv) {
  const [command = '', ...rest] = argv;
  if (!Object.values(COMMANDS).includes(command)) return { error: MESSAGES.unknownCommand(command) };
  const parsed = parseOptions({ argv: rest, withValue: UPDATE_OPTIONS_WITH_VALUE, flags: [] });
  if (parsed.error) return parsed;
  const { positional: paths, ...options } = parsed;
  if (!options.target || !options.out) return { error: MESSAGES.missingFolders };
  if (command === COMMANDS.plan && paths.length > 0) return { error: MESSAGES.unexpectedPaths(paths) };
  if (command === COMMANDS.accept && paths.length === 0) return { error: MESSAGES.missingPaths };
  return { command, options, paths };
}

/** The latest commit time (git --before) worth searching for a project applied on `appliedAt`. */
export function searchUntil(appliedAt) {
  return new Date(Date.parse(`${appliedAt}T00:00:00Z`) + (1 + SEARCH_DAYS_AFTER) * DAY_MS).toISOString();
}

/**
 * Whether every file a commit renders that the manifest recorded has the recorded hash. A recorded
 * file the commit does not render (one the boilerplate removed later, or a stray file of the clone
 * that applied it, such as .DS_Store) is left out: it has no base either way.
 */
export function matchesRecord({ recorded, rendered }) {
  const shared = Object.keys(rendered).filter((path) => path in recorded);
  return shared.length > 0 && shared.every((path) => rendered[path] === recorded[path]);
}

/**
 * What plan does with a file both sides changed: merge it when the base is what was applied; merge
 * it on a presumed base when the manifest has no hash for it (the installer leaves out a file the
 * project already had) and the base commit renders it; otherwise leave it to compare by hand. null
 * for any other state.
 * @param {{ state: string, baseHash: string | undefined, appliedHash: string | undefined }} input
 */
export function mergeAction({ state, baseHash, appliedHash }) {
  if (state !== FILE_STATES.bothChanged) return null;
  if (baseHash === undefined) return MERGE_ACTIONS.byHand;
  if (appliedHash === undefined) return MERGE_ACTIONS.presumedMerge;
  return baseHash === appliedHash ? MERGE_ACTIONS.merge : MERGE_ACTIONS.byHand;
}

/** Whether a path given to accept stays inside the project. */
export function isInsideProject(path) {
  return path !== '' && !isAbsolute(path) && !path.split(/[\\/]/).includes('..');
}
