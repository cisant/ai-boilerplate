// Lint block of the installer's fixture module. The core does not set this rule, so a planted
// warning comment fails the lint only when the block reached eslint.config.mjs.
export const lintFixture = () => [{ rules: { 'no-warning-comments': 'error' } }];
