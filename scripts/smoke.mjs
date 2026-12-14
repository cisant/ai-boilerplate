#!/usr/bin/env node
// End-to-end proof: applies the boilerplate to a throwaway project, installs it and runs that
// project's own gates. What passes here is what a new project gets on its first `pnpm verify`.
// It applies from a copy of what npm packs, which also holds the fixture modules (lint-fixture,
// ci-fixture).
// A module with a lint block also gets a planted violation that its block must fail, one with a CI
// job a planted test failure that pnpm test:e2e must report (playwright: the files that turn its
// job on and leave it off), one with a check in pnpm test:tooling
// a planted file it must fail (the database module's destructive migration), and a module with
// gates has each one checked in CODEOWNERS and the gate:human list. With and without code-style, a style violation, a
// commit message out of format and a package without the coverage floor show whether the style
// standard is on.
// Usage: node scripts/smoke.mjs [--modules a,b] [--keep]
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { copyBoilerplate } from './boilerplate-copy.mjs';

// A style rule of the code-style module (#125): only the module fails it, the core alone lets it pass
const STYLE_VIOLATION = {
  file: 'planted-style.mjs',
  content: 'export function doubled(value) {\n  let result = value * 2;\n  return result;\n}\n',
  ruleId: 'prefer-const',
};

// Per module with a lint block: a file it plants and the rule that must fail it. The web one sits
// in apps/, the only place its block lints.
const PLANTED_LINT = {
  'code-style': STYLE_VIOLATION,
  'lint-fixture': {
    file: 'planted.mjs',
    content: '// TODO: fails only through the module block\nexport const x = 1;\n',
    ruleId: 'no-warning-comments',
  },
  web: {
    file: 'apps/web/app/planted.jsx',
    content: 'export const Note = ({ html }) => <div dangerouslySetInnerHTML={{ __html: html }} />;\n',
    ruleId: 'web-security/no-raw-html',
  },
};

// Per module with a CI job: a failing test it plants and the text that must show in the failure of
// the project's pnpm test:e2e, the task the job runs.
const PLANTED_E2E = {
  'ci-fixture': {
    file: 'packages/ci-fixture/planted.test.mjs',
    content: "import { test } from 'node:test';\n\ntest('planted e2e failure', () => {\n  throw new Error('planted');\n});\n",
    marker: 'planted e2e failure',
  },
};

// Per module whose CI job turns on only for some files: the guard, a tracked file that must leave
// it off and one that must turn it on, checked with the detect command the CI runs (#131: the
// playwright job runs only for an app's Playwright config, never for a package's)
const PLANTED_GUARD = {
  playwright: {
    guard: 'playwright',
    off: 'packages/planted/playwright.config.ts',
    on: 'apps/planted/playwright.config.ts',
  },
};

// Per module with a check in scripts/*.test.mjs: a file it plants and the text that must show in the
// failure of the project's pnpm test:tooling, which pnpm verify runs. The file is removed afterwards.
const PLANTED_TOOLING = {
  // What Prisma generates for a renamed field, without the ADR marker (#123)
  database: {
    file: 'prisma/migrations/20261214000000_planted/migration.sql',
    content: 'ALTER TABLE "User" DROP COLUMN "name",\nADD COLUMN "fullName" TEXT;\n',
    marker: 'prisma/migrations/20261214000000_planted/migration.sql:1 → DROP',
  },
};

const keep = process.argv.includes('--keep');
const modulesIndex = process.argv.indexOf('--modules');
const moduleList = modulesIndex === -1 ? '' : (process.argv[modulesIndex + 1] ?? '');
const modules = moduleList === '' ? [] : ['--modules', moduleList];

const sandbox = mkdtempSync(join(tmpdir(), 'boilerplate-smoke-'));
const project = join(sandbox, 'smoke-app');
const applyScript = copyBoilerplate({ into: join(sandbox, 'boilerplate') });

const stepFailed = (title) => {
  process.stderr.write(`\n✖ ${title} failed. Project kept at ${project}\n`);
  process.exit(1);
};

const step = ({ title, command, args, cwd = project }) => {
  process.stdout.write(`\n▶ ${title}\n`);
  const result = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (result.status !== 0) stepFailed(title);
};

step({
  title: 'apply',
  command: process.execPath,
  args: [applyScript, '--target', project, '--owner', 'smoke-owner', ...modules],
  cwd: sandbox,
});
step({ title: 'git init', command: 'git', args: ['init', '-q', '-b', 'main'] });
step({
  title: 'no placeholder left',
  command: 'sh',
  args: ['-c', "! grep -rIn --exclude-dir=node_modules -E '\\{\\{[A-Z_]+\\}\\}' ."],
});

// Each gate a module declares is owned in CODEOWNERS and named in the contract's gate:human list
// (#114). pnpm verify then runs the project's own test that checks one against the other.
for (const module of moduleList.split(',').filter(Boolean)) {
  const manifest = JSON.parse(readFileSync(join(dirname(applyScript), 'modules', module, 'module.json'), 'utf8'));
  for (const gate of manifest.gates ?? []) {
    const title = `the ${module} gate ${gate} is in CODEOWNERS and in the gate:human list`;
    process.stdout.write(`\n▶ ${title}\n`);
    const owners = readFileSync(join(project, '.github', 'CODEOWNERS'), 'utf8');
    const contract = readFileSync(join(project, '.sdd', 'EXECUTION-CONTRACT.md'), 'utf8');
    if (!owners.includes(`\n/${gate} `) || !contract.includes(`\`${gate}\``)) stepFailed(title);
  }
}

step({ title: 'pnpm install', command: 'pnpm', args: ['install'] });

// Claude Code puts parallel sessions' worktrees in .claude/worktrees/: their files are not the
// project's and must not fail its gates (#101). Each planted file breaks one gate.
const worktree = join(project, '.claude', 'worktrees', 'parallel-session');
mkdirSync(worktree, { recursive: true });
writeFileSync(join(worktree, 'lint.ts'), 'export const value: any = eval("1");\n');
writeFileSync(join(worktree, 'format.ts'), 'export   const  unformatted={a:1}\n');
writeFileSync(join(worktree, 'README.md'), '[gone](missing.md)\n');
writeFileSync(join(worktree, 'hidden.ts'), `export const hidden = 'a${String.fromCodePoint(0x202e)}b';\n`);

step({ title: 'pnpm verify', command: 'pnpm', args: ['verify'] });
step({ title: 'pnpm test:coverage', command: 'pnpm', args: ['test:coverage'] });

// The guard reads tracked files, as on the CI runner: each planted file is added, then its folder,
// made only for it, taken away
const guardIsOn = (detect, file) => {
  mkdirSync(dirname(join(project, file)), { recursive: true });
  writeFileSync(join(project, file), 'export default {};\n');
  spawnSync('git', ['add', file], { cwd: project });
  const on = spawnSync('sh', ['-c', detect], { cwd: project }).status === 0;
  spawnSync('git', ['rm', '-q', '--cached', file], { cwd: project });
  rmSync(dirname(join(project, file)), { recursive: true, force: true });
  return on;
};

for (const [module, { guard, off, on }] of Object.entries(PLANTED_GUARD)) {
  if (!moduleList.split(',').includes(module)) continue;
  const manifest = JSON.parse(readFileSync(join(dirname(applyScript), 'modules', module, 'module.json'), 'utf8'));
  const detect = manifest.ci.detect[guard];
  const title = `the ${module} job stays off for ${off} and turns on for ${on}`;
  process.stdout.write(`\n▶ ${title}\n`);
  if (guardIsOn(detect, off) || !guardIsOn(detect, on)) stepFailed(title);
}

// A module's lint block reaches the project's lint (#70): what the block forbids fails it
for (const [module, { file, content, ruleId }] of Object.entries(PLANTED_LINT)) {
  if (!moduleList.split(',').includes(module)) continue;
  const title = `the ${module} lint block fails a planted violation`;
  process.stdout.write(`\n▶ ${title}\n`);
  mkdirSync(dirname(join(project, file)), { recursive: true });
  writeFileSync(join(project, file), content);
  const lint = spawnSync('pnpm', ['exec', 'eslint', file], { cwd: project, encoding: 'utf8' });
  process.stdout.write(lint.stdout);
  if (lint.status === 0 || !lint.stdout.includes(ruleId)) stepFailed(title);
}

// The style standard is the code-style module's (#125): without it, the core lets a style violation
// and a commit message out of format through, and with it the commit-msg hook refuses the message
// and pnpm test:tooling refuses a package without the coverage floor
const hasCodeStyle = moduleList.split(',').includes('code-style');
if (!hasCodeStyle) {
  const title = 'the core alone imposes no style rule';
  process.stdout.write(`\n▶ ${title}\n`);
  writeFileSync(join(project, STYLE_VIOLATION.file), STYLE_VIOLATION.content);
  const lint = spawnSync('pnpm', ['exec', 'eslint', STYLE_VIOLATION.file], { cwd: project, encoding: 'utf8' });
  process.stdout.write(lint.stdout);
  if (lint.status !== 0) stepFailed(title);
}

const commitTitle = hasCodeStyle
  ? 'the commit-msg hook refuses a message out of format'
  : 'the core alone checks no commit message';
process.stdout.write(`\n▶ ${commitTitle}\n`);
const commit = spawnSync(
  'git',
  ['-c', 'user.name=smoke', '-c', 'user.email=smoke@example.invalid', 'commit', '-q', '--allow-empty', '-m', 'mudanças'],
  { cwd: project, encoding: 'utf8' },
);
process.stdout.write(commit.stderr);
const commitAsExpected = hasCodeStyle
  ? commit.status !== 0 && commit.stderr.includes('Commit recusado')
  : commit.status === 0;
if (!commitAsExpected) stepFailed(commitTitle);

if (hasCodeStyle) {
  const title = 'pnpm test:tooling refuses a package without the coverage floor';
  process.stdout.write(`\n▶ ${title}\n`);
  mkdirSync(join(project, 'packages', 'planted'), { recursive: true });
  writeFileSync(join(project, 'packages', 'planted', 'package.json'), '{ "name": "planted", "private": true }\n');
  writeFileSync(join(project, 'packages', 'planted', 'index.ts'), 'export const planted = true;\n');
  const tooling = spawnSync('pnpm', ['test:tooling'], { cwd: project, encoding: 'utf8' });
  process.stdout.write(tooling.stdout);
  rmSync(join(project, 'packages', 'planted'), { recursive: true, force: true });
  if (tooling.status === 0 || !tooling.stdout.includes('packages/planted')) stepFailed(title);
}

// A module's CI job runs pnpm test:e2e, which pnpm verify also runs (#73): a planted failure fails it
for (const [module, { file, content, marker }] of Object.entries(PLANTED_E2E)) {
  if (!moduleList.split(',').includes(module)) continue;
  const title = `pnpm test:e2e fails a planted ${module} failure`;
  process.stdout.write(`\n▶ ${title}\n`);
  writeFileSync(join(project, file), content);
  const e2e = spawnSync('pnpm', ['test:e2e'], { cwd: project, encoding: 'utf8' });
  process.stdout.write(e2e.stdout);
  if (e2e.status === 0 || !e2e.stdout.includes(marker)) stepFailed(title);
}

// A module's check runs in pnpm test:tooling, which pnpm verify also runs: a planted file fails it
for (const [module, { file, content, marker }] of Object.entries(PLANTED_TOOLING)) {
  if (!moduleList.split(',').includes(module)) continue;
  const title = `pnpm test:tooling fails a planted ${module} violation`;
  process.stdout.write(`\n▶ ${title}\n`);
  mkdirSync(dirname(join(project, file)), { recursive: true });
  writeFileSync(join(project, file), content);
  const tooling = spawnSync('pnpm', ['test:tooling'], { cwd: project, encoding: 'utf8' });
  process.stdout.write(tooling.stdout);
  rmSync(join(project, file), { force: true });
  if (tooling.status === 0 || !tooling.stdout.includes(marker)) stepFailed(title);
}

process.stdout.write(`\n✔ Smoke test passed${keep ? `. Project kept at ${project}` : ''}.\n`);
if (!keep) rmSync(sandbox, { recursive: true, force: true });
