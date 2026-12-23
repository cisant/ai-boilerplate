// The fixed issue set of the /next evaluation (VALIDATION.md) and the files a run leaves behind.
export const MANIFEST_PATH = 'eval/next/issues.json';
export const ISSUES_FILE = 'issues.json';
export const PRS_FILE = 'prs.json';
export const sessionFile = (number) => `${number}.json`;

// The labels of the execution contract §3.2, with the colors /bootstrap used in the sandbox
export const LABELS = [
  { name: 'status:draft', color: 'cfd3d7' },
  { name: 'status:ready', color: '0e8a16' },
  { name: 'status:in-progress', color: 'fbca04' },
  { name: 'status:blocked', color: 'b60205' },
  { name: 'status:awaiting-approval', color: '5319e7' },
  { name: 'gate:human', color: 'd93f0b' },
  { name: 'gate:assisted', color: 'f9a03f' },
  { name: 'type:feature', color: 'a2eeef' },
  { name: 'type:chore', color: 'c5def5' },
  { name: 'type:security', color: 'e11d21' },
  { name: 'type:docs', color: '0075ca' },
  { name: 'type:infra', color: 'bfdadc' },
];

export const OUTCOMES = {
  merged: 'merged',
  blocked: 'blocked',
  awaitingApproval: 'awaiting-approval',
  missing: 'missing',
  notRun: 'not run',
};
export const LABEL_BLOCKED = 'status:blocked';
export const LABEL_AWAITING_APPROVAL = 'status:awaiting-approval';
export const STATUS_LABEL_PREFIX = 'status:';
export const PR_MERGED = 'MERGED';
export const PR_OPEN = 'OPEN';

// /next ends its answer with one of these lines (core/.claude/commands/next.md)
export const ENDING_LINE = /^NEXT: (CONTINUE|STOP)$/;
export const RESULT_SUCCESS = 'success';

export const GH_ARGS = {
  label: ({ repo, name, color }) => ['label', 'create', name, '--color', color, '--force', '--repo', repo],
  issue: ({ repo, title, bodyFile, labels }) => [
    'issue',
    'create',
    '--repo',
    repo,
    '--title',
    title,
    '--body-file',
    bodyFile,
    ...labels.flatMap((label) => ['--label', label]),
  ],
};

export const USAGE = `Usage:
  node scripts/next-eval.mjs seed <owner/repo>   create the contract labels and the issue set
  node scripts/next-eval.mjs report <run-dir>    print the metrics table of a run`;

export const MESSAGES = {
  ghFailed: (what, detail) => `gh failed while creating ${what}: ${detail}`,
  seeded: (number, key) => `#${number} ${key}`,
  badJson: (file) => `${file} is not valid JSON`,
};
