#!/usr/bin/env node
// PreToolUse hook of the auditor-padroes agent (its frontmatter registers it): Bash runs only when
// every simple command in the line is on the read-only list. Anything else exits 2 and is blocked,
// including input that cannot be read (fails closed). The project guard (guard.mjs) still runs too.
import { readFileSync } from 'node:fs';

import { MESSAGE } from './readonly-bash.constants.mjs';
import { isReadOnlyCommand } from './readonly-bash.rules.mjs';

const block = () => {
  process.stderr.write(`${MESSAGE}\n`);
  process.exit(2);
};

let input = null;
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  block();
}
if (input?.tool_name !== 'Bash') process.exit(0);
if (!isReadOnlyCommand(String(input.tool_input?.command ?? ''))) block();
process.exit(0);
