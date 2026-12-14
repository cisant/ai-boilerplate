// Pure parts of the installer: argument parsing, placeholder filling and how an existing file stands
// against the template. apply.mjs does the I/O.
import { isAbsolute, relative } from 'node:path';

import {
  CI_NAME,
  CODEOWNERS_OWNER_COLUMN,
  DOTFILE_RENAMES,
  FILE_STATES,
  GATE_PATH,
  GITHUB_OWNER,
  LICENSE_EXCEPTIONS_END,
  MESSAGES,
  MODULE_CI_PLACEHOLDERS,
  MODULE_CI_TARGET,
  MODULE_GATE_LIST,
  MODULE_GATE_OWNERS,
  MODULE_LICENSE_TARGET,
  MODULE_LINT_FIELDS,
  MODULE_LINT_TARGET,
  MODULE_ROW_TARGETS,
  NO_MODULES,
  NPM_NAME,
  PLACEHOLDER,
} from './apply.constants.mjs';

const OPTIONS_WITH_VALUE = ['--target', '--owner', '--name', '--scope', '--modules'];

/** argv (without node and the script) → options, or { error }. */
export function parseArguments(argv) {
  const options = { dryRun: false, modules: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const option = argv[index] ?? '';
    if (option === '--dry-run') {
      options.dryRun = true;
      continue;
    }
    if (!OPTIONS_WITH_VALUE.includes(option)) return { error: MESSAGES.unknownOption(option) };
    const value = argv[index + 1] ?? '';
    index += 1;
    if (option === '--modules') {
      options.modules = value
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean);
      continue;
    }
    options[option.slice(2)] = value;
  }
  return options;
}

/**
 * Checks the options and fills the defaults. `targetName` is the folder name of the target.
 * @param {{ options: Record<string, unknown>, targetName: string, availableModules: string[] }} input
 */
export function resolveSettings({ options, targetName, availableModules }) {
  if (!options.target) return { error: MESSAGES.missingTarget };
  const name = String(options.name ?? targetName.toLowerCase());
  if (!NPM_NAME.test(name)) return { error: MESSAGES.invalidName(name) };
  const scope = String(options.scope ?? name);
  if (!NPM_NAME.test(scope)) return { error: MESSAGES.invalidScope(scope) };
  const owner = options.owner === undefined ? null : String(options.owner);
  if (owner !== null && !GITHUB_OWNER.test(owner)) return { error: MESSAGES.invalidOwner(owner) };
  const unknown = options.modules.find((module) => !availableModules.includes(module));
  if (unknown) return { error: MESSAGES.unknownModule(unknown, availableModules) };
  return { name, scope, owner, modules: options.modules, dryRun: options.dryRun };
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
    .filter(([key, rows]) => rows.length > 0 && existingPaths.includes(MODULE_ROW_TARGETS[key]))
    .map(([key, rows]) => ({ file: MODULE_ROW_TARGETS[key], rows }));
}

// Each block is an expression that gives an array of config objects, as codeStandards() does
const pushBlock = (block) => `config.push(...${block});`;

/**
 * The lines the modules add to eslint.config.mjs, merged by placeholder, or { error }.
 * @param {{ module: string, manifest: { lint?: { imports?: string[], blocks?: string[] } } }[]} modules
 */
export function collectModuleLint(modules) {
  const merged = { [MODULE_LINT_FIELDS.imports]: [], [MODULE_LINT_FIELDS.blocks]: [] };
  for (const { module, manifest } of modules) {
    const { imports = [], blocks = [], ...unknown } = manifest.lint ?? {};
    const [field] = Object.keys(unknown);
    if (field) return { error: MESSAGES.unknownLintField(module, field) };
    merged[MODULE_LINT_FIELDS.imports].push(...imports);
    merged[MODULE_LINT_FIELDS.blocks].push(...blocks.map(pushBlock));
  }
  return { lines: merged };
}

/** The module lint an eslint.config.mjs that already existed in the target did not get. */
export function lintToAddByHand({ moduleLint, existingPaths }) {
  const lines = Object.values(moduleLint).flat();
  if (lines.length === 0 || !existingPaths.includes(MODULE_LINT_TARGET)) return [];
  return [{ file: MODULE_LINT_TARGET, lines }];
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

/** The module CI a workflow that already existed in the target did not get. */
export function ciToAddByHand({ moduleCi, existingPaths }) {
  const lines = Object.values(moduleCi).flat();
  if (lines.length === 0 || !existingPaths.includes(MODULE_CI_TARGET)) return [];
  return [{ file: MODULE_CI_TARGET, lines }];
}

const isFilled = (value) => typeof value === 'string' && value.trim() !== '';

/**
 * The license exceptions of every module, each with its package and reason, or { error }.
 * @param {{ module: string, manifest: { licenseExceptions?: Array<{ package?: unknown, reason?: unknown }> } }[]} modules
 */
export function collectModuleLicenseExceptions(modules) {
  const exceptions = [];
  for (const { module, manifest } of modules) {
    for (const { package: name, reason } of manifest.licenseExceptions ?? []) {
      if (!isFilled(name) || !isFilled(reason)) return { error: MESSAGES.incompleteLicenseException(module) };
      exceptions.push({ package: name, reason });
    }
  }
  return { exceptions };
}

/**
 * The license policy with the module exceptions after the core's own, laid out as Prettier writes
 * it, so the project's format check passes.
 */
export function addLicenseExceptions({ text, exceptions }) {
  if (exceptions.length === 0) return text;
  const entries = exceptions.map((exception) => `    ${JSON.stringify(exception, null, 2).replaceAll('\n', '\n    ')}`);
  // A function, so a `$` in a reason is not read as a replacement pattern
  return text.replace(LICENSE_EXCEPTIONS_END, () => `,\n${entries.join(',\n')}${LICENSE_EXCEPTIONS_END}`);
}

/** The license exceptions a policy that already existed in the target did not get. */
export function licenseToAddByHand({ exceptions, existingPaths }) {
  if (exceptions.length === 0 || !existingPaths.includes(MODULE_LICENSE_TARGET)) return [];
  return [{ file: MODULE_LICENSE_TARGET, exceptions }];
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

/** Each gate path as the gate:human list names it. */
export const gateListEntries = (paths) => paths.map((path) => `\`${path}\``);

/** The module gates the CODEOWNERS and gate lists that already existed in the target did not get. */
export function gatesToAddByHand({ paths, owner, existingPaths }) {
  if (paths.length === 0) return [];
  const owners = existingPaths.includes(MODULE_GATE_OWNERS.file)
    ? [MESSAGES.gateOwnersByHand({ file: MODULE_GATE_OWNERS.file, lines: gateOwnerLines({ paths, owner }) })]
    : [];
  const lists = MODULE_GATE_LIST.files
    .filter((file) => existingPaths.includes(file))
    .map((file) => MESSAGES.gateListByHand({ file, lines: gateListEntries(paths) }));
  return [...owners, ...lists];
}

/**
 * The values each {{PLACEHOLDER}} becomes. OWNER stays a placeholder when none was given.
 * `moduleLines`: the lines modules add, by placeholder (table rows, lint and CI), each appended on its own line.
 * `gatePaths`: the paths modules add as gates, a CODEOWNERS line each and an entry each in the gate lists.
 */
export function placeholderValues({ settings, version, date, moduleLines, gatePaths = [] }) {
  const owner = settings.owner ?? '{{OWNER}}';
  const lines = { ...moduleLines, [MODULE_GATE_OWNERS.placeholder]: gateOwnerLines({ paths: gatePaths, owner }) };
  const lineValues = Object.fromEntries(
    Object.entries(lines).map(([key, values]) => [key, values.map((line) => `\n${line}`).join('')]),
  );
  return {
    ...lineValues,
    [MODULE_GATE_LIST.placeholder]: gateListEntries(gatePaths)
      .map((entry) => `, ${entry}`)
      .join(''),
    PROJECT_NAME: settings.name,
    NPM_SCOPE: settings.scope,
    OWNER: owner,
    DATE: date,
    BOILERPLATE_VERSION: version,
    MODULES: settings.modules.length > 0 ? settings.modules.join(', ') : NO_MODULES,
  };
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
 * The hash .boilerplate.json keeps for a file: the template output when the project now has it,
 * otherwise the record of the last apply, since the installer did not write the file.
 */
export function hashToRecord({ state, templateHash, appliedHash }) {
  const projectHasTemplateOutput = state === FILE_STATES.created || state === FILE_STATES.identical;
  return projectHasTemplateOutput ? templateHash : appliedHash;
}
