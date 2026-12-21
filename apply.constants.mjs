export const PLACEHOLDER = /\{\{([A-Z_]+)\}\}/g;
export const NPM_NAME = /^[a-z0-9][a-z0-9._-]*$/;
// A user (`octocat`) or a team (`acme/platform`)
export const GITHUB_OWNER = /^[A-Za-z0-9-]+(\/[A-Za-z0-9._-]+)?$/;
export const MANIFEST_FILE = '.boilerplate.json';
// npm drops .gitignore and .npmrc when it packs a package (npx github:...), so they ship without the dot
export const DOTFILE_RENAMES = { gitignore: '.gitignore', npmrc: '.npmrc' };
export const NO_MODULES = 'nenhum';
export const MODULE_MANIFEST = 'module.json';
export const HASH_ALGORITHM = 'sha256';
// Where a template file stands in the project. On a reapply, "template changed" and "project changed"
// come from the hash .boilerplate.json recorded for the file when it was last applied.
export const FILE_STATES = {
  created: 'created',
  identical: 'identical',
  templateChanged: 'templateChanged',
  projectChanged: 'projectChanged',
  bothChanged: 'bothChanged',
};
// The files the installer writes: a new one always, and on --update also the one only the template
// changed, since the project still has what was applied
export const WRITTEN_ON_APPLY = [FILE_STATES.created];
export const WRITTEN_ON_UPDATE = [FILE_STATES.created, FILE_STATES.templateChanged];
// The value of {{DATE}}, recorded so an update fills it as the first apply did
export const DATE = /^\d{4}-\d{2}-\d{2}$/;
// The placeholder parameters an update must reuse: with other values every file would look changed
export const PARAMETERS = ['owner', 'name', 'scope'];
// Rows a module adds to a core table. Each placeholder sits at the end of the last row of the table
// in the file named here, under the heading named here, so it vanishes without leaving a blank line
// when no module adds a row.
export const MODULE_ROW_TARGETS = {
  MODULE_CONTEXT_ROWS: { file: '.sdd/knowledge/README.md', table: 'Pastas e gatilhos' },
  MODULE_PACKAGE_ROWS: { file: '.sdd/MAP.md', table: 'Apps e pacotes' },
  MODULE_LOOKUP_ROWS: { file: '.sdd/MAP.md', table: 'Onde procurar' },
  MODULE_LIMIT_ROWS: { file: '.sdd/NON-FUNCTIONAL-REQUIREMENTS.md', table: 'Limites' },
  MODULE_COST_ROWS: { file: '.sdd/NON-FUNCTIONAL-REQUIREMENTS.md', table: 'Custo' },
  MODULE_RETENTION_ROWS: { file: '.sdd/NON-FUNCTIONAL-REQUIREMENTS.md', table: 'Retenção' },
  MODULE_PLAYBOOK_ROWS: { file: '.sdd/knowledge/playbooks/README.md', table: 'Índice' },
};
// Lint a module adds to the root lint config (module.json "lint"): each field fills a placeholder
// that sits at the end of a line, so it vanishes when no module brings lint.
export const MODULE_LINT_TARGET = 'eslint.config.mjs';
export const MODULE_LINT_FIELDS = { imports: 'MODULE_LINT_IMPORTS', blocks: 'MODULE_LINT_BLOCKS' };
// CI a module adds to the core workflow (module.json "ci"): `detect` gives the guards, as output name
// and the shell test that turns it on, and `jobs` the job name and the file with its body. Each
// placeholder sits at the end of a line of the workflow, so it vanishes when no module brings CI.
export const MODULE_CI_TARGET = '.github/workflows/ci.yml';
export const MODULE_CI_FIELDS = ['detect', 'jobs'];
export const MODULE_CI_PLACEHOLDERS = {
  outputs: 'MODULE_CI_OUTPUTS',
  detect: 'MODULE_CI_DETECT',
  jobs: 'MODULE_CI_JOBS',
  needs: 'MODULE_CI_NEEDS',
};
// Where each placeholder sits in the core workflow, said to the dev who adds the module CI by hand
export const MODULE_CI_PLACES = {
  [MODULE_CI_PLACEHOLDERS.outputs]: 'Under the outputs of the job detect:',
  [MODULE_CI_PLACEHOLDERS.detect]: 'In the run of the step detect, with the other echo lines:',
  [MODULE_CI_PLACEHOLDERS.jobs]: 'Under jobs, before the job ci-ok:',
  [MODULE_CI_PLACEHOLDERS.needs]: 'In the needs of the job ci-ok:',
};
// Where each field of the module lint goes in a lint config that already existed. A block gives an
// array of configs, spread wherever the project lists its own, whatever shape the file has.
export const MODULE_LINT_PLACES = {
  imports: 'With the other imports:',
  blocks: 'In the list of configs the file exports, after the ones it has:',
};

// Each place and its lines, as the lists to add by hand print them
const partLines = (parts) => parts.flatMap(({ place, lines }) => [place, ...lines]).join('\n');
// Guard and job names go into YAML keys and a shell echo: plain names only
export const CI_NAME = /^[a-z][a-z0-9_-]*$/;
// A license exception is the project's, which installs the dependency (security.md §5): a module.json
// that still brings one is refused instead of silently dropped.
export const REMOVED_LICENSE_FIELD = 'licenseExceptions';
// Paths a module adds as gates (module.json "gates"): a line each in CODEOWNERS, the one list of the
// gates, which the contracts point to. The placeholder sits at the end of the last line, so it
// vanishes when no module declares a gate.
export const MODULE_GATE_OWNERS = { placeholder: 'MODULE_GATE_OWNERS', file: '.github/CODEOWNERS' };
// A folder or file inside the project, as CODEOWNERS names it: no leading slash, no ..
export const GATE_PATH = /^(?!.*(^|\/)\.\.?(\/|$))[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*\/?$/;
// CODEOWNERS lines line up their owner at this column, as the core's own second block does
export const CODEOWNERS_OWNER_COLUMN = 29;

export const USAGE = `Usage: apply.mjs --target <dir> [--owner <github-user-or-team>] [--name <project>] [--scope <npm-scope>] [--date YYYY-MM-DD] [--modules a,b] [--declined a,b] [--update] [--dry-run]

Copies core/ (and the chosen modules/) into <dir>, filling the placeholders.
Never overwrites a file that already exists: conflicts are listed, the rest is copied.

  --target   project directory (created if missing)
  --owner    GitHub user or team that owns the gates (CODEOWNERS, gate:human)
  --name     project name, default: the target folder name
  --scope    npm scope of the internal packages, default: the project name
  --date     value of {{DATE}} (the ADR dates), default: today
  --modules  comma-separated list from modules/, default: none
  --declined comma-separated list of the modules offered and not chosen, recorded in
             .boilerplate.json so the next /update offers them again as declined; "" clears it
  --update   update a project already applied: reuse the parameters, modules and declined modules
             .boilerplate.json recorded (--modules adds to them, --declined replaces the declined)
             and also overwrite the files changed only in the template. A file the project
             changed is never touched
  --dry-run  print what would be copied, write nothing
`;

export const MESSAGES = {
  missingTarget: 'Missing --target.',
  invalidName: (value) =>
    `Invalid --name "${value}": use lowercase letters, digits, dot, dash or underscore.`,
  invalidScope: (value) =>
    `Invalid --scope "${value}": use lowercase letters, digits, dot, dash or underscore.`,
  invalidOwner: (value) => `Invalid --owner "${value}": a GitHub user (octocat) or team (acme/platform).`,
  unknownModule: (name, available) =>
    `Unknown module "${name}". Available: ${available.length > 0 ? available.join(', ') : 'none yet'}.`,
  unknownOption: (option) => `Unknown option ${option}.`,
  invalidDate: (value) => `Invalid --date "${value}": use YYYY-MM-DD.`,
  missingManifest: (file) => `--update needs the ${file} of a project already applied, and the target has none.`,
  missingParameters: (names) =>
    `The manifest does not record ${names.map((name) => `--${name}`).join(', ')}: pass the values of the first apply (CODEOWNERS and package.json show them).`,
  mergeHeader: 'Changed in the project and in the template, left as they are (merge them with update.mjs):',
  overwrittenHeader: (dryRun) =>
    `${dryRun ? 'Would overwrite' : 'Overwrote'} the files changed only in the template since it was applied:`,
  missingOwner:
    'No --owner given: {{OWNER}} stays in CODEOWNERS, SECURITY.md and the brief. Fill it in, or run /bootstrap inicial, which lists leftovers.',
  done: ({ created, existing, dryRun }) =>
    `${dryRun ? 'Would create' : 'Created'} ${created} files${existing > 0 ? `; ${existing} already existed and were left untouched` : ''}.`,
  identical: (count) => `  ${count} identical to the template.`,
  projectChanged: (count) => `  ${count} changed only in the project: nothing to do.`,
  templateChangedHeader: 'Changed only in the template since it was applied (safe to copy the new version over):',
  bothChangedHeader:
    'Changed in the project and in the template, or with no record of what was applied (compare by hand):',
  unknownRowTarget: (module, key) =>
    `Module "${module}" adds rows to "${key}", which is not one of: ${Object.keys(MODULE_ROW_TARGETS).join(', ')}.`,
  rowsByHand: ({ file, table, rows }) =>
    `${file} already existed: add these rows by hand at the end of its table "${table}":\n${rows.map((row) => `  ${row}`).join('\n')}`,
  unknownLintField: (module, field) =>
    `Module "${module}" has lint field "${field}", which is not one of: ${Object.keys(MODULE_LINT_FIELDS).join(', ')}.`,
  unknownCiField: (module, field) =>
    `Module "${module}" has CI field "${field}", which is not one of: ${MODULE_CI_FIELDS.join(', ')}.`,
  invalidCiName: (module, name) =>
    `Module "${module}" names a CI guard or job "${name}": use lowercase letters, digits, dash or underscore.`,
  missingCiJob: (module, file) => `Module "${module}" points a CI job to "${file}", which does not exist.`,
  ciByHand: ({ file, parts }) =>
    `${file} already existed: add the module CI by hand, keeping the indentation:\n${partLines(parts)}`,
  licenseExceptionsRemoved: (module) =>
    `Module "${module}" has "${REMOVED_LICENSE_FIELD}", which the installer no longer takes: a license exception is the project's, which installs the dependency, recorded in its .github/license-policy.json (security.md §5). Remove the field from module.json.`,
  lintByHand: ({ file, parts }) => `${file} already existed: add the module lint by hand:\n${partLines(parts)}`,
  invalidGates: (module, gate) =>
    `Module "${module}" declares gate ${JSON.stringify(gate)}: "gates" is a list of paths inside the project, such as "packages/name/".`,
  gateOwnersByHand: ({ file, lines }) =>
    `${file} already existed: add these lines by hand at its end, so the module gates need the owner's review:\n${lines.map((line) => `  ${line}`).join('\n')}`,
  nextSteps: (target) => `Next steps, in order. An agent relaying them gives the dev only the next one and waits for its result:
  cd ${target}
  git init -b main            # if it is not a repository yet
  nvm use
  corepack enable
  pnpm install                # also activates .githooks/
  pnpm verify
  In Claude Code, run /bootstrap inicial, then /brainstorm (fills .sdd/PROJECT-BRIEF.md and drafts the first issues).`,
  updateNextSteps:
    'Next: merge the files changed in both (update.mjs plan, then accept), which brings the module lines too, then pnpm install and pnpm verify.',
};
