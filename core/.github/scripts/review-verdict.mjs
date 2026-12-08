#!/usr/bin/env node
// Turns the review report into the result of the `review` check (.github/workflows/ai-review.yml).
import { existsSync, readFileSync } from 'node:fs';

import { MISSING_REPORT_MESSAGE } from './review-verdict.constants.mjs';
import { readVerdict } from './review-verdict.rules.mjs';

const reportPath = process.argv[2];

if (!reportPath || !existsSync(reportPath)) {
  process.stderr.write(`${MISSING_REPORT_MESSAGE}\n`);
  process.exit(1);
}

const { approved, message } = readVerdict(readFileSync(reportPath, 'utf8'));
(approved ? process.stdout : process.stderr).write(`${message}\n`);
process.exit(approved ? 0 : 1);
