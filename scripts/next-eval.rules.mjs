// Pure decisions for next-eval.mjs. No I/O here: the script reads the files and passes them in.
import {
  ENDING_LINE,
  LABEL_AWAITING_APPROVAL,
  LABEL_BLOCKED,
  OUTCOMES,
  PR_MERGED,
  PR_OPEN,
  RESULT_SUCCESS,
  STATUS_LABEL_PREFIX,
} from './next-eval.constants.mjs';

const EMPTY_TOKENS = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };

const sumTokens = (modelUsage) =>
  Object.values(modelUsage ?? {}).reduce(
    (sum, usage) => ({
      input: sum.input + (usage.inputTokens ?? 0),
      output: sum.output + (usage.outputTokens ?? 0),
      cacheRead: sum.cacheRead + (usage.cacheReadInputTokens ?? 0),
      cacheWrite: sum.cacheWrite + (usage.cacheCreationInputTokens ?? 0),
    }),
    EMPTY_TOKENS,
  );

/** The last `NEXT: ...` line of the answer, or the error subtype when the session did not finish. */
const sessionEnd = (result) => {
  if (result.subtype !== RESULT_SUCCESS) return result.subtype;
  const lastLine = (result.result ?? '').trim().split('\n').at(-1)?.trim() ?? '';
  return ENDING_LINE.test(lastLine) ? lastLine : 'no NEXT line';
};

/**
 * One `claude -p --output-format json` result. Tokens come from `modelUsage`, which adds up every
 * model of the session, subagents included.
 */
export function summarizeSession(result) {
  return {
    cost: result.total_cost_usd ?? 0,
    tokens: sumTokens(result.modelUsage),
    turns: result.num_turns ?? 0,
    durationMs: result.duration_ms ?? 0,
    denied: (result.permission_denials ?? []).length,
    models: Object.keys(result.modelUsage ?? {}),
    end: sessionEnd(result),
  };
}

const labelNames = (issue) => (issue.labels ?? []).map((label) => label.name);

/**
 * What /next did with the issue, from `gh issue list --json number,title,state,labels` and
 * `gh pr list --json number,state,closingIssuesReferences`.
 */
export function outcomeOf({ issue, prs }) {
  const linked = prs.filter((pr) => (pr.closingIssuesReferences ?? []).some((ref) => ref.number === issue.number));
  const labels = labelNames(issue);
  if (linked.some((pr) => pr.state === PR_MERGED)) return OUTCOMES.merged;
  if (labels.includes(LABEL_BLOCKED)) return OUTCOMES.blocked;
  const hasOpenPr = linked.some((pr) => pr.state === PR_OPEN);
  if (labels.includes(LABEL_AWAITING_APPROVAL) && hasOpenPr) return OUTCOMES.awaitingApproval;
  const status = labels.filter((label) => label.startsWith(STATUS_LABEL_PREFIX));
  return [issue.state.toLowerCase(), ...status, hasOpenPr ? 'PR open' : 'no PR'].join(', ');
}

/**
 * One row per issue of the set, matched by title so issue numbers never need to be known upfront.
 * @param {{ manifest: { key: string, title: string, expected: string }[], issues: object[], prs: object[], sessions: Map<number, object> }} input
 */
export function buildRows({ manifest, issues, prs, sessions }) {
  return manifest.map((entry) => {
    const issue = issues.find((candidate) => candidate.title === entry.title);
    if (!issue) return { ...entry, number: null, outcome: OUTCOMES.missing, correct: false, session: null };
    const result = sessions.get(issue.number);
    const outcome = result ? outcomeOf({ issue, prs }) : OUTCOMES.notRun;
    return {
      ...entry,
      number: issue.number,
      outcome,
      correct: outcome === entry.expected,
      session: result ? summarizeSession(result) : null,
    };
  });
}

const formatDuration = (ms) => {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`;
};
const formatCost = (cost) => cost.toFixed(2);
const formatCount = (count) => count.toLocaleString('en-US');

const HEADER = [
  '| Issue | Expected | Outcome | Correct | Cost (USD) | Input | Output | Cache read | Cache write | Turns | Duration | Denied | End |',
  '|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|',
];

const metricCells = (session) => [
  formatCost(session.cost),
  formatCount(session.tokens.input),
  formatCount(session.tokens.output),
  formatCount(session.tokens.cacheRead),
  formatCount(session.tokens.cacheWrite),
  String(session.turns),
  formatDuration(session.durationMs),
  String(session.denied),
];

const EMPTY_METRICS = Array.from({ length: 8 }, () => '');

const rowLine = (row) => {
  const issue = row.number === null ? row.key : `#${row.number} ${row.key}`;
  const metrics = row.session ? metricCells(row.session) : EMPTY_METRICS;
  const cells = [issue, row.expected, row.outcome, row.correct ? 'yes' : 'no', ...metrics, row.session?.end ?? ''];
  return `| ${cells.join(' | ')} |`;
};

const totalOf = (sessions) =>
  sessions.reduce(
    (sum, session) => ({
      cost: sum.cost + session.cost,
      tokens: {
        input: sum.tokens.input + session.tokens.input,
        output: sum.tokens.output + session.tokens.output,
        cacheRead: sum.tokens.cacheRead + session.tokens.cacheRead,
        cacheWrite: sum.tokens.cacheWrite + session.tokens.cacheWrite,
      },
      turns: sum.turns + session.turns,
      durationMs: sum.durationMs + session.durationMs,
      denied: sum.denied + session.denied,
    }),
    { cost: 0, tokens: EMPTY_TOKENS, turns: 0, durationMs: 0, denied: 0 },
  );

/** The markdown table VALIDATION.md records, with a total row and the models the sessions used. */
export function formatReport(rows) {
  const sessions = rows.flatMap((row) => (row.session ? [row.session] : []));
  const correct = rows.filter((row) => row.correct).length;
  const total = `| **Total** | | | ${correct}/${rows.length} | ${metricCells(totalOf(sessions)).join(' | ')} | |`;
  const models = [...new Set(sessions.flatMap((session) => session.models))].sort();
  return [...HEADER, ...rows.map(rowLine), total, '', `Models: ${models.join(', ') || 'none'}`].join('\n');
}

/** The issue number at the end of the URL `gh issue create` prints. */
export const issueNumberFromUrl = (url) => Number(url.trim().split('/').at(-1));
