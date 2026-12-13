// Reads what the project pins and which Node versions the version managers already installed.
// Shared by guard.mjs (PreToolUse) and node-env.mjs (SessionStart), so both pick the same Node.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';

import { NODE_MANAGERS } from './node-runtime.constants.mjs';
import {
  describePin,
  hasConstraint,
  installHint,
  installTarget,
  pickCompatible,
  satisfiesPin,
} from './node-runtime.rules.mjs';

const readText = (path) => (existsSync(path) ? readFileSync(path, 'utf8') : null);

const readEngines = (cwd) => {
  try {
    const engines = JSON.parse(readText(join(cwd, 'package.json')) ?? '{}').engines?.node;
    return typeof engines === 'string' ? engines : null;
  } catch {
    return null;
  }
};

/** `.nvmrc` and `engines.node` of the project at cwd; either may be null. */
export const readNodePin = (cwd) => ({
  nvmrc: readText(join(cwd, '.nvmrc'))?.trim() || null,
  engines: readEngines(cwd),
});

const managerRoot = ({ manager, home, env }) => {
  const fromEnv = env[manager.rootEnv];
  if (fromEnv && isAbsolute(fromEnv)) return fromEnv;
  return manager.defaultRoots.map((root) => join(home, root)).find((root) => existsSync(root)) ?? null;
};

const listVersions = (dir) => {
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  } catch {
    return [];
  }
};

/** Every manager found on this machine, with its installed Node versions that have a node binary. */
export const findManagers = ({ home, env }) =>
  NODE_MANAGERS.flatMap((manager) => {
    const root = managerRoot({ manager, home, env });
    if (!root) return [];
    const versionsDir = join(root, manager.versionsDir);
    const installs = listVersions(versionsDir)
      .map((version) => ({ version, bin: join(versionsDir, version, manager.binDir) }))
      .filter(({ bin }) => existsSync(join(bin, 'node')));
    return [{ name: manager.name, installs }];
  });

/**
 * What the session's commands need about Node: whether the active one is fine, else the installed
 * one to put first in PATH, else how to install one.
 * @param {{ cwd: string, home: string, env: Record<string, string | undefined>, activeVersion: string }} input
 */
export const resolveNode = ({ cwd, home, env, activeVersion }) => {
  const pin = readNodePin(cwd);
  if (!hasConstraint(pin) || satisfiesPin({ version: activeVersion, pin })) return { status: 'active' };
  const managers = findManagers({ home, env });
  const compatible = pickCompatible({ candidates: managers.flatMap(({ installs }) => installs), pin });
  if (compatible) return { status: 'installed', ...compatible };
  const hint = installHint({ managerNames: managers.map(({ name }) => name), wanted: installTarget(pin) });
  return { status: 'missing', wanted: describePin(pin), active: activeVersion, hint };
};
