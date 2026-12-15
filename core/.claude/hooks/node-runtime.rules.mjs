// Pure decisions about the Node a project wants. No I/O here: node-runtime.mjs reads .nvmrc,
// package.json and the version managers' folders, and these functions decide.
import { NODE_MANAGERS, NODE_MESSAGES } from './node-runtime.constants.mjs';

const VERSION = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:\.[x*])?$/;
const COMPARATOR = /^(>=|<=|>|<|=)?(.+)$/;

/** "22", "v22.11", "22.x" → { parts: [22] or [22, 11], text }; "lts/*" → null. */
export function parseVersion(raw) {
  const match = VERSION.exec(String(raw).trim());
  if (!match) return null;
  const parts = match
    .slice(1)
    .filter((part) => part !== undefined)
    .map(Number);
  return { parts, text: parts.join('.') };
}

const compareParts = (left, right) => {
  for (let index = 0; index < 3; index += 1) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
};

const startsWith = ({ parts, prefix }) => prefix.every((part, index) => parts[index] === part);

const COMPARE = {
  '>=': (difference) => difference >= 0,
  '<=': (difference) => difference <= 0,
  '>': (difference) => difference > 0,
  '<': (difference) => difference < 0,
};

/** One engines comparator ("<23", ">=22.22.0", "22") as a test on version parts; null if unknown. */
const parseComparator = (token) => {
  const [, operator, rest] = COMPARATOR.exec(token) ?? [];
  const bound = parseVersion(rest ?? '');
  if (!bound) return null;
  const compare = operator ? COMPARE[operator] : undefined;
  if (compare) return (parts) => compare(compareParts(parts, bound.parts));
  return (parts) => startsWith({ parts, prefix: bound.parts });
};

/**
 * The `engines.node` range as a test on version parts: `||` alternatives of space-separated
 * comparators. A range it cannot read (tilde, caret, hyphen) is no constraint: the guard never
 * blocks on a guess.
 */
export function parseEngines(raw) {
  if (typeof raw !== 'string' || raw.trim() === '') return null;
  const alternatives = raw
    .split('||')
    .map((alternative) => alternative.trim().split(/\s+/).map(parseComparator));
  if (alternatives.flat().some((test) => test === null)) return null;
  return (parts) => alternatives.some((tests) => tests.every((test) => test(parts)));
}

/** @param {{ nvmrc: string | null, engines: string | null }} pin */
export function hasConstraint(pin) {
  return parseVersion(pin.nvmrc ?? '') !== null || parseEngines(pin.engines) !== null;
}

/** Whether a version satisfies the `.nvmrc` (as a prefix) and `engines.node` that could be read. */
export function satisfiesPin({ version, pin }) {
  const parsed = parseVersion(version);
  if (!parsed) return false;
  const nvmrc = parseVersion(pin.nvmrc ?? '');
  const engines = parseEngines(pin.engines);
  const matchesNvmrc = nvmrc === null || startsWith({ parts: parsed.parts, prefix: nvmrc.parts });
  return matchesNvmrc && (engines === null || engines(parsed.parts));
}

/** The highest installed Node that satisfies the pin, or null. */
export function pickCompatible({ candidates, pin }) {
  const compatible = candidates.filter(({ version }) => satisfiesPin({ version, pin }));
  const byVersion = (left, right) =>
    compareParts(parseVersion(right.version)?.parts ?? [], parseVersion(left.version)?.parts ?? []);
  return compatible.sort(byVersion)[0] ?? null;
}

/** What to install: the `.nvmrc` value, else the first version in `engines.node`. */
export function installTarget(pin) {
  const nvmrc = parseVersion(pin.nvmrc ?? '');
  if (nvmrc) return nvmrc.text;
  return /\d+/.exec(pin.engines ?? '')?.[0] ?? '';
}

/** How the pin reads in a message: ".nvmrc 22, engines >=22.22.0 <23". */
export function describePin(pin) {
  const parts = [];
  if (pin.nvmrc) parts.push(`.nvmrc ${pin.nvmrc.trim()}`);
  if (pin.engines) parts.push(`engines ${pin.engines}`);
  return parts.join(', ');
}

/** The install command of each manager found, or how to get one when there is none. */
export function installHint({ managerNames, wanted }) {
  const managers = NODE_MANAGERS.filter(({ name }) => managerNames.includes(name));
  if (managers.length === 0) return NODE_MESSAGES.noManager(wanted);
  return managers.map((manager) => manager.install(wanted)).join(' ou ');
}

/** `export PATH='<bin>':"$PATH"`, with the folder quoted for the shell. */
export function pathExport(bin) {
  const quoted = `'${bin.replaceAll("'", "'\\''")}'`;
  return `export PATH=${quoted}:"$PATH"\n`;
}
