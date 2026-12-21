#!/usr/bin/env node
// Installer: copies core/ and the chosen modules/ into a project, filling the placeholders.
// Never overwrites a file the project changed: an existing file is reported by what changed since
// it was applied, and only --update writes over one, when the project still has what was applied.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  FILE_STATES,
  HASH_ALGORITHM,
  MANIFEST_FILE,
  MESSAGES,
  MODULE_MANIFEST,
  USAGE,
  WRITTEN_ON_APPLY,
  WRITTEN_ON_UPDATE,
} from './apply.constants.mjs';
import {
  ciToAddByHand,
  classifyFile,
  collectModuleCi,
  collectModuleGates,
  collectModuleLint,
  collectModuleRows,
  destinationPath,
  displayTarget,
  fillPlaceholders,
  gatesToAddByHand,
  hashToRecord,
  lintToAddByHand,
  listSection,
  manifestText,
  moduleLintLines,
  parseArguments,
  placeholderValues,
  refuseLicenseExceptions,
  resolveSettings,
  rowsToAddByHand,
  updateOptions,
} from './apply.rules.mjs';

const BOILERPLATE_ROOT = dirname(fileURLToPath(import.meta.url));
const MODULES_DIR = join(BOILERPLATE_ROOT, 'modules');

const fail = (message) => {
  process.stderr.write(`${message}\n\n${USAGE}`);
  process.exit(1);
};

const listFiles = (directory) =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });

const listModules = () =>
  existsSync(MODULES_DIR)
    ? readdirSync(MODULES_DIR, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && existsSync(join(MODULES_DIR, entry.name, 'files')))
        .map((entry) => entry.name)
    : [];

const options = parseArguments(process.argv.slice(2));
if (options.error) fail(options.error);

const target = resolve(String(options.target ?? ''));

// What the last apply recorded. A manifest that does not parse counts as none: each existing file is
// then compared by content alone.
const readManifest = () => {
  const path = join(target, MANIFEST_FILE);
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
};

const appliedManifest = readManifest();
const updated = options.update ? updateOptions({ options, manifest: appliedManifest }) : options;
if (updated.error) fail(updated.error);

const today = new Date().toISOString().slice(0, 10);
const settings = resolveSettings({
  options: updated,
  targetName: basename(target),
  availableModules: listModules(),
  today,
});
if (settings.error) fail(settings.error);
const writtenStates = options.update ? WRITTEN_ON_UPDATE : WRITTEN_ON_APPLY;

const readModuleManifest = (module) => {
  const path = join(MODULES_DIR, module, MODULE_MANIFEST);
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
};

// A module's CI jobs, each body read from the file module.json names, relative to the module folder
const readModuleCi = (module, ci) => {
  if (ci?.jobs === undefined) return ci;
  const jobs = Object.entries(ci.jobs).map(([name, file]) => {
    const path = join(MODULES_DIR, module, file);
    if (!existsSync(path)) fail(MESSAGES.missingCiJob(module, file));
    return [name, readFileSync(path, 'utf8')];
  });
  return { ...ci, jobs: Object.fromEntries(jobs) };
};

const manifests = settings.modules.map((module) => ({ module, manifest: readModuleManifest(module) }));
const refused = refuseLicenseExceptions(manifests);
if (refused.error) fail(refused.error);
const collected = collectModuleRows(manifests);
if (collected.error) fail(collected.error);
const collectedLint = collectModuleLint(manifests);
if (collectedLint.error) fail(collectedLint.error);
const collectedCi = collectModuleCi(
  manifests.map(({ module, manifest }) => ({ module, ci: readModuleCi(module, manifest.ci) })),
);
if (collectedCi.error) fail(collectedCi.error);
const collectedGates = collectModuleGates(manifests);
if (collectedGates.error) fail(collectedGates.error);

const { version, files: packedPaths } = JSON.parse(readFileSync(join(BOILERPLATE_ROOT, 'package.json'), 'utf8'));
const values = placeholderValues({
  settings,
  version,
  date: settings.date,
  moduleLines: { ...collected.rows, ...moduleLintLines(collectedLint), ...collectedCi.lines },
  gatePaths: collectedGates.paths,
});

const sources = [
  join(BOILERPLATE_ROOT, 'core'),
  ...settings.modules.map((module) => join(MODULES_DIR, module, 'files')),
];

const hashOf = (content) => createHash(HASH_ALGORITHM).update(content).digest('hex');

const git = (args, input) => spawnSync('git', ['-C', BOILERPLATE_ROOT, ...args], { encoding: 'utf8', input });

// Only a clone of its own answers for the boilerplate: a copy from npm has no history, and a copy
// inside another repository would answer for that repository.
const isOwnClone = () => {
  const toplevel = git(['rev-parse', '--show-toplevel']);
  return toplevel.status === 0 && realpathSync(toplevel.stdout.trim()) === realpathSync(BOILERPLATE_ROOT);
};
const ownClone = isOwnClone();

// The commit of the boilerplate being applied, the base of the next update's merge. Only with
// nothing changed in what it copies.
const boilerplateCommit = () => {
  if (!ownClone) return undefined;
  const changes = git(['status', '--porcelain', '--', 'package.json', ...packedPaths]);
  if (changes.status !== 0 || changes.stdout !== '') return undefined;
  return git(['rev-parse', 'HEAD']).stdout.trim();
};

// What the clone's git ignores (a .DS_Store, an editor's local settings, by any ignore file, the
// global one too) is not part of the boilerplate; a copy from npm comes without it already. Paths
// relative to the clone, which git echoes back as given.
const ignoredInClone = (paths) => {
  if (!ownClone) return new Set();
  const ignored = git(['check-ignore', '-z', '--stdin'], paths.join('\0'));
  return new Set(ignored.stdout.split('\0').filter(Boolean));
};

// A manifest from before the hashes were recorded has none
const appliedHashes = appliedManifest?.files ?? {};

const sourceFiles = sources.flatMap((sourceRoot) =>
  listFiles(sourceRoot).map((source) => ({ sourceRoot, source, fromRoot: relative(BOILERPLATE_ROOT, source) })),
);
const ignored = ignoredInClone(sourceFiles.map(({ fromRoot }) => fromRoot));

const copies = sourceFiles
  .filter(({ fromRoot }) => !ignored.has(fromRoot))
  .map(({ sourceRoot, source }) => {
    const path = destinationPath({ relativePath: relative(sourceRoot, source), values });
    const destination = join(target, path);
    const content = fillPlaceholders({ text: readFileSync(source, 'utf8'), values });
    const templateHash = hashOf(content);
    const appliedHash = appliedHashes[path];
    const destinationHash = existsSync(destination) ? hashOf(readFileSync(destination)) : null;
    const state = classifyFile({ templateHash, destinationHash, appliedHash });
    return { source, destination, path, content, templateHash, appliedHash, state };
  });

const pathsIn = (state) => copies.filter((copy) => copy.state === state).map(({ path }) => path);
const toCreate = copies.filter(({ state }) => state === FILE_STATES.created);
const toWrite = copies.filter(({ state }) => writtenStates.includes(state));

if (!settings.dryRun) {
  for (const { source, destination, content } of toWrite) {
    mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(destination, content);
    chmodSync(destination, statSync(source).mode);
  }
  const files = Object.fromEntries(
    copies
      .map(({ path, state, templateHash, appliedHash }) => [
        path,
        hashToRecord({ state, writtenStates, templateHash, appliedHash }),
      ])
      .filter(([, hash]) => hash !== undefined),
  );
  const { owner, name, scope, date } = settings;
  const manifest = {
    version,
    commit: boilerplateCommit(),
    parameters: { owner, name, scope, date },
    modules: settings.modules,
    // The modules the dev was offered and declined, offered again by the next /update as declined
    ...(settings.declined.length > 0 && { declinedModules: settings.declined }),
    appliedAt: today,
    files,
  };
  writeFileSync(join(target, MANIFEST_FILE), manifestText(manifest));
}

const identical = pathsIn(FILE_STATES.identical);
const projectChanged = pathsIn(FILE_STATES.projectChanged);
const templateChanged = pathsIn(FILE_STATES.templateChanged);
const bothChanged = pathsIn(FILE_STATES.bothChanged);

const report = [
  MESSAGES.done({ created: toCreate.length, existing: copies.length - toWrite.length, dryRun: settings.dryRun }),
];
if (identical.length > 0) report.push(MESSAGES.identical(identical.length));
if (projectChanged.length > 0) report.push(MESSAGES.projectChanged(projectChanged.length));
const headers = options.update
  ? { templateChanged: MESSAGES.overwrittenHeader(settings.dryRun), bothChanged: MESSAGES.mergeHeader }
  : { templateChanged: MESSAGES.templateChangedHeader, bothChanged: MESSAGES.bothChangedHeader };
report.push(...listSection(headers.templateChanged, templateChanged));
report.push(...listSection(headers.bothChanged, bothChanged));
// An identical or written table, lint config, CODEOWNERS or workflow has the module lines; any other
// existing one may lack them. Not on an update: update.mjs plan merges each file changed in both
// from the template, which has the lines, and one changed only in the project got the same lines
// when it was applied, since the template still renders what was applied.
const existingPaths = options.update ? [] : [...projectChanged, ...bothChanged, ...templateChanged];
report.push(...rowsToAddByHand({ moduleRows: collected.rows, existingPaths }).map(MESSAGES.rowsByHand));
report.push(...lintToAddByHand({ ...collectedLint, existingPaths }).map(MESSAGES.lintByHand));
report.push(...gatesToAddByHand({ paths: collectedGates.paths, owner: values.OWNER, existingPaths }));
report.push(...ciToAddByHand({ moduleCi: collectedCi.lines, existingPaths }).map(MESSAGES.ciByHand));
if (settings.owner === null) report.push(MESSAGES.missingOwner);
const nextSteps = options.update
  ? MESSAGES.updateNextSteps
  : MESSAGES.nextSteps(displayTarget({ cwd: process.cwd(), target }));
if (!settings.dryRun) report.push(nextSteps);
process.stdout.write(`${report.join('\n')}\n`);
