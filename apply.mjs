#!/usr/bin/env node
// Installer: copies core/ and the chosen modules/ into a project, filling the placeholders.
// Never overwrites: a file that already exists in the target is left untouched and reported by
// what changed since it was applied.
import { createHash } from 'node:crypto';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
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
  MODULE_LICENSE_TARGET,
  MODULE_MANIFEST,
  USAGE,
} from './apply.constants.mjs';
import {
  addLicenseExceptions,
  ciToAddByHand,
  classifyFile,
  collectModuleCi,
  collectModuleGates,
  collectModuleLicenseExceptions,
  collectModuleLint,
  collectModuleRows,
  destinationPath,
  displayTarget,
  fillPlaceholders,
  gatesToAddByHand,
  hashToRecord,
  licenseToAddByHand,
  lintToAddByHand,
  parseArguments,
  placeholderValues,
  resolveSettings,
  rowsToAddByHand,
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
const settings = resolveSettings({ options, targetName: basename(target), availableModules: listModules() });
if (settings.error) fail(settings.error);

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
const collected = collectModuleRows(manifests);
if (collected.error) fail(collected.error);
const collectedLint = collectModuleLint(manifests);
if (collectedLint.error) fail(collectedLint.error);
const collectedCi = collectModuleCi(
  manifests.map(({ module, manifest }) => ({ module, ci: readModuleCi(module, manifest.ci) })),
);
if (collectedCi.error) fail(collectedCi.error);
const collectedLicenses = collectModuleLicenseExceptions(manifests);
if (collectedLicenses.error) fail(collectedLicenses.error);
const collectedGates = collectModuleGates(manifests);
if (collectedGates.error) fail(collectedGates.error);

const { version } = JSON.parse(readFileSync(join(BOILERPLATE_ROOT, 'package.json'), 'utf8'));
const values = placeholderValues({
  settings,
  version,
  date: new Date().toISOString().slice(0, 10),
  moduleLines: { ...collected.rows, ...collectedLint.lines, ...collectedCi.lines },
  gatePaths: collectedGates.paths,
});

const fillTemplate = ({ path, text }) => {
  const filled = fillPlaceholders({ text, values });
  if (path !== MODULE_LICENSE_TARGET) return filled;
  return addLicenseExceptions({ text: filled, exceptions: collectedLicenses.exceptions });
};

const sources = [
  join(BOILERPLATE_ROOT, 'core'),
  ...settings.modules.map((module) => join(MODULES_DIR, module, 'files')),
];

const hashOf = (content) => createHash(HASH_ALGORITHM).update(content).digest('hex');

// The hashes the last apply recorded. A manifest from before they were recorded, or one that does
// not parse, has none: each existing file is then compared by content alone.
const readAppliedHashes = () => {
  const path = join(target, MANIFEST_FILE);
  if (!existsSync(path)) return {};
  try {
    return JSON.parse(readFileSync(path, 'utf8')).files ?? {};
  } catch {
    return {};
  }
};

const appliedHashes = readAppliedHashes();

const copies = sources.flatMap((sourceRoot) =>
  listFiles(sourceRoot).map((source) => {
    const path = destinationPath({ relativePath: relative(sourceRoot, source), values });
    const destination = join(target, path);
    const content = fillTemplate({ path, text: readFileSync(source, 'utf8') });
    const templateHash = hashOf(content);
    const appliedHash = appliedHashes[path];
    const destinationHash = existsSync(destination) ? hashOf(readFileSync(destination)) : null;
    const state = classifyFile({ templateHash, destinationHash, appliedHash });
    return { source, destination, path, content, templateHash, appliedHash, state };
  }),
);

const pathsIn = (state) => copies.filter((copy) => copy.state === state).map(({ path }) => path);
const toCreate = copies.filter(({ state }) => state === FILE_STATES.created);

if (!settings.dryRun) {
  for (const { source, destination, content } of toCreate) {
    mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(destination, content);
    chmodSync(destination, statSync(source).mode);
  }
  const files = Object.fromEntries(
    copies
      .map(({ path, state, templateHash, appliedHash }) => [
        path,
        hashToRecord({ state, templateHash, appliedHash }),
      ])
      .filter(([, hash]) => hash !== undefined),
  );
  const manifest = { version, modules: settings.modules, appliedAt: values.DATE, files };
  writeFileSync(join(target, MANIFEST_FILE), `${JSON.stringify(manifest, null, 2)}\n`);
}

const identical = pathsIn(FILE_STATES.identical);
const projectChanged = pathsIn(FILE_STATES.projectChanged);
const templateChanged = pathsIn(FILE_STATES.templateChanged);
const bothChanged = pathsIn(FILE_STATES.bothChanged);
const listed = (header, paths) => (paths.length > 0 ? [header, ...paths.map((path) => `  ${path}`)] : []);

const report = [
  MESSAGES.done({ created: toCreate.length, existing: copies.length - toCreate.length, dryRun: settings.dryRun }),
];
if (identical.length > 0) report.push(MESSAGES.identical(identical.length));
if (projectChanged.length > 0) report.push(MESSAGES.projectChanged(projectChanged.length));
report.push(...listed(MESSAGES.templateChangedHeader, templateChanged));
report.push(...listed(MESSAGES.bothChangedHeader, bothChanged));
// An identical table, lint config, gate list, workflow or license policy already has the module
// lines; any other existing one may lack them
const existingPaths = [...projectChanged, ...templateChanged, ...bothChanged];
report.push(...rowsToAddByHand({ moduleRows: collected.rows, existingPaths }).map(MESSAGES.rowsByHand));
report.push(...lintToAddByHand({ moduleLint: collectedLint.lines, existingPaths }).map(MESSAGES.lintByHand));
report.push(...gatesToAddByHand({ paths: collectedGates.paths, owner: values.OWNER, existingPaths }));
report.push(...ciToAddByHand({ moduleCi: collectedCi.lines, existingPaths }).map(MESSAGES.ciByHand));
report.push(
  ...licenseToAddByHand({ exceptions: collectedLicenses.exceptions, existingPaths }).map(MESSAGES.licenseByHand),
);
if (settings.owner === null) report.push(MESSAGES.missingOwner);
if (!settings.dryRun) report.push(MESSAGES.nextSteps(displayTarget({ cwd: process.cwd(), target })));
process.stdout.write(`${report.join('\n')}\n`);
