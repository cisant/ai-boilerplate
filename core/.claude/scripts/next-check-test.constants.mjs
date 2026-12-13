import { chmodSync, writeFileSync } from 'node:fs';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const NEXT_CHECK = join(dirname(fileURLToPath(import.meta.url)), 'next-check.mjs');

// Stands in for gh: answers each fixed read from an environment variable, or fails on FAKE_GH_FAIL.
const FAKE_GH = `#!/bin/sh
[ -n "$FAKE_GH_FAIL" ] && { echo "$FAKE_GH_FAIL" >&2; exit 1; }
case "$*" in
  *rules/branches/main*) printf '%s' "$FAKE_GH_RULES" ;;
  *branches/main*) printf '%s' "$FAKE_GH_BRANCH" ;;
  *contents/.sdd/PROJECT-BRIEF.md*) printf '%s' "$FAKE_GH_BRIEF" ;;
  *issues/*/events*) printf '%s' "$FAKE_GH_EVENTS" ;;
  *issues/*/comments*) printf '%s' "$FAKE_GH_COMMENTS" ;;
  "api user "*) printf '%s' "$FAKE_GH_USER" ;;
  *graphql*) printf '%s' "$FAKE_GH_EDITED" ;;
  *) exit 1 ;;
esac
`;

/** Writes the fake gh into `binDir` and returns an env that finds it first on PATH. */
export const fakeGhEnv = ({ binDir, baseEnv, answers }) => {
  const gh = join(binDir, 'gh');
  writeFileSync(gh, FAKE_GH);
  chmodSync(gh, 0o755);
  return { ...baseEnv, ...answers, PATH: `${binDir}${delimiter}${baseEnv.PATH ?? ''}` };
};

export const branchWith = ({ contexts, enforcement = 'everyone', enabled = true }) =>
  JSON.stringify({
    protected: enabled,
    protection: { enabled, required_status_checks: { enforcement_level: enforcement, contexts } },
  });

export const briefWith = (approversLine) =>
  `# Brief do projeto\n\n## Forma de trabalho\n\n${approversLine}\n- Orçamento do modo autônomo por issue: 1 hora e US$ 10.\n`;

export const PROTECTED = { FAKE_GH_BRANCH: branchWith({ contexts: ['ci-ok'] }), FAKE_GH_RULES: '[]' };
export const UNPROTECTED = {
  FAKE_GH_BRANCH: JSON.stringify({ protected: false, protection: { enabled: false } }),
  FAKE_GH_RULES: '[]',
};
export const RULESET_PROTECTED = {
  FAKE_GH_BRANCH: JSON.stringify({ protected: false, protection: { enabled: false } }),
  FAKE_GH_RULES: JSON.stringify([
    { type: 'required_status_checks', parameters: { required_status_checks: [{ context: 'ci-ok' }] } },
  ]),
};
