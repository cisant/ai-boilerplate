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
// Rows a module adds to a core table. Each placeholder sits at the end of the last row of the table
// in the file named here, so it vanishes without leaving a blank line when no module adds a row.
export const MODULE_ROW_TARGETS = {
  MODULE_CONTEXT_ROWS: '.sdd/knowledge/README.md',
  MODULE_PACKAGE_ROWS: '.sdd/MAP.md',
  MODULE_LOOKUP_ROWS: '.sdd/MAP.md',
  MODULE_LIMIT_ROWS: '.sdd/NON-FUNCTIONAL-REQUIREMENTS.md',
  MODULE_COST_ROWS: '.sdd/NON-FUNCTIONAL-REQUIREMENTS.md',
  MODULE_RETENTION_ROWS: '.sdd/NON-FUNCTIONAL-REQUIREMENTS.md',
  MODULE_PLAYBOOK_ROWS: '.sdd/knowledge/playbooks/README.md',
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
// Guard and job names go into YAML keys and a shell echo: plain names only
export const CI_NAME = /^[a-z][a-z0-9_-]*$/;
// License exceptions a module brings (module.json "licenseExceptions") go after the core's own, at
// the end of the policy's exceptions list, which closes the file.
export const MODULE_LICENSE_TARGET = '.github/license-policy.json';
export const LICENSE_EXCEPTIONS_END = '\n  ]\n}';
// Paths a module adds as gates (module.json "gates"): a line each in CODEOWNERS, and a name each in
// the gate:human list of the contract §3.2 and in the lists that mirror it. Both placeholders sit at
// the end of the last entry, so they vanish when no module declares a gate.
export const MODULE_GATE_OWNERS = { placeholder: 'MODULE_GATE_OWNERS', file: '.github/CODEOWNERS' };
export const MODULE_GATE_LIST = {
  placeholder: 'MODULE_GATE_LIST',
  files: ['.sdd/EXECUTION-CONTRACT.md', '.sdd/REVIEW-CONTRACT.md', '.sdd/knowledge/contexts/security.md'],
};
// A folder or file inside the project, as CODEOWNERS and the contract name it: no leading slash, no ..
export const GATE_PATH = /^(?!.*(^|\/)\.\.?(\/|$))[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*\/?$/;
// CODEOWNERS lines line up their owner at this column, as the core's own second block does
export const CODEOWNERS_OWNER_COLUMN = 29;

export const USAGE = `Usage: apply.mjs --target <dir> [--owner <github-user-or-team>] [--name <project>] [--scope <npm-scope>] [--modules a,b] [--dry-run]

Copies core/ (and the chosen modules/) into <dir>, filling the placeholders.
Never overwrites a file that already exists: conflicts are listed, the rest is copied.

  --target   project directory (created if missing)
  --owner    GitHub user or team that owns the gates (CODEOWNERS, gate:human)
  --name     project name, default: the target folder name
  --scope    npm scope of the internal packages, default: the project name
  --modules  comma-separated list from modules/, default: none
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
  rowsByHand: ({ file, rows }) =>
    `${file} already existed: add these rows to its table by hand:\n${rows.map((row) => `  ${row}`).join('\n')}`,
  unknownLintField: (module, field) =>
    `Module "${module}" has lint field "${field}", which is not one of: ${Object.keys(MODULE_LINT_FIELDS).join(', ')}.`,
  unknownCiField: (module, field) =>
    `Module "${module}" has CI field "${field}", which is not one of: ${MODULE_CI_FIELDS.join(', ')}.`,
  invalidCiName: (module, name) =>
    `Module "${module}" names a CI guard or job "${name}": use lowercase letters, digits, dash or underscore.`,
  missingCiJob: (module, file) => `Module "${module}" points a CI job to "${file}", which does not exist.`,
  ciByHand: ({ file, lines }) =>
    `${file} already existed: add the module CI by hand, in order: each output under the outputs of detect, each echo inside its step, each job before ci-ok, and each job name to the needs of ci-ok:\n${lines.join('\n')}`,
  incompleteLicenseException: (module) =>
    `Module "${module}" has a license exception without "package" or without "reason": each one names the package and why.`,
  licenseByHand: ({ file, exceptions }) =>
    `${file} already existed: add these exceptions to its "exceptions" by hand:\n${JSON.stringify(exceptions, null, 2)}`,
  lintByHand: ({ file, lines }) =>
    `${file} already existed: add the module lint by hand, each import after the codeStandards import and each push after \`const config = codeStandards(...)\`:\n${lines.map((line) => `  ${line}`).join('\n')}`,
  invalidGates: (module, gate) =>
    `Module "${module}" declares gate ${JSON.stringify(gate)}: "gates" is a list of paths inside the project, such as "packages/name/".`,
  gateOwnersByHand: ({ file, lines }) =>
    `${file} already existed: add these lines by hand, so the module gates need the owner's review:\n${lines.map((line) => `  ${line}`).join('\n')}`,
  gateListByHand: ({ file, lines }) =>
    `${file} already existed: add these paths to its list of gates (gate:human) by hand:\n${lines.map((line) => `  ${line}`).join('\n')}`,
  nextSteps: (target) => `Next steps, in order. An agent relaying them gives the dev only the next one and waits for its result:
  cd ${target}
  git init -b main            # if it is not a repository yet
  nvm use
  corepack enable
  pnpm install                # also activates .githooks/
  pnpm verify
  In Claude Code, run /bootstrap inicial, then /brainstorm (fills .sdd/PROJECT-BRIEF.md and drafts the first issues).`,
};
