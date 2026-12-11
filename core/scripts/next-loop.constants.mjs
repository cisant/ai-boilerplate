export const CLAUDE_COMMAND = 'claude';
export const NEXT_PROMPT = '/next';
export const DEFAULT_RUNS = 20;
export const CONTINUE_LINE = 'NEXT: CONTINUE';
export const STOP_LINE = 'NEXT: STOP';

export const MILLISECONDS_PER_HOUR = 3_600_000;
// After the time cap, the session gets this long to exit on SIGTERM before SIGKILL
export const KILL_GRACE_MS = 10_000;

export const LOOP_ACTIONS = { continue: 'continue', stop: 'stop' };

export const USAGE = `Uso: pnpm next:loop --hours <h> --cost <usd> [--runs <n>]

Roda o /next numa sessão nova do claude -p por issue, até NEXT: STOP, uma sessão que falha ou
<n> giros (padrão ${DEFAULT_RUNS}). --hours e --cost são o orçamento por issue da "Forma de
trabalho" do brief: o tempo de relógio encerra a sessão, e o custo vai para --max-budget-usd.
`;

export const MESSAGES = {
  unknownOption: (option) => `Opção desconhecida: ${option}.`,
  invalidNumber: (option, value) => `${option} precisa de um número maior que zero, recebeu "${value}".`,
  missingBudget:
    '--hours e --cost são obrigatórios: use o orçamento por issue do brief ("Forma de trabalho").',
  invalidRuns: (value) => `--runs precisa de um número inteiro maior que zero, recebeu "${value}".`,
  appendedPrompt: ({ start, hours, cost }) =>
    `Início desta sessão: ${start}. Limites desta issue: ${hours}h de relógio e US$ ${cost} de modelo; o processo é encerrado ao atingir um deles.`,
  runHeader: (run, runs) => `\n[next:loop] giro ${run} de ${runs}\n`,
  timedOut: (hours) => `Sessão encerrada pelo teto de ${hours}h da issue. O loop parou.`,
  failed: (code) => `Sessão encerrada com código ${code}: custo da issue ou erro. O loop parou.`,
  spawnFailed: (message) => `Não foi possível iniciar o claude: ${message}. O loop parou.`,
  stopped: 'O /next terminou com NEXT: STOP. O loop parou.',
  noVerdict: `A última linha da sessão não é ${CONTINUE_LINE} nem ${STOP_LINE}. O loop parou.`,
  maxRuns: (runs) => `${runs} giros feitos. O loop parou.`,
};
