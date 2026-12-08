// Test code for .semgrep/code.yml. `ruleid:` marks a line the rule must flag, `ok:` one it must not.
// Not part of any package: excluded from lint, typecheck and the scan itself (semgrep --test only).
import * as childProcess from 'node:child_process';
import { exec, execFile, spawn } from 'node:child_process';
import { randomBytes, timingSafeEqual } from 'node:crypto';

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

export function verify(signature: string, expected: string) {
  // ruleid: timing-unsafe-secret-comparison
  if (signature === expected) return true;
  // ok: timing-unsafe-secret-comparison
  return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}
