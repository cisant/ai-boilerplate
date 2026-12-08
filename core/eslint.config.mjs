// Single lint config for the whole repository. Modules add their blocks after codeStandards().
import { codeStandards } from '@{{NPM_SCOPE}}/eslint-config';

export default codeStandards({ rootDir: import.meta.dirname });
