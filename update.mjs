#!/usr/bin/env node
// The merge half of updating a project already applied, called by the /update command. `plan`
// renders the template as the project applied it and as it is now, and merges three ways each file
// both the project and the template changed; `accept` copies an approved merge into the project and
// records it. Creating new files and overwriting the ones only the template changed is apply.mjs --update.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { FILE_STATES, HASH_ALGORITHM, MANIFEST_FILE } from './apply.constants.mjs';
import { classifyFile, destinationPath, listSection, updateOptions } from './apply.rules.mjs';
import {
  COMMANDS,
  CONFLICT_MARKER,
  DATE_ENV,
  FIXED_DATE_IMPORT,
  MAX_CONFLICTS,
  MERGE_ACTIONS,
  MERGE_LABELS,
  MERGED_SECTIONS,
  MESSAGES,
  SOURCES,
  TREES,
  USAGE,
} from './update.constants.mjs';
import {
  followRenames,
  isInsideProject,
  matchesRecord,
  mergeAction,
  parseRenames,
  parseUpdateArguments,
  renamedPaths,
  searchUntil,
  splitRemoved,
} from './update.rules.mjs';

const BOILERPLATE_ROOT = dirname(fileURLToPath(import.meta.url));
const MODULES_DIR = join(BOILERPLATE_ROOT, 'modules');

const fail = (message) => {
  process.stderr.write(`${message}\n\n${USAGE}`);
  process.exit(1);
};

const parsed = parseUpdateArguments(process.argv.slice(2));
if (parsed.error) fail(parsed.error);

const target = resolve(parsed.options.target);
const out = resolve(parsed.options.out);
const manifestPath = join(target, MANIFEST_FILE);
if (!existsSync(manifestPath)) fail(MESSAGES.missingManifest(MANIFEST_FILE));
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const recorded = manifest.files ?? {};

const hashOf = (content) => createHash(HASH_ALGORITHM).update(content).digest('hex');
const git = (args) => spawnSync('git', ['-C', BOILERPLATE_ROOT, ...args], { encoding: 'utf8' });

const listFiles = (directory) =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });

// Path → hash of every file a render wrote, its own manifest left out
const hashTree = (root) =>
  existsSync(root)
    ? Object.fromEntries(
        listFiles(root)
          .map((path) => relative(root, path))
          .filter((path) => path !== MANIFEST_FILE)
          .map((path) => [path, hashOf(readFileSync(join(root, path)))]),
      )
    : {};

// Module → the project paths it writes, for each module of the boilerplate now that is not in `chosen`
const unchosenModuleFiles = ({ chosen, date }) => {
  if (!existsSync(MODULES_DIR)) return {};
  const modules = readdirSync(MODULES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !chosen.includes(entry.name))
    .map((entry) => ({ module: entry.name, files: join(MODULES_DIR, entry.name, 'files') }))
    .filter(({ files }) => existsSync(files));
  const destination = (files, path) => destinationPath({ relativePath: relative(files, path), values: { DATE: date } });
  return Object.fromEntries(
    modules.map(({ module, files }) => [module, listFiles(files).map((path) => destination(files, path))]),
  );
};

// Runs the installer at `root` into an empty `into`, with the project's parameters and its date
const render = ({ root, into, settings }) => {
  rmSync(into, { recursive: true, force: true });
  const { owner, name, scope, date, modules } = settings;
  const args = [
    '--import',
    FIXED_DATE_IMPORT,
    join(root, 'apply.mjs'),
    '--target',
    into,
    '--name',
    name,
    '--scope',
    scope,
    ...(owner === null ? [] : ['--owner', owner]),
    ...(modules.length > 0 ? ['--modules', modules.join(',')] : []),
  ];
  return spawnSync(process.execPath, args, { encoding: 'utf8', env: { ...process.env, [DATE_ENV]: date } });
};

// Renders a commit of the boilerplate, unpacked into --out and removed after use
const renderCommit = ({ commit, into, settings }) => {
  const sources = join(out, SOURCES);
  const root = join(sources, commit);
  mkdirSync(root, { recursive: true });
  const archive = join(sources, `${commit}.tar`);
  const packed = git(['archive', '--format=tar', `--output=${archive}`, commit]).status === 0;
  const unpacked = packed && spawnSync('tar', ['-xf', archive, '-C', root]).status === 0;
  const rendered = unpacked && render({ root, into, settings }).status === 0;
  rmSync(sources, { recursive: true, force: true });
  return rendered ? hashTree(into) : {};
};

// The base: the commit the manifest records, or the newest one whose render has every recorded hash
const findBase = (settings) => {
  const into = join(out, TREES.base);
  if (manifest.commit !== undefined) {
    const hashes = renderCommit({ commit: manifest.commit, into, settings });
    if (Object.keys(hashes).length === 0) return { message: MESSAGES.baseMissing(manifest.commit), hashes };
    return { commit: manifest.commit, message: MESSAGES.baseRecorded(manifest.commit), hashes };
  }
  const until = manifest.appliedAt === undefined ? [] : [`--before=${searchUntil(manifest.appliedAt)}`];
  const commits = git(['rev-list', ...until, 'HEAD']).stdout.split('\n').filter(Boolean);
  for (const commit of commits) {
    const hashes = renderCommit({ commit, into, settings });
    if (matchesRecord({ recorded, rendered: hashes })) return { commit, message: MESSAGES.baseFound(commit), hashes };
  }
  rmSync(into, { recursive: true, force: true });
  return { message: MESSAGES.baseNone, hashes: {} };
};

// Old project path → new, for each file git sees renamed in a commit since the base and still in the
// boilerplate; none without a base. Commit by commit, as git log --follow does: one diff of the base
// against HEAD would also pair a file removed with an unrelated one, added later, that looks alike
const renamedSince = ({ commit, date }) => {
  if (commit === undefined) return new Map();
  const args = ['log', '-M', '--diff-filter=R', '--name-status', '-z', '--format=', '--reverse', `${commit}..HEAD`];
  const log = git([...args, '--', 'core', 'modules']);
  const renames = followRenames(parseRenames(log.stdout)).filter(({ to }) => existsSync(join(BOILERPLATE_ROOT, to)));
  return renamedPaths({ renames, values: { DATE: date } });
};

// git merge-file of the project's file, the base and the template now, into merged/; true when clean
const mergeFile = (path) => {
  const result = spawnSync(
    'git',
    [
      'merge-file',
      '-p',
      ...MERGE_LABELS.flatMap((label) => ['-L', label]),
      join(target, path),
      join(out, TREES.base, path),
      join(out, TREES.template, path),
    ],
    { encoding: 'utf8' },
  );
  if (result.status === null || result.status > MAX_CONFLICTS) return null;
  const merged = join(out, TREES.merged, path);
  mkdirSync(dirname(merged), { recursive: true });
  writeFileSync(merged, result.stdout);
  return result.status === 0;
};

const plan = () => {
  const options = updateOptions({ options: parsed.options, manifest });
  if (options.error) fail(options.error);
  const owner = options.owner ?? null;
  const shared = { owner, name: options.name, scope: options.scope, date: options.date };
  rmSync(join(out, TREES.merged), { recursive: true, force: true });

  const templateRender = render({ root: BOILERPLATE_ROOT, into: join(out, TREES.template), settings: { ...shared, modules: options.modules } });
  if (templateRender.status !== 0) fail(MESSAGES.renderFailed(templateRender.stderr));
  const template = hashTree(join(out, TREES.template));
  const base = findBase({ ...shared, modules: manifest.modules ?? [] });

  const sections = { clean: [], conflicted: [], presumedClean: [], presumedConflicted: [], byHand: [], projectOnly: [] };
  for (const [path, templateHash] of Object.entries(template)) {
    const destination = join(target, path);
    if (!existsSync(destination)) continue;
    const appliedHash = recorded[path];
    const state = classifyFile({ templateHash, destinationHash: hashOf(readFileSync(destination)), appliedHash });
    if (state === FILE_STATES.projectChanged) sections.projectOnly.push(path);
    const action = mergeAction({ state, baseHash: base.hashes[path], appliedHash });
    if (action === null) continue;
    const clean = action === MERGE_ACTIONS.byHand ? null : mergeFile(path);
    if (clean === null) {
      sections.byHand.push(path);
      continue;
    }
    sections[MERGED_SECTIONS[action][clean ? 'clean' : 'conflicted']].push(path);
  }
  const { removed, moved } = splitRemoved({
    removed: Object.keys(recorded).filter((path) => !(path in template) && existsSync(join(target, path))),
    moduleFiles: unchosenModuleFiles({ chosen: options.modules, date: options.date }),
    renamed: renamedSince({ commit: base.commit, date: options.date }),
  });

  const report = [
    base.message,
    ...listSection(MESSAGES.cleanHeader(out), sections.clean),
    ...listSection(MESSAGES.conflictedHeader(out), sections.conflicted),
    ...listSection(MESSAGES.presumedCleanHeader(out), sections.presumedClean),
    ...listSection(MESSAGES.presumedConflictedHeader(out), sections.presumedConflicted),
    ...listSection(MESSAGES.byHandHeader(out), sections.byHand),
    ...listSection(MESSAGES.projectOnlyHeader, sections.projectOnly),
    ...Object.entries(moved).flatMap(([module, paths]) => listSection(MESSAGES.movedHeader(module), paths)),
    ...listSection(MESSAGES.removedHeader, removed),
  ];
  process.stdout.write(`${report.join('\n')}\n`);
};

const accept = () => {
  // Every path checked before any is written, so a refused one leaves the project as it was
  const merges = parsed.paths.map((path) => {
    if (!isInsideProject(path)) fail(MESSAGES.outsideFolder(path));
    const merged = join(out, TREES.merged, path);
    const template = join(out, TREES.template, path);
    if (!existsSync(merged) || !existsSync(template)) fail(MESSAGES.notMerged(path));
    const content = readFileSync(merged, 'utf8');
    if (CONFLICT_MARKER.test(content)) fail(MESSAGES.conflictsLeft(path));
    return { path, content, templateHash: hashOf(readFileSync(template)) };
  });
  for (const { path, content, templateHash } of merges) {
    writeFileSync(join(target, path), content);
    recorded[path] = templateHash;
  }
  writeFileSync(manifestPath, `${JSON.stringify({ ...manifest, files: recorded }, null, 2)}\n`);
  process.stdout.write(`${listSection(MESSAGES.acceptedHeader, parsed.paths).join('\n')}\n`);
};

if (parsed.command === COMMANDS.plan) plan();
if (parsed.command === COMMANDS.accept) accept();
