// Test code for core/.semgrep/code.yml. `ruleid:` marks a line the rule must flag, `ok:` one it must
// not. It lives outside core/, so no project gets it: this repository's CI copies it next to the
// rules and runs semgrep --test.
import * as childProcess from 'node:child_process';
import { exec, execFile, spawn } from 'node:child_process';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { Prisma, type PrismaClient } from '@prisma/client';

export function run(branch: string, file: string) {
  // ruleid: shell-command-with-interpolation
  exec(`git checkout ${branch}`);
  // ruleid: shell-command-with-interpolation
  childProcess.execSync('cat ' + file);
  // ok: shell-command-with-interpolation
  execFile('git', ['checkout', branch]);

  // ruleid: spawn-with-shell
  spawn('git', ['checkout', branch], { shell: true });
  // ok: spawn-with-shell
  spawn('git', ['checkout', branch]);
}

export function tokens() {
  // ruleid: insecure-random-secret
  const resetToken = Math.random().toString(36).slice(2);
  // ok: insecure-random-secret
  const sessionToken = randomBytes(32).toString('hex');
  // ok: insecure-random-secret
  const jitter = Math.random() * 100;
  return { resetToken, sessionToken, jitter };
}

export async function rawSql(prisma: PrismaClient, email: string, column: string) {
  // ruleid: prisma-raw-sql-unsafe
  await prisma.$queryRawUnsafe(`SELECT * FROM "User" WHERE email = '${email}'`);
  // ruleid: prisma-raw-sql-unsafe
  await prisma.$executeRawUnsafe('DELETE FROM "User" WHERE email = $1', email);

  // ruleid: prisma-raw-sql-built-string
  await prisma.$queryRaw(`SELECT * FROM "User" WHERE email = '${email}'`);
  // ruleid: prisma-raw-sql-built-string
  await prisma.$executeRaw('DELETE FROM "User" WHERE email = ' + email);
  // ruleid: prisma-raw-sql-built-string
  const order = Prisma.raw(`"${column}"`);
  // ok: prisma-raw-sql-built-string
  await prisma.$queryRaw`SELECT * FROM "User" WHERE email = ${email} ORDER BY ${order}`;
  // ok: prisma-raw-sql-built-string
  await prisma.$executeRaw(Prisma.sql`DELETE FROM "User" WHERE email = ${email}`);
  // ok: prisma-raw-sql-unsafe
  await prisma.$queryRaw`SELECT 1`;
}

export function verify(signature: string, expected: string) {
  // ruleid: timing-unsafe-secret-comparison
  if (signature === expected) return true;
  // ok: timing-unsafe-secret-comparison
  return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}
