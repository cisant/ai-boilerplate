#!/usr/bin/env node
// End-to-end proof: applies the boilerplate to a throwaway project, installs it and runs that
// project's own gates. What passes here is what a new project gets on its first `pnpm verify`.
// It applies from a copy of what npm packs, which also holds the fixture modules (lint-fixture).
// A module with a lint block also gets a planted violation that its block must fail, and a module
// with gates has each one checked in CODEOWNERS and the gate:human list.
// Usage: node scripts/smoke.mjs [--modules a,b] [--keep]
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { copyBoilerplate } from './boilerplate-copy.mjs';

// Per module with a lint block: a file it plants and the rule that must fail it. The web-next one
// sits in apps/, the only place its block lints.
const PLANTED_LINT = {
  'lint-fixture': {
    file: 'planted.mjs',
    content: '// TODO: fails only through the module block\nexport const x = 1;\n',
    ruleId: 'no-warning-comments',
  },
  'web-next': {
    file: 'apps/web/app/planted.jsx',
    content: 'export const Note = ({ html }) => <div dangerouslySetInnerHTML={{ __html: html }} />;\n',
    ruleId: 'web-security/no-raw-html',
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

process.stdout.write(`\n✔ Smoke test passed${keep ? `. Project kept at ${project}` : ''}.\n`);
if (!keep) rmSync(sandbox, { recursive: true, force: true });
