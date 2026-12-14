// Single lint config for the whole repository. Modules add their blocks after codeStandards(), and a
// block only adds rules: one that sets a rule the core sets replaces it for the files it matches.
import { codeStandards } from '@{{NPM_SCOPE}}/eslint-config';{{MODULE_LINT_IMPORTS}}

const config = codeStandards({ rootDir: import.meta.dirname });{{MODULE_LINT_BLOCKS}}

export default config;
