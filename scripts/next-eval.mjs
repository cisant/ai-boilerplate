#!/usr/bin/env node
// The /next evaluation of VALIDATION.md: seeds the fixed issue set in a throwaway repository and
// turns a run (one `claude -p --output-format json` result per issue, plus the GitHub state after
// it) into the metrics table.
//   seed <owner/repo>   creates the contract labels and the issues of eval/next/issues.json, in order
//   report <run-dir>    reads <n>.json, issues.json and prs.json from the run folder
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  GH_ARGS,
  ISSUES_FILE,
  LABELS,
  MANIFEST_PATH,
  MESSAGES,
  PRS_FILE,
  USAGE,
  sessionFile,
} from './next-eval.constants.mjs';
import { buildRows, formatReport, issueNumberFromUrl } from './next-eval.rules.mjs';

const BOILERPLATE_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const manifestPath = join(BOILERPLATE_ROOT, MANIFEST_PATH);

const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    throw new Error(MESSAGES.badJson(file));
  }
};

const gh = ({ what, args }) => {
  const result = spawnSync('gh', args, { encoding: 'utf8' });
  if (result.status === 0) return result.stdout;
  const detail = result.error?.message || result.stderr.trim().split('\n')[0] || `status ${result.status}`;
  throw new Error(MESSAGES.ghFailed(what, detail));
};

const seed = (repo) => {
  for (const { name, color } of LABELS) gh({ what: `label ${name}`, args: GH_ARGS.label({ repo, name, color }) });
  for (const entry of readJson(manifestPath)) {
    const bodyFile = join(dirname(manifestPath), entry.body);
    const url = gh({ what: `issue ${entry.key}`, args: GH_ARGS.issue({ repo, bodyFile, ...entry }) });
    process.stdout.write(`${MESSAGES.seeded(issueNumberFromUrl(url), entry.key)}\n`);
  }
};

const report = (runDir) => {
  const issues = readJson(join(runDir, ISSUES_FILE));
  const numbers = issues.map((issue) => issue.number);
  const sessions = new Map(
    numbers
      .filter((number) => existsSync(join(runDir, sessionFile(number))))
      .map((number) => [number, readJson(join(runDir, sessionFile(number)))]),
  );
  const rows = buildRows({ manifest: readJson(manifestPath), issues, prs: readJson(join(runDir, PRS_FILE)), sessions });
  process.stdout.write(`${formatReport(rows)}\n`);
};

const COMMANDS = { seed, report };

const [command, argument] = process.argv.slice(2);
const run = Object.hasOwn(COMMANDS, command ?? '') ? COMMANDS[command] : null;
if (!run || !argument) {
  process.stderr.write(`${USAGE}\n`);
  process.exit(2);
}
try {
  run(argument);
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
}
