// code.md §9: raise it, never lower it
export const COVERAGE_FLOOR = 80;
export const METRICS = ['lines', 'functions', 'branches', 'statements'];

export const PACKAGE_MANIFEST = /^(apps|packages)\/[^/]+\/package\.json$/;
// Declaration files describe code that lives elsewhere; they have nothing to cover
export const TYPESCRIPT_SOURCE = /(?<!\.d)\.(ts|tsx|mts|cts)$/;
export const VITEST_CONFIGS = ['mts', 'ts', 'mjs', 'js', 'cts', 'cjs'].map(
  (extension) => `vitest.config.${extension}`,
);

export const GAPS = {
  noScript: 'sem o script "test:coverage" rodando vitest com --coverage',
  noConfig: `sem ${VITEST_CONFIGS[0]} (ou .ts, .mjs, .js) na pasta do pacote`,
  noThresholds: 'vitest.config sem coverage.thresholds escrito no próprio arquivo',
  lowMetric: (metric, value) =>
    `thresholds.${metric} ${value === undefined ? 'ausente' : `em ${value}`}, abaixo de ${COVERAGE_FLOOR}`,
};

export const MESSAGES = {
  ok: (count) =>
    `Piso de cobertura: ${count} pacotes com TypeScript conferidos, todos com test:coverage e o piso de ${COVERAGE_FLOOR}%.\n`,
  found: 'Pacotes ou apps com TypeScript sem o piso de cobertura (code.md §9):',
  fix: `Siga packages/eslint-config: "test:coverage": "vitest run --coverage" no package.json e, no vitest.config.mts, coverage.thresholds com ${METRICS.join(', ')} em ${COVERAGE_FLOOR} ou mais.`,
};
