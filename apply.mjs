#!/usr/bin/env node
// Installer: copies core/ and the chosen modules/ into a project, filling the placeholders.
// Never overwrites: a file that already exists in the target is listed and left untouched.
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

import { MANIFEST_FILE, MESSAGES, MODULE_MANIFEST, USAGE } from './apply.constants.mjs';
import {
  collectModuleRows,
  destinationPath,
  fillPlaceholders,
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

const collected = collectModuleRows(
  settings.modules.map((module) => ({ module, manifest: readModuleManifest(module) })),
);
if (collected.error) fail(collected.error);

const { version } = JSON.parse(readFileSync(join(BOILERPLATE_ROOT, 'package.json'), 'utf8'));
const values = placeholderValues({
  settings,
  version,
  date: new Date().toISOString().slice(0, 10),
  moduleRows: collected.rows,
});

const sources = [
  join(BOILERPLATE_ROOT, 'core'),
  ...settings.modules.map((module) => join(MODULES_DIR, module, 'files')),
];

const copies = sources.flatMap((sourceRoot) =>
  listFiles(sourceRoot).map((source) => ({
    source,
    destination: join(target, destinationPath({ relativePath: relative(sourceRoot, source), values })),
  })),
);

const conflicts = copies.filter(({ destination }) => existsSync(destination));
const toCreate = copies.filter(({ destination }) => !existsSync(destination));

if (!settings.dryRun) {
  for (const { source, destination } of toCreate) {
    mkdirSync(dirname(destination), { recursive: true });
    writeFileSync(destination, fillPlaceholders({ text: readFileSync(source, 'utf8'), values }));
    chmodSync(destination, statSync(source).mode);
  }
  const manifest = { version, modules: settings.modules, appliedAt: values.DATE };
  writeFileSync(join(target, MANIFEST_FILE), `${JSON.stringify(manifest, null, 2)}\n`);
}

const report = [
  MESSAGES.done({ created: toCreate.length, conflicts: conflicts.length, dryRun: settings.dryRun }),
];
if (conflicts.length > 0) {
  report.push(
    MESSAGES.conflictsHeader,
    ...conflicts.map(({ destination }) => `  ${relative(target, destination)}`),
  );
}
const existingPaths = conflicts.map(({ destination }) => relative(target, destination));
report.push(...rowsToAddByHand({ moduleRows: collected.rows, existingPaths }).map(MESSAGES.rowsByHand));
if (settings.owner === null) report.push(MESSAGES.missingOwner);
if (!settings.dryRun) report.push(MESSAGES.nextSteps(relative(process.cwd(), target) || '.'));
process.stdout.write(`${report.join('\n')}\n`);
