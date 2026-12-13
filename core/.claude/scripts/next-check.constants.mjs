// The check that branch protection must require before `/next` merges (contract §3.2).
export const REQUIRED_CHECK = 'ci-ok';
export const PROTECTED_BRANCH = 'main';
export const READY_LABEL = 'status:ready';
// Classic protection enforces the required checks on admins too only at this level
export const ENFORCEMENT_EVERYONE = 'everyone';
export const GH_TIMEOUT_MS = 15000;
export const ISSUE_NUMBER = /^[1-9]\d*$/;
// The approvers come from the brief on the protected branch, never from the command line or from a
// local copy the agent could edit (contract §3.2, "Quem aprova").
export const BRIEF_PATH = '.sdd/PROJECT-BRIEF.md';
export const APPROVERS_LINE = /^\s*-\s*Aprovadores:/;
export const GITHUB_LOGIN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;

// Fixed reads: the endpoints and queries never come from the command line.
export const GH_ARGS = {
  branch: ['api', `repos/{owner}/{repo}/branches/${PROTECTED_BRANCH}`],
  rules: ['api', `repos/{owner}/{repo}/rules/branches/${PROTECTED_BRANCH}`],
  user: ['api', 'user', '--jq', '.login'],
  brief: [
    'api',
    '-H',
    'Accept: application/vnd.github.raw+json',
    `repos/{owner}/{repo}/contents/${BRIEF_PATH}?ref=${PROTECTED_BRANCH}`,
  ],
  readyEvents: (issue) => [
    'api',
    '--paginate',
    `repos/{owner}/{repo}/issues/${issue}/events`,
    '--jq',
    `.[] | select(.event == "labeled" and .label.name == "${READY_LABEL}") | {actor: .actor.login, at: .created_at}`,
  ],
  comments: (issue) => [
    'api',
    '--paginate',
    `repos/{owner}/{repo}/issues/${issue}/comments`,
    '--jq',
    '.[] | {author: .user.login, at: .created_at, body: .body}',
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
  '  node .claude/scripts/next-check.mjs approvers',
  '  node .claude/scripts/next-check.mjs identity',
  '  node .claude/scripts/next-check.mjs approval <issue>',
  '  node .claude/scripts/next-check.mjs comments <issue>',
  `Os aprovadores vêm da linha "- Aprovadores:" do ${BRIEF_PATH} na ${PROTECTED_BRANCH} do GitHub, não da linha de comando.`,
].join('\n');

const APPROVERS_FORMAT = `uma linha "- Aprovadores: login1, login2" em "Forma de trabalho" do ${BRIEF_PATH}, na ${PROTECTED_BRANCH} do GitHub`;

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
  approversLineCount: (count) =>
    `recusado: o brief tem ${count} linhas "- Aprovadores:"; o modo autônomo precisa de exatamente ${APPROVERS_FORMAT}.`,
  approversEmpty: `recusado: a linha "- Aprovadores:" do brief está vazia; o modo autônomo precisa de ${APPROVERS_FORMAT}.`,
  approverInvalid: (entry) =>
    `recusado: "${entry}" na linha "- Aprovadores:" do brief não é um login do GitHub (time e placeholder não servem); o modo autônomo precisa de ${APPROVERS_FORMAT}.`,
  approversFound: (approvers) => `ok: aprovadores do brief na ${PROTECTED_BRANCH}: ${approvers.join(', ')}.`,
  noLogin: 'recusado: o gh não informou o login da conta em uso.',
  agentIsApprover: (login) =>
    `aviso: o gh está na conta ${login}, que é aprovadora no brief. Um ${READY_LABEL} posto pelo agente sairia como aprovação, e só o hook guard.mjs o impede. Se outras pessoas escrevem issues neste repositório, rode o modo autônomo numa conta separada (contrato §3.2, "Credenciais").`,
  agentIdentity: (login) => `ok: o gh está na conta ${login}, que não é aprovadora no brief.`,
  commentsSummary: ({ kept, leftOut, leftOutAfterReady }) =>
    `ok: ${kept} comentário(s) de aprovadores abaixo. ${leftOut} de outras contas ficaram de fora, ${leftOutAfterReady} deles depois do último ${READY_LABEL}: não são lidos (contrato §3.2, "Quem aprova").`,
  commentHeader: (author, at) => `--- ${author} em ${at}`,
};
