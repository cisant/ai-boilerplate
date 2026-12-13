export const PROTECTED_BRANCHES = ['main', 'master'];

// `.env`, `.env.local`, `.env.production`... but not the versioned example.
export const ENV_FILE_PATTERN = /(^|[/\\])\.env(\.[\w.-]+)?$/;
export const ENV_EXAMPLE_PATTERN = /(^|[/\\])\.env\.example$/;
// A glob of the Grep tool (Claude Code versions that still have it) such as `.env*` or `**/.env.*`
// reaches the real files; `.env.example` alone does not
export const ENV_GLOB_PATTERN = /(^|[/\\{,])\.env(?!\.example$)/;
// The same file named inside a shell command (cat .env, cp ./.env.local /tmp, source .env)
export const ENV_FILE_IN_COMMAND = /(^|[\s'"=<>/])\.env(\.(?!example\b)[\w.-]+)?(?=$|[\s'";|&)<>])/;

// Editing these changes the gates themselves: the developer confirms each edit (contract §2).
export const GATE_PATHS = [
  /(^|\/)\.github\/workflows\//,
  /(^|\/)\.claude\//,
  /(^|\/)\.githooks\//,
  /(^|\/)\.mcp\.json$/,
  /(^|\/)\.sdd\/EXECUTION-CONTRACT\.md$/,
  /(^|\/)\.sdd\/REVIEW-CONTRACT\.md$/,
];

export const FILE_TOOLS = ['Read', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit'];
export const WRITE_TOOLS = ['Edit', 'Write', 'MultiEdit', 'NotebookEdit'];

// Words that may sit before the real command in a shell segment
export const COMMAND_PREFIXES = ['env', 'command', 'exec', 'time', 'nohup', 'builtin'];
export const ENV_ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=/;

export const FORCE_PUSH_FLAGS = ['--force', '-f', '--force-with-lease', '--force-if-includes', '--mirror'];
export const PUSH_ALL_FLAGS = ['--all', '--mirror'];
export const NO_VERIFY_FLAG = '--no-verify';
export const ADMIN_MERGE_FLAG = '--admin';
// The only merge the guard lets through without protection: squash, locked to the checked head
// (ADR "merge sem proteção de branch"). Any other flag (--auto, -R, --body) leaves this path.
export const MATCH_HEAD_FLAG = '--match-head-commit';
export const SQUASH_FLAGS = ['--squash', '-s'];
export const CHECKED_MERGE_FLAGS = [...SQUASH_FLAGS, '--delete-branch', '-d'];
export const COMMIT_NO_VERIFY_SHORT = /^-[a-zA-Z]*n[a-zA-Z]*$/;
// Push flags whose next token is a value, not a refspec
export const PUSH_FLAGS_WITH_VALUE = [
  '--repo',
  '--receive-pack',
  '--exec',
  '-o',
  '--push-option',
  '--signed',
];

// A push hidden where the parser cannot see it (subshell, `sh -c`, eval, xargs) is not judged: it asks.
export const HIDDEN_CONTEXT_PATTERN = /\$\(|`|\b(?:ba|z|da)?sh\s+-c\b|\beval\b|\bxargs\b/;
export const HIDDEN_PUSH_PATTERN = /\bgit\b[\s\S]*\bpush\b/;

// status:ready is a human approval (contract §3.2, "Quem aprova"): the agent never sets it, even when
// its gh account could. Only adding counts; `--remove-label` and `gh issue list --label` pass.
export const READY_LABEL = 'status:ready';
export const ISSUE_LABEL_ACTIONS = ['edit', 'create'];
export const LABEL_FLAGS = ['--add-label', '--label', '-l'];
export const LABEL_FLAG_INLINE = /^(?:--add-label=|--label=|-l=?)(.+)$/;
// A label value the shell builds at run time ($VAR, $(...), `...`) cannot be read here
export const SHELL_EXPANSION = /[$`]/;
// A label flag inside a subshell or `sh -c` is not parsed; a comment body with backticks has none
export const LABEL_FLAG_MENTION = /(^|[\s'"])(--add-label|--label|-l)/;

// Issue comments reach /next only through `next-check.mjs comments`, which keeps the approvers'
// (contract §3.2). `gh issue view` is allowed for the body; with the comments it asks.
export const COMMENTS_FLAG = '--comments';
export const COMMENTS_SHORT = /^-[A-Za-z]*c[A-Za-z]*$/;
export const JSON_FLAG = '--json';
export const COMMENTS_FIELD = 'comments';

// Read commands that run without asking (settings.json). An unattended /next can also comment on
// issues, so a read reaching outside the project would be a way to publish a local secret.
export const SCOPED_READ_COMMANDS = ['ls', 'rg'];
// `rg --pre <cmd>` runs a program on every file it searches
export const RG_EXEC_FLAG = /^--pre(=|$)/;
// /review's disposable worktree sits next to the git root (`<raiz>/../review-<id>`)
export const REVIEW_WORKTREE_PREFIX = 'review-';
// `$HOME/x` or `${XDG_CONFIG_HOME}/x` cannot be resolved without the shell: never in scope
export const SHELL_VARIABLE = /\$[A-Za-z_{]/;

// Runtimes that must match the Node pinned in .nvmrc
export const NODE_RUNTIMES = ['node', 'npm', 'npx', 'pnpm', 'tsx', 'corepack'];
export const NVM_ACTIVATION = /nvm\.sh|\bnvm\s+(use|exec)\b|\bfnm\s+(use|exec)\b/;

export const MESSAGES = {
  envFile:
    'Bloqueado: arquivos .env* (exceto .env.example) guardam segredos e não são lidos nem editados pelo agente (security.md §3).',
  forcePush: 'Bloqueado: push forçado reescreve histórico publicado (contrato §2).',
  pushAll: 'Bloqueado: --all e --mirror incluem a main (contrato §2).',
  pushMain:
    'Bloqueado: push na main. A main só muda por merge de pull request; dê push na branch da demanda (contrato §2).',
  noVerify: 'Bloqueado: --no-verify pula os hooks de .githooks/ (contrato §2).',
  hooksPath: 'Bloqueado: core.hooksPath só aponta para .githooks (contrato §2).',
  hiddenPush:
    'Push dentro de subshell, script ou aspas: o hook não consegue conferir o destino. Confirme que não é a main.',
  adminMerge: 'Bloqueado: gh pr merge --admin passa por cima dos checks obrigatórios (contrato §3.2).',
  readyLabel: `Bloqueado: ${READY_LABEL} é a aprovação de um humano (contrato §3.2, "Quem aprova"). O agente não põe esse rótulo; um aprovador põe no GitHub.`,
  issueComments:
    'Comentários de issue chegam ao /next só por node .claude/scripts/next-check.mjs comments <n>, que mostra os dos aprovadores do brief (contrato §3.2). Confirme para ler os de todos.',
  hiddenLabel: `Rótulo dentro de subshell, script ou variável: o hook não consegue conferir se é ${READY_LABEL}, que o agente nunca põe. Confirme.`,
  mergeUnprotected: (detail) =>
    `Merge sem a main exigir o check ci-ok no GitHub: nada impede um merge vermelho além do agente (contrato §3.2). Sem a proteção, só passa direto gh pr merge <pr> --squash --match-head-commit <sha>, com o opt-in no brief e a conferência de next-check.mjs merge. ${detail}`,
  gateEdit:
    'Este arquivo é um portão do repositório (workflows, .claude, .githooks, .mcp.json ou contratos do .sdd). Confirme a mudança (contrato §2).',
  nodeVersion: (wanted, active) =>
    `Bloqueado: o .nvmrc fixa o Node ${wanted}, e o ativo é o ${active}. Abra o claude (ou o loop) num shell que já tenha o Node certo no PATH, por exemplo depois de nvm use: comando composto não casa com as permissões.`,
  readOutsideProject: (path) =>
    `Bloqueado: ${path} fica fora do projeto. A leitura liberada sem pergunta (ls, rg) vale só dentro dele e da worktree do /review; fora disso, peça ao dev.`,
  rgPre: 'Bloqueado: rg --pre roda um programa em cada arquivo buscado. Busque sem --pre.',
};
