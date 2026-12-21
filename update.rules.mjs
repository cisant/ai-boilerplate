// Pure parts of update.mjs: its arguments, which commits to search, and what to do with each file.
// update.mjs does the I/O.
import { isAbsolute } from 'node:path';

import { FILE_STATES } from './apply.constants.mjs';
import { destinationPath, parseOptions } from './apply.rules.mjs';
import {
  COMMANDS,
  DAY_MS,
  MERGE_ACTIONS,
  MESSAGES,
  RENAME_STATUS,
  SEARCH_DAYS_AFTER,
  SOURCE_ROOT,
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

/** `git log --name-status -z --diff-filter=R` output → each rename, from the old path to the new, in its order. */
export function parseRenames(output) {
  const fields = output.split('\0').map((field) => field.replace(/^\n+/, ''));
  return fields.flatMap((field, index) =>
    RENAME_STATUS.test(field) ? [{ from: fields[index + 1] ?? '', to: fields[index + 2] ?? '' }] : [],
  );
}

/**
 * Joins the renames of one commit after another into one per file: A → B, then B → C, is A → C.
 * @param {{ from: string, to: string }[]} renames oldest first
 * @returns {{ from: string, to: string }[]}
 */
export function followRenames(renames) {
  const followed = renames.reduce((current, { from, to }) => {
    const origin = [...current].find(([, now]) => now === from)?.[0] ?? from;
    return current.set(origin, to);
  }, new Map());
  return [...followed].map(([from, to]) => ({ from, to }));
}

/** Path in the project of a file of the boilerplate, or null for one the installer does not write. */
export function projectPath({ sourcePath, values }) {
  const relativePath = SOURCE_ROOT.exec(sourcePath)?.groups?.path;
  return relativePath === undefined ? null : destinationPath({ relativePath, values });
}

/**
 * Old project path → new, for each rename of a file the installer writes that changes its path in
 * the project (one from the core to a module under the same path keeps it, and needs no entry).
 * @param {{ renames: { from: string, to: string }[], values: Record<string, string> }} input
 * @returns {Map<string, string>}
 */
export function renamedPaths({ renames, values }) {
  const pairs = renames.map(({ from, to }) => [
    projectPath({ sourcePath: from, values }),
    projectPath({ sourcePath: to, values }),
  ]);
  return new Map(pairs.filter(([from, to]) => from !== null && to !== null && from !== to));
}

/**
 * Splits the recorded files the template no longer renders: one a module the project does not have
 * brings now, under the same path or a new one, goes under that module, so the dev sees it moved
 * instead of left the boilerplate. A renamed file is shown with its new path, in either list.
 * @param {{ removed: string[], moduleFiles: Record<string, string[]>, renamed: Map<string, string> }}
 *   input the paths each module left out of the render would write, and the renames since the base
 * @returns {{ removed: string[], moved: Record<string, string[]> }}
 */
export function splitRemoved({ removed, moduleFiles, renamed }) {
  const nowAt = (path) => renamed.get(path) ?? path;
  const shown = (path) => (renamed.has(path) ? MESSAGES.renamedPath(path, nowAt(path)) : path);
  const moved = Object.entries(moduleFiles)
    .map(([module, paths]) => [module, removed.filter((path) => paths.includes(nowAt(path)))])
    .filter(([, paths]) => paths.length > 0);
  const inSomeModule = new Set(moved.flatMap(([, paths]) => paths));
  return {
    removed: removed.filter((path) => !inSomeModule.has(path)).map(shown),
    moved: Object.fromEntries(moved.map(([module, paths]) => [module, paths.map(shown)])),
  };
}

/** Whether a path given to accept stays inside the project. */
export function isInsideProject(path) {
  return path !== '' && !isAbsolute(path) && !path.split(/[\\/]/).includes('..');
}
