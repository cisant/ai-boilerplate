#!/usr/bin/env node
// Entry of the commit-msg hook: reads the message file git passes and rejects a bad format.
import { readFileSync } from 'node:fs';

import { MESSAGES } from './commit-msg.constants.mjs';
import { findCommitMessageProblems } from './commit-msg.rules.mjs';

const messageFile = process.argv[2];
const problems = messageFile
  ? findCommitMessageProblems(readFileSync(messageFile, 'utf8'))
  : [MESSAGES.header];

if (problems.length > 0) {
  process.stderr.write(`Commit recusado:\n- ${problems.join('\n- ')}\n\n${MESSAGES.help}\n`);
  process.exit(1);
}
