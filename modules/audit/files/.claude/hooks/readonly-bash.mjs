#!/usr/bin/env node
// PreToolUse hook of the auditor-padroes agent (its frontmatter registers it, with `|| exit 2`):
// makes "read-only" a lock instead of a prompt instruction. Exit 2 blocks the call before the
// permission rules, in any session mode. Input it cannot read also blocks: when in doubt, the
// auditor does not run. A command that passes gets "allow", so `claude -p`, which refuses whatever
// would ask, does not lose a read outside the project's allow list (`git grep`). That approves
// nothing else: the deny and ask rules and the project guard (guard.mjs) still win over it.
import { readFileSync } from 'node:fs';

import { MESSAGES } from './readonly-bash.constants.mjs';
import { checkAuditorCommand } from './readonly-bash.rules.mjs';

const BLOCKED_EXIT_CODE = 2;

let command;
try {
  command = JSON.parse(readFileSync(0, 'utf8'))?.tool_input?.command;
} catch {
  command = undefined;
}

const result = checkAuditorCommand(command);
if (!result.allowed) {
  process.stderr.write(`${MESSAGES.prefix} ${result.reason}\n`);
  process.exit(BLOCKED_EXIT_CODE);
}
process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'allow',
      permissionDecisionReason: MESSAGES.allowed,
    },
  }),
);
