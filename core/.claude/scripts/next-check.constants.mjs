// The check that branch protection must require before `/next` merges (contract §3.2).
export const REQUIRED_CHECK = 'ci-ok';
// The AI review of .github/workflows/ai-review.yml. Branch protection does not require it, so GitHub
// accepts a merge with it red: the checks here are what refuse it
export const REVIEW_CHECK = { name: 'review', workflow: 'ai-review' };
export const PROTECTED_BRANCH = 'main';
export const READY_LABEL = 'status:ready';
// Classic protection enforces the required checks on admins too only at this level
export const ENFORCEMENT_EVERYONE = 'everyone';
// next-loop.mjs sets it in each session it opens; the guard then keeps third-party text (issue
// comments, `gh api`) out of /next (contract §3.2, "Permissões")
export const UNATTENDED_VARIABLE = 'NEXT_LOOP_UNATTENDED';
export const UNATTENDED_VALUE = '1';
export const GH_TIMEOUT_MS = 15000;
export const ISSUE_NUMBER = /^[1-9]\d*$/;
// The approvers come from the brief on the protected branch, never from the command line or from a
// local copy the agent could edit (contract §3.2, "Quem aprova").
export const BRIEF_PATH = '.sdd/PROJECT-BRIEF.md';
export const APPROVERS_LINE = /^\s*-\s*Aprovadores:/;
export const GITHUB_LOGIN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
// A person's decision in the brief on main lets /next merge where GitHub enforces nothing; then this
// script and the guard are the lock (ADR "merge sem proteção de branch")
export const MERGE_OPT_IN_LINE = /^\s*-\s*Merge sem proteção de branch:/;
export const MERGE_OPT_IN_VALUE = 'sim';
export const GATE_LABEL = 'gate:human';
// Done only with the dev in the session: /next never takes the issue nor merges its PR (contract §3.2)
export const ASSISTED_LABEL = 'gate:assisted';
// The merge is locked to the head commit that was checked: a full SHA, as GitHub compares it
export const COMMIT_SHA = /^[0-9a-f]{40}$/;
// Conclusions of a finished check run that do not block (a job skipped by a bootstrap guard)
export const PASSING_CONCLUSIONS = ['SUCCESS', 'NEUTRAL', 'SKIPPED'];
export const PENDING_STATES = ['PENDING', 'EXPECTED'];
export const PR_FIELDS =
  'number,state,isDraft,baseRefName,headRefOid,url,labels,closingIssuesReferences,statusCheckRollup';
// Behind protection GitHub judges the required checks; the rollup is read only for REVIEW_CHECK
export const PROTECTED_PR_FIELDS = 'headRefOid,url,labels,closingIssuesReferences,statusCheckRollup';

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
  assignmentEvents: (issue) => [
    'api',
    '--paginate',
    `repos/{owner}/{repo}/issues/${issue}/events`,
    '--jq',
    '.[] | select(.event == "assigned" or .event == "unassigned") | {id: .id, event: .event, login: .assignee.login}',
  ],
  comments: (issue) => [
    'api',
    '--paginate',
    `repos/{owner}/{repo}/issues/${issue}/comments`,
    '--jq',
    '.[] | {author: .user.login, at: .created_at, body: .body}',
  ],
  pullRequest: ({ pr, fields }) => ['pr', 'view', pr, '--json', fields],
  issueLabels: (issue) => [
    'api',
    '--paginate',
    `repos/{owner}/{repo}/issues/${issue}/labels`,
    '--jq',
    '.[].name',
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
  '  node .claude/scripts/next-check.mjs claim <issue>',
  '  node .claude/scripts/next-check.mjs comments <issue>',
  '  node .claude/scripts/next-check.mjs merge-opt-in',
  '  node .claude/scripts/next-check.mjs merge <pr> [<sha completo do head>]',
  `Os aprovadores e o opt-in de merge vêm do ${BRIEF_PATH} na ${PROTECTED_BRANCH} do GitHub, não da linha de comando.`,
].join('\n');

const APPROVERS_FORMAT = `uma linha "- Aprovadores: login1, login2" em "Forma de trabalho" do ${BRIEF_PATH}, na ${PROTECTED_BRANCH} do GitHub`;

const lockedMerge = ({ pr, sha }) =>
  `Merge, travado nesse SHA: gh pr merge ${pr} --squash --delete-branch --match-head-commit ${sha}`;

export const MESSAGES = {
  protected: `ok: a ${PROTECTED_BRANCH} exige o check ${REQUIRED_CHECK} para o merge.`,
  unprotected: `recusado: a ${PROTECTED_BRANCH} não exige o check ${REQUIRED_CHECK} na proteção (inclusive para admins) nem num ruleset. Sem isso o GitHub aceita merge vermelho; o /next só faz merge pelo caminho conferido, se o brief autorizar (next-check.mjs merge-opt-in, contrato §3.2).`,
  optInOn: `ok: o brief na ${PROTECTED_BRANCH} autoriza merge sem proteção de branch. O merge passa por next-check.mjs merge <pr> e trava no SHA conferido.`,
  optInOff: (detail) =>
    `recusado: o brief na ${PROTECTED_BRANCH} não autoriza merge sem proteção de branch (${detail}). Sem a proteção, o /next não faz merge (contrato §3.2).`,
  optInMissing: `falta a linha "- Merge sem proteção de branch: ${MERGE_OPT_IN_VALUE}" em "Forma de trabalho"`,
  optInLineCount: (count) => `${count} linhas "- Merge sem proteção de branch:", precisa ser uma`,
  optInValue: (value) => `valor "${value}"; só "${MERGE_OPT_IN_VALUE}" autoriza`,
  mergeProtected: ({ pr, sha }) =>
    `ok: a ${PROTECTED_BRANCH} exige o check ${REQUIRED_CHECK}; o GitHub recusa o merge vermelho. PR #${pr} sem ${ASSISTED_LABEL} e sem a revisão por IA vermelha ou pendente no SHA ${sha}.\n${lockedMerge({ pr, sha })}`,
  prNotOpen: (state) => `recusado: o PR está ${state}, não aberto.`,
  prDraft: 'recusado: o PR é rascunho.',
  prBase: (base) => `recusado: o PR vai para ${base}, não para a ${PROTECTED_BRANCH}.`,
  shaMismatch: (head, sha) =>
    `recusado: o head do PR é ${head}, não o ${sha} conferido; o PR mudou depois da conferência. Rode next-check.mjs merge <pr> de novo.`,
  prGate: `recusado: o PR tem ${GATE_LABEL}; o merge é de um humano.`,
  issueGate: (issue) => `recusado: a issue #${issue} tem ${GATE_LABEL}; o merge é de um humano.`,
  prAssisted: `recusado: o PR tem ${ASSISTED_LABEL}: a demanda só se faz no modo assistido, e o merge é do dev (contrato §3.2).`,
  issueAssisted: (issue) =>
    `recusado: a issue #${issue} tem ${ASSISTED_LABEL}: só se faz no modo assistido, numa sessão com o dev (contrato §3.2). O /next não a pega nem faz o merge dela, mesmo com ${READY_LABEL}.`,
  prLabelsUnread: 'recusado: não foi possível ler os rótulos do PR.',
  prClosingUnread: 'recusado: não foi possível ler as issues que o PR fecha.',
  closingCount: (count) =>
    `recusado: o PR fecha ${count} issue(s); o merge sem proteção exige exatamente uma, a da demanda ("Closes #<n>").`,
  closingOtherRepo: (url) => `recusado: o PR fecha ${url}, de outro repositório.`,
  checksFailing: (names) => `recusado: check falhando no head do PR: ${names.join(', ')}.`,
  checksPending: (names) =>
    `recusado: check pendente no head do PR: ${names.join(', ')}. Espere a CI terminar.`,
  checksUnread: 'recusado: não foi possível ler os checks do PR.',
  reviewRed: `recusado: a revisão por IA (check ${REVIEW_CHECK.name}) não aprovou o PR; o merge é de um humano (contrato §3.2).`,
  requiredMissing: `recusado: o check ${REQUIRED_CHECK} não rodou no head do PR.`,
  requiredNotSuccess: (conclusion) =>
    `recusado: o check ${REQUIRED_CHECK} terminou em ${conclusion}, não em SUCCESS.`,
  mergeReady: ({ pr, issue, sha }) =>
    `ok: PR #${pr} conferido no SHA ${sha}: ${REQUIRED_CHECK} verde, nenhum check falhando ou pendente, sem ${GATE_LABEL} nem ${ASSISTED_LABEL}, issue #${issue} aprovada e sem edição depois.\n${lockedMerge({ pr, sha })}`,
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
  claimHeld: ({ issue, login }) => `ok: a issue #${issue} é de ${login}, a primeira conta atribuída.`,
  claimLost: ({ issue, holder }) =>
    `recusado: a issue #${issue} já é de ${holder}, que a assumiu antes. Desfaça só a sua atribuição: gh issue edit ${issue} --remove-assignee @me`,
  claimMissing: ({ issue, login }) =>
    `recusado: a atribuição da issue #${issue} a ${login} não aparece no GitHub.`,
  noLogin: 'recusado: o gh não informou o login da conta em uso.',
  agentIsApprover: (login) =>
    `aviso: o gh está na conta ${login}, que é aprovadora no brief. Um ${READY_LABEL} posto pelo agente sairia como aprovação, e só o hook guard.mjs o impede. Se outras pessoas escrevem issues neste repositório, rode o modo autônomo numa conta separada (contrato §3.2, "Credenciais").`,
  agentIdentity: (login) => `ok: o gh está na conta ${login}, que não é aprovadora no brief.`,
  commentsSummary: ({ kept, leftOut, leftOutAfterReady }) =>
    `ok: ${kept} comentário(s) de aprovadores abaixo. ${leftOut} de outras contas ficaram de fora, ${leftOutAfterReady} deles depois do último ${READY_LABEL}: não são lidos (contrato §3.2, "Quem aprova").`,
  commentHeader: (author, at) => `--- ${author} em ${at}`,
};
