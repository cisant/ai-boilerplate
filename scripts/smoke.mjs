#!/usr/bin/env node
// End-to-end proof: applies the boilerplate to a throwaway project, installs it and runs that
// project's own gates. What passes here is what a new project gets on its first `pnpm verify`.
// Usage: node scripts/smoke.mjs [--modules a,b] [--keep]
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BOILERPLATE_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const keep = process.argv.includes('--keep');
const modulesIndex = process.argv.indexOf('--modules');
const modules = modulesIndex === -1 ? [] : ['--modules', process.argv[modulesIndex + 1] ?? ''];

const sandbox = mkdtempSync(join(tmpdir(), 'boilerplate-smoke-'));
const project = join(sandbox, 'smoke-app');

const step = ({ title, command, args, cwd = project }) => {
  process.stdout.write(`\n▶ ${title}\n`);
  const result = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (result.status === 0) return;
  process.stderr.write(`\n✖ ${title} failed. Project kept at ${project}\n`);
  process.exit(1);
};

step({
  title: 'apply',
  command: process.execPath,
  args: [join(BOILERPLATE_ROOT, 'apply.mjs'), '--target', project, '--owner', 'smoke-owner', ...modules],
  cwd: sandbox,
});
step({ title: 'git init', command: 'git', args: ['init', '-q', '-b', 'main'] });
step({
  title: 'no placeholder left',
  command: 'sh',
  args: ['-c', "! grep -rIn --exclude-dir=node_modules -E '\\{\\{[A-Z_]+\\}\\}' ."],
});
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

process.stdout.write(`\n✔ Smoke test passed${keep ? `. Project kept at ${project}` : ''}.\n`);
if (!keep) rmSync(sandbox, { recursive: true, force: true });
