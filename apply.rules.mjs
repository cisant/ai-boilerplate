// Pure parts of the installer: argument parsing, placeholder filling and how an existing file stands
// against the template. apply.mjs does the I/O.
import { isAbsolute, relative } from 'node:path';

import {
  CI_NAME,
  CODEOWNERS_OWNER_COLUMN,
  DATE,
  DOTFILE_RENAMES,
  FILE_STATES,
  GATE_PATH,
  GITHUB_OWNER,
  MANIFEST_FILE,
  MESSAGES,
  MODULE_CI_PLACEHOLDERS,
  MODULE_CI_PLACES,
  MODULE_CI_TARGET,
  MODULE_GATE_OWNERS,
  MODULE_LINT_FIELDS,
  MODULE_LINT_PLACES,
  MODULE_LINT_TARGET,
  MODULE_ROW_TARGETS,
  NO_MODULES,
  NPM_NAME,
  PARAMETERS,
  PLACEHOLDER,
  REMOVED_LICENSE_FIELD,
} from './apply.constants.mjs';

const APPLY_OPTIONS_WITH_VALUE = ['--target', '--owner', '--name', '--scope', '--date', '--modules', '--declined'];
const APPLY_FLAGS = ['--dry-run', '--update'];
// Options whose value is a comma-separated list of modules
const LIST_OPTIONS = ['--modules', '--declined'];

// --dry-run → dryRun
const optionKey = (option) => option.slice(2).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());

/**
 * argv → options, the words that are not options in `positional`, or { error }.
 * @param {{ argv: string[], withValue: string[], flags: string[] }} input
 */
export function parseOptions({ argv, withValue, flags }) {
  const options = { modules: [], positional: [], ...Object.fromEntries(flags.map((flag) => [optionKey(flag), false])) };
  for (let index = 0; index < argv.length; index += 1) {
    const option = argv[index] ?? '';
    if (flags.includes(option)) {
      options[optionKey(option)] = true;
      continue;
    }
    if (!option.startsWith('--')) {
      options.positional.push(option);
      continue;
    }
    if (!withValue.includes(option)) return { error: MESSAGES.unknownOption(option) };
    const value = argv[index + 1] ?? '';
    index += 1;
    if (LIST_OPTIONS.includes(option)) {
      options[optionKey(option)] = value
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean);
      continue;
    }
    options[optionKey(option)] = value;
  }
  return options;
}

/** argv (without node and the script) → the installer's options, or { error }. */
export function parseArguments(argv) {
  const parsed = parseOptions({ argv, withValue: APPLY_OPTIONS_WITH_VALUE, flags: APPLY_FLAGS });
  if (parsed.error) return parsed;
  const { positional, ...options } = parsed;
  const [stray] = positional;
  return stray === undefined ? options : { error: MESSAGES.unknownOption(stray) };
}

/**
 * The options of an update: the parameters and modules the manifest recorded, each parameter given
 * on the command line winning, and the given modules added to the recorded ones. A manifest from
 * before the parameters were recorded needs them given; {{DATE}} then falls back to the day it was
 * applied. The declined modules given replace the recorded ones, which carry over otherwise.
 * `manifest` is null when the target has none.
 * @param {{ options: Record<string, unknown> & { modules: string[], declined?: string[] }, manifest: { parameters?: Record<string, unknown>, modules?: string[], declinedModules?: string[], appliedAt?: string } | null }} input
 */
export function updateOptions({ options, manifest }) {
  if (manifest === null) return { error: MESSAGES.missingManifest(MANIFEST_FILE) };
  const recorded = manifest.parameters ?? {};
  const parameters = Object.fromEntries(PARAMETERS.map((name) => [name, options[name] ?? recorded[name]]));
  const missing = PARAMETERS.filter((name) => parameters[name] === undefined);
  if (missing.length > 0) return { error: MESSAGES.missingParameters(missing) };
  const declined = options.declined ?? manifest.declinedModules;
  return {
    ...options,
    ...parameters,
    date: options.date ?? recorded.date ?? manifest.appliedAt,
    modules: [...new Set([...(manifest.modules ?? []), ...options.modules])],
    ...(declined !== undefined && { declined }),
  };
}

/**
 * Checks the options and fills the defaults. `targetName` is the folder name of the target. An
 * owner of null is a project applied without one, whose {{OWNER}} stays.
 * @param {{ options: Record<string, unknown>, targetName: string, availableModules: string[], today: string }} input
 */
export function resolveSettings({ options, targetName, availableModules, today }) {
  if (!options.target) return { error: MESSAGES.missingTarget };
  const name = String(options.name ?? targetName.toLowerCase());
  if (!NPM_NAME.test(name)) return { error: MESSAGES.invalidName(name) };
  const scope = String(options.scope ?? name);
  if (!NPM_NAME.test(scope)) return { error: MESSAGES.invalidScope(scope) };
  const owner = options.owner === undefined || options.owner === null ? null : String(options.owner);
  if (owner !== null && !GITHUB_OWNER.test(owner)) return { error: MESSAGES.invalidOwner(owner) };
  const date = String(options.date ?? today);
  if (!DATE.test(date)) return { error: MESSAGES.invalidDate(date) };
  const declinedGiven = options.declined ?? [];
  const unknown = [...options.modules, ...declinedGiven].find((module) => !availableModules.includes(module));
  if (unknown) return { error: MESSAGES.unknownModule(unknown, availableModules) };
  // A module applied is no longer declined
  const declined = [...new Set(declinedGiven)].filter((module) => !options.modules.includes(module)).sort();
  return { name, scope, owner, date, modules: options.modules, declined, dryRun: options.dryRun };
}

/**
 * Rows the modules add to core tables, merged by placeholder, or { error }.
 * @param {{ module: string, manifest: { rows?: Record<string, string[]> } }[]} modules
 */
export function collectModuleRows(modules) {
  const merged = Object.fromEntries(Object.keys(MODULE_ROW_TARGETS).map((key) => [key, []]));
  for (const { module, manifest } of modules) {
    for (const [key, rows] of Object.entries(manifest.rows ?? {})) {
      if (!(key in merged)) return { error: MESSAGES.unknownRowTarget(module, key) };
      merged[key].push(...rows);
    }
  }
  return { rows: merged };
}

/** The core tables that already existed in the target, with the module rows they did not get. */
export function rowsToAddByHand({ moduleRows, existingPaths }) {
  return Object.entries(moduleRows)
    .filter(([key, rows]) => rows.length > 0 && existingPaths.includes(MODULE_ROW_TARGETS[key].file))
    .map(([key, rows]) => ({ ...MODULE_ROW_TARGETS[key], rows }));
}

// Each block is an expression that gives an array of config objects, as codeStandards() does
const pushBlock = (block) => `config.push(...${block});`;
const spreadBlock = (block) => `  ...${block},`;

/**
 * The imports and blocks the modules add to eslint.config.mjs, in module order, or { error }.
 * @param {{ module: string, manifest: { lint?: { imports?: string[], blocks?: string[] } } }[]} modules
 */
export function collectModuleLint(modules) {
  const merged = { imports: [], blocks: [] };
  for (const { module, manifest } of modules) {
    const { imports = [], blocks = [], ...unknown } = manifest.lint ?? {};
    const [field] = Object.keys(unknown);
    if (field) return { error: MESSAGES.unknownLintField(module, field) };
    merged.imports.push(...imports);
    merged.blocks.push(...blocks);
  }
  return merged;
}

/** The module lint as the template's placeholders take it, each block pushed after codeStandards(). */
export function moduleLintLines({ imports, blocks }) {
  return { [MODULE_LINT_FIELDS.imports]: imports, [MODULE_LINT_FIELDS.blocks]: blocks.map(pushBlock) };
}

// Each place with the lines that go there, the empty ones left out
const nonEmptyParts = (parts) => parts.filter(({ lines }) => lines.length > 0);

/**
 * The module lint an eslint.config.mjs that already existed in the target did not get, by where it
 * goes. Each block spread into the list of configs, since the project's file may not be the
 * template's `const config = codeStandards(...)`.
 */
export function lintToAddByHand({ imports, blocks, existingPaths }) {
  const parts = nonEmptyParts([
    { place: MODULE_LINT_PLACES.imports, lines: imports.map((line) => `  ${line}`) },
    { place: MODULE_LINT_PLACES.blocks, lines: blocks.map(spreadBlock) },
  ]);
  if (parts.length === 0 || !existingPaths.includes(MODULE_LINT_TARGET)) return [];
  return [{ file: MODULE_LINT_TARGET, parts }];
}

const ciOutputLine = (name) => `      ${name}: \${{ steps.detect.outputs.${name} }}`;
const ciDetectLine = ([name, check]) => `            echo "${name}=$(${check} && echo true || echo false)"`;
// A blank line before each job, its name at the jobs level and its body one level in
const ciJobLines = ([name, body]) => [
  '',
  `  ${name}:`,
  ...body
    .trimEnd()
    .split('\n')
    .map((line) => (line === '' ? '' : `    ${line}`)),
];
const ciNeedsLine = (name) => `      - ${name}`;

/**
 * The lines the modules add to the CI workflow, merged by placeholder, or { error }.
 * `ci.jobs` maps each job name to its body, already read from the module's file.
 * @param {{ module: string, ci?: { detect?: Record<string, string>, jobs?: Record<string, string> } }[]} modules
 */
export function collectModuleCi(modules) {
  const { outputs, detect, jobs, needs } = MODULE_CI_PLACEHOLDERS;
  const merged = { [outputs]: [], [detect]: [], [jobs]: [], [needs]: [] };
  for (const { module, ci } of modules) {
    const { detect: guards = {}, jobs: bodies = {}, ...unknown } = ci ?? {};
    const [field] = Object.keys(unknown);
    if (field) return { error: MESSAGES.unknownCiField(module, field) };
    const invalid = [...Object.keys(guards), ...Object.keys(bodies)].find((name) => !CI_NAME.test(name));
    if (invalid !== undefined) return { error: MESSAGES.invalidCiName(module, invalid) };
    merged[outputs].push(...Object.keys(guards).map(ciOutputLine));
    merged[detect].push(...Object.entries(guards).map(ciDetectLine));
    merged[jobs].push(...Object.entries(bodies).flatMap(ciJobLines));
    merged[needs].push(...Object.keys(bodies).map(ciNeedsLine));
  }
  return { lines: merged };
}

/** The module CI a workflow that already existed in the target did not get, by where it goes. */
export function ciToAddByHand({ moduleCi, existingPaths }) {
  const parts = nonEmptyParts(
    Object.entries(moduleCi).map(([placeholder, lines]) => ({ place: MODULE_CI_PLACES[placeholder], lines })),
  );
  if (parts.length === 0 || !existingPaths.includes(MODULE_CI_TARGET)) return [];
  return [{ file: MODULE_CI_TARGET, parts }];
}

/**
 * { error } for the first module whose module.json still brings license exceptions, otherwise {}.
 * @param {{ module: string, manifest: Record<string, unknown> }[]} modules
 */
export function refuseLicenseExceptions(modules) {
  const found = modules.find(({ manifest }) => REMOVED_LICENSE_FIELD in manifest);
  return found ? { error: MESSAGES.licenseExceptionsRemoved(found.module) } : {};
}

/**
 * The paths the modules add as gates, in module order, or { error }.
 * @param {{ module: string, manifest: { gates?: unknown } }[]} modules
 */
export function collectModuleGates(modules) {
  const paths = [];
  for (const { module, manifest } of modules) {
    const gates = manifest.gates ?? [];
    if (!Array.isArray(gates)) return { error: MESSAGES.invalidGates(module, gates) };
    const invalid = gates.find((gate) => typeof gate !== 'string' || !GATE_PATH.test(gate));
    if (invalid !== undefined) return { error: MESSAGES.invalidGates(module, invalid) };
    paths.push(...gates);
  }
  return { paths };
}

/** One CODEOWNERS line per gate path, the owner lined up with the core's own lines. */
export function gateOwnerLines({ paths, owner }) {
  return paths.map((path) => `${`/${path}`.padEnd(CODEOWNERS_OWNER_COLUMN - 1)} @${owner}`);
}

/** The module gates a CODEOWNERS that already existed in the target did not get. */
export function gatesToAddByHand({ paths, owner, existingPaths }) {
  if (paths.length === 0 || !existingPaths.includes(MODULE_GATE_OWNERS.file)) return [];
  return [MESSAGES.gateOwnersByHand({ file: MODULE_GATE_OWNERS.file, lines: gateOwnerLines({ paths, owner }) })];
}

/**
 * The values each {{PLACEHOLDER}} becomes. OWNER stays a placeholder when none was given.
 * `moduleLines`: the lines modules add, by placeholder (table rows, lint and CI), each appended on its own line.
 * `gatePaths`: the paths modules add as gates, a CODEOWNERS line each.
 */
export function placeholderValues({ settings, version, date, moduleLines, gatePaths = [] }) {
  const owner = settings.owner ?? '{{OWNER}}';
  const lines = { ...moduleLines, [MODULE_GATE_OWNERS.placeholder]: gateOwnerLines({ paths: gatePaths, owner }) };
  const lineValues = Object.fromEntries(
    Object.entries(lines).map(([key, values]) => [key, values.map((line) => `\n${line}`).join('')]),
  );
  return {
    ...lineValues,
    PROJECT_NAME: settings.name,
    NPM_SCOPE: settings.scope,
    OWNER: owner,
    DATE: date,
    BOILERPLATE_VERSION: version,
    MODULES: settings.modules.length > 0 ? settings.modules.join(', ') : NO_MODULES,
  };
}

/** A header and its paths, one per line, or nothing when there are none. */
export function listSection(header, paths) {
  return paths.length > 0 ? [header, ...paths.map((path) => `  ${path}`)] : [];
}

/** How to show the target in `cd`: relative while it is inside the current folder, absolute once it climbs out. */
export function displayTarget({ cwd, target }) {
  const fromCwd = relative(cwd, target);
  if (fromCwd === '') return '.';
  if (fromCwd.startsWith('..') || isAbsolute(fromCwd)) return target;
  return fromCwd;
}

/** Path of a template file inside the project: placeholders filled and dot files given their dot back. */
export function destinationPath({ relativePath, values }) {
  const filled = fillPlaceholders({ text: relativePath, values });
  const parts = filled.split('/');
  const fileName = parts.at(-1) ?? '';
  return [...parts.slice(0, -1), DOTFILE_RENAMES[fileName] ?? fileName].join('/');
}

/** Replaces the known placeholders; anything else that looks like one is left as is. */
export function fillPlaceholders({ text, values }) {
  return text.replace(PLACEHOLDER, (match, key) => values[key] ?? match);
}

/**
 * Where a template file stands in the project, by hash: what the template produces now, what the
 * project has (null when it has no such file) and what was recorded when the file was last applied
 * (undefined when there is no record, as in a project applied before hashes were recorded).
 * @param {{ templateHash: string, destinationHash: string | null, appliedHash: string | undefined }} input
 */
export function classifyFile({ templateHash, destinationHash, appliedHash }) {
  if (destinationHash === null) return FILE_STATES.created;
  if (destinationHash === templateHash) return FILE_STATES.identical;
  if (appliedHash === undefined) return FILE_STATES.bothChanged;
  if (destinationHash === appliedHash) return FILE_STATES.templateChanged;
  if (templateHash === appliedHash) return FILE_STATES.projectChanged;
  return FILE_STATES.bothChanged;
}

/**
 * The hash .boilerplate.json keeps for a file: the template output when the project now has it
 * (identical, or in a state the installer writes), otherwise the record of the last apply.
 * @param {{ state: string, writtenStates: string[], templateHash: string, appliedHash: string | undefined }} input
 */
export function hashToRecord({ state, writtenStates, templateHash, appliedHash }) {
  const projectHasTemplateOutput = state === FILE_STATES.identical || writtenStates.includes(state);
  return projectHasTemplateOutput ? templateHash : appliedHash;
}

/**
 * The text of .boilerplate.json, its files sorted by path. The order they were gathered in differs
 * between an apply, an --update and update.mjs accept, which appends; sorted, a run that changes no
 * hash changes no line. The default sort compares code units, the same on every machine and locale.
 * @param {{ files: Record<string, string> }} manifest
 */
export function manifestText(manifest) {
  const paths = Object.keys(manifest.files).toSorted();
  const files = Object.fromEntries(paths.map((path) => [path, manifest.files[path]]));
  return `${JSON.stringify({ ...manifest, files }, null, 2)}\n`;
}
