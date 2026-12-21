// The trees `plan` writes under --out: the template as it was applied (base), as it is now
// (template), and the three-way merge of each file both the project and the template changed (merged)
export const TREES = { base: 'base', template: 'template', merged: 'merged' };
// Where `plan` unpacks a commit of the boilerplate, inside --out, removed after each use
export const SOURCES = '.sources';
// What `plan` does with a file both sides changed: merge it on the base that was applied, merge it
// on a presumed base (the manifest has no hash for it, and the base commit renders it), or leave it
// to compare by hand
export const MERGE_ACTIONS = { merge: 'merge', presumedMerge: 'presumedMerge', byHand: 'byHand' };
// The report section of a file `plan` merged, by its action and by whether it merged cleanly
export const MERGED_SECTIONS = {
  [MERGE_ACTIONS.merge]: { clean: 'clean', conflicted: 'conflicted' },
  [MERGE_ACTIONS.presumedMerge]: { clean: 'presumedClean', conflicted: 'presumedConflicted' },
};
// git merge-file's conflict markers name the project, the template as applied and the template now
export const MERGE_LABELS = ['project', 'applied', 'boilerplate'];
export const CONFLICT_MARKER = /^(<{7}|>{7}) /m;
// git merge-file exits with the number of conflicts, capped here; above it is an error
export const MAX_CONFLICTS = 127;
// A manifest without a commit is searched among the commits up to the day after it was applied:
// appliedAt is a UTC day, and the clone that applied it may have been a little behind main
export const SEARCH_DAYS_AFTER = 1;
export const DAY_MS = 24 * 60 * 60 * 1000;

// The installer of an old commit stamps {{DATE}} with today and has no --date: this frees it from
// the clock, so the base has the date the project was applied with
export const DATE_ENV = 'BOILERPLATE_DATE';
const FIXED_DATE_SOURCE = `const fixed = Date.parse(process.env.${DATE_ENV} + 'T12:00:00Z');
class FixedDate extends Date {
  constructor(...args) { super(...(args.length === 0 ? [fixed] : args)); }
  static now() { return fixed; }
}
globalThis.Date = FixedDate;`;
export const FIXED_DATE_IMPORT = `data:text/javascript,${encodeURIComponent(FIXED_DATE_SOURCE)}`;

// A file of the boilerplate the installer writes: under core/ or a module's files/, and the path
// it has in the project below that
export const SOURCE_ROOT = /^(?:core|modules\/[^/]+\/files)\/(?<path>.+)$/;
// The status git log --name-status gives a rename, with its similarity: R100, R091
export const RENAME_STATUS = /^R\d*$/;

export const COMMANDS = { plan: 'plan', accept: 'accept' };
export const UPDATE_OPTIONS_WITH_VALUE = ['--target', '--out', '--owner', '--name', '--scope', '--date', '--modules'];

export const USAGE = `Usage: update.mjs plan --target <project> --out <dir> [--owner ..] [--name ..] [--scope ..] [--date YYYY-MM-DD] [--modules a,b]
       update.mjs accept --target <project> --out <dir> <path>...

The merge half of updating a project already applied (the /update command calls it).

  plan    renders under <dir> the template as the project applied it (base/, from the commit
          .boilerplate.json records, or the one whose output has the hashes it records) and as it
          is now (template/), and merges three ways into merged/ each file both sides changed.
          A file .boilerplate.json has no hash for is merged on a presumed base: its version in
          base/, when there is one. A recorded file the template no longer renders is listed
          under the module that brings it now, when the project does not have that module,
          and with its new path when git sees it renamed since the base.
          Run it before apply.mjs --update, which records the new commit. The options are the
          ones apply.mjs --update takes
  accept  copies the approved merge of each <path> into the project and records it as up to date
`;

export const MESSAGES = {
  unknownCommand: (command) => `Unknown command "${command}": plan or accept.`,
  missingFolders: 'Missing --target or --out.',
  missingPaths: 'accept needs the paths to accept.',
  unexpectedPaths: (paths) => `plan takes no paths: ${paths.join(' ')}.`,
  missingManifest: (file) => `The target has no ${file}: apply the boilerplate first.`,
  outsideFolder: (path) => `"${path}" is not a path inside the project.`,
  notMerged: (path) => `"${path}" has no merge from plan: run plan first, or the file was not changed in both.`,
  conflictsLeft: (path) => `"${path}" still has conflict markers: resolve them before accepting.`,
  renderFailed: (detail) => `The template as it is now did not render:\n${detail}`,
  baseRecorded: (commit) => `Base: ${commit} (recorded in .boilerplate.json).`,
  baseFound: (commit) => `Base: ${commit} (found by the hashes .boilerplate.json recorded).`,
  baseMissing: (commit) =>
    `Base: none. .boilerplate.json records ${commit}, which this clone does not render: fetch it, or compare by hand.`,
  baseNone:'Base: none. No commit of the boilerplate gives the hashes .boilerplate.json recorded.',
  cleanHeader: (out) => `Merged without conflicts, in ${out}/merged (show each to the dev, then accept):`,
  conflictedHeader: (out) => `Merged with conflicts, marked in ${out}/merged (resolve, show to the dev, then accept):`,
  presumedCleanHeader: (out) =>
    `Merged without conflicts on a presumed base, in ${out}/merged (.boilerplate.json has no hash for them, so the base is the file in ${out}/base; show each to the dev, then accept):`,
  presumedConflictedHeader: (out) =>
    `Merged with conflicts on a presumed base, marked in ${out}/merged (.boilerplate.json has no hash for them, so the base is the file in ${out}/base; resolve, show to the dev, then accept):`,
  byHandHeader: (out) => `No base to merge (compare by hand with ${out}/template):`,
  projectOnlyHeader: 'Changed only in the project, kept as they are:',
  movedHeader: (module) =>
    `Now only in the module ${module}, which the project does not have (choosing it keeps them; without it, the dev decides whether to delete):`,
  removedHeader: 'No longer in the boilerplate (the dev decides whether to delete):',
  renamedPath: (from, to) => `${from} → ${to}`,
  acceptedHeader: 'Accepted, and recorded in .boilerplate.json:',
};
