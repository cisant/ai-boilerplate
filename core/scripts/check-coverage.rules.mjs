import {
  COVERAGE_FLOOR,
  GAPS,
  METRICS,
  PACKAGE_MANIFEST,
  TYPESCRIPT_SOURCE,
  VITEST_CONFIGS,
} from './check-coverage.constants.mjs';

/** The folders of the apps and packages, from the repository's file list. */
export function listPackageDirs(files) {
  return files
    .filter((file) => PACKAGE_MANIFEST.test(file))
    .map((file) => file.slice(0, -'/package.json'.length));
}

/** Whether a package folder holds TypeScript source of its own. */
export function hasTypeScriptSource({ files, dir }) {
  return files.some((file) => file.startsWith(`${dir}/`) && TYPESCRIPT_SOURCE.test(file));
}

/** The first vitest config at the root of the package folder, if any. */
export function findVitestConfig({ files, dir }) {
  return VITEST_CONFIGS.map((name) => `${dir}/${name}`).find((path) => files.includes(path));
}

/**
 * The coverage thresholds written in a vitest config. Comments are dropped first, so a
 * commented-out block does not count; `100: true` is vitest's shorthand for every metric at 100.
 */
export function readThresholds(configText) {
  const code = configText.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const block = /thresholds\s*:\s*\{([^}]*)\}/.exec(code)?.[1];
  if (block === undefined) return undefined;
  if (/(^|[\s,{])['"]?100['"]?\s*:\s*true/.test(block)) {
    return Object.fromEntries(METRICS.map((metric) => [metric, 100]));
  }
  const written = [...block.matchAll(/\b(lines|functions|branches|statements)['"]?\s*:\s*(\d+(?:\.\d+)?)/g)];
  return Object.fromEntries(written.map(([, metric, value]) => [metric, Number(value)]));
}

/**
 * What keeps one package from enforcing the coverage floor (code.md §9). Empty when it complies.
 * @param {{ scripts: Record<string, string>, configText: string | undefined }} input
 */
export function findCoverageGaps({ scripts, configText }) {
  const script = scripts['test:coverage'] ?? '';
  const gaps = /\bvitest\b/.test(script) && /--coverage\b/.test(script) ? [] : [GAPS.noScript];
  if (configText === undefined) return [...gaps, GAPS.noConfig];

  const thresholds = readThresholds(configText);
  if (thresholds === undefined) return [...gaps, GAPS.noThresholds];

  const low = METRICS.filter((metric) => (thresholds[metric] ?? 0) < COVERAGE_FLOOR);
  return [...gaps, ...low.map((metric) => GAPS.lowMetric(metric, thresholds[metric]))];
}
