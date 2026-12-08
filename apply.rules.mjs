// Pure parts of the installer: argument parsing and placeholder filling. apply.mjs does the I/O.
import {
  DOTFILE_RENAMES,
  GITHUB_OWNER,
  MESSAGES,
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

/** The values each {{PLACEHOLDER}} becomes. OWNER stays a placeholder when none was given. */
export function placeholderValues({ settings, version, date }) {
  return {
    PROJECT_NAME: settings.name,
    NPM_SCOPE: settings.scope,
    OWNER: settings.owner ?? '{{OWNER}}',
    DATE: date,
    BOILERPLATE_VERSION: version,
    MODULES: settings.modules.length > 0 ? settings.modules.join(', ') : NO_MODULES,
  };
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
