// The check that branch protection must require before `/next` merges (contract §3.2, step 10).
export const REQUIRED_CHECK = 'ci-ok';
export const PROTECTED_BRANCH = 'main';
export const READY_LABEL = 'status:ready';
// Classic protection enforces the required checks on admins too only at this level
export const ENFORCEMENT_EVERYONE = 'everyone';
export const GH_TIMEOUT_MS = 15000;
export const ISSUE_NUMBER = /^[1-9]\d*$/;

// Fixed reads: the endpoints and queries never come from the command line.
export const GH_ARGS = {
  branch: ['api', `repos/{owner}/{repo}/branches/${PROTECTED_BRANCH}`],
  rules: ['api', `repos/{owner}/{repo}/rules/branches/${PROTECTED_BRANCH}`],
  readyEvents: (issue) => [
    'api',
    '--paginate',
    `repos/{owner}/{repo}/issues/${issue}/events`,
    '--jq',
    `.[] | select(.event == "labeled" and .label.name == "${READY_LABEL}") | {actor: .actor.login, at: .created_at}`,
  ],
  lastEditedAt: (issue) => [
    'api',
    'graphql',
    '-F',
    'owner={owner}',
    '-F',
    'name={repo}',
    '-F',
    `number=${issue}`,
    '-f',
    'query=query($owner: String!, $name: String!, $number: Int!) { repository(owner: $owner, name: $name) { issue(number: $number) { lastEditedAt } } }',
    '--jq',
    '.data.repository.issue.lastEditedAt',
  ],
};

export const USAGE = [
  'Uso:',
  '  node .claude/scripts/next-check.mjs protection',
  '  node .claude/scripts/next-check.mjs approval <issue> <login-aprovador> [<login-aprovador>...]',
].join('\n');

export const MESSAGES = {
  protected: `ok: a ${PROTECTED_BRANCH} exige o check ${REQUIRED_CHECK} para o merge.`,
  unprotected: `recusado: a ${PROTECTED_BRANCH} não exige o check ${REQUIRED_CHECK} na proteção (inclusive para admins) nem num ruleset. Sem isso o GitHub aceita merge vermelho; o /next não faz merge (contrato §3.2).`,
  ghFailed: (what, detail) => `recusado: não foi possível ler ${what} com o gh (${detail}).`,
  notReady: `recusado: a issue nunca recebeu ${READY_LABEL}.`,
  notApprover: (actor) =>
    `recusado: o último ${READY_LABEL} foi posto por ${actor}, que não é aprovador do brief.`,
  editedAfter: (editedAt, readyAt) =>
    `recusado: o texto da issue mudou em ${editedAt}, depois da aprovação de ${readyAt}.`,
  approved: (actor, readyAt) =>
    `ok: ${READY_LABEL} posto por ${actor} em ${readyAt}, texto sem edição depois.`,
};
