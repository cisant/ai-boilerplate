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
// The only merge the guard lets through: squash, locked to the checked head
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
// Inside double quotes, a backslash escapes only these
export const ESCAPED_IN_DOUBLE_QUOTES = ['"', '\\', '$', '`', '\n'];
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

// The dev's answer to the AI review (REVIEW-CONTRACT.md, "Decisão humana") is a comment line that
// starts with this. On an approver's account the agent's own comment would pass as that answer. Text
// that only mentions it, as in `Decisão do dev:` between backticks, does not start a line with it.
export const DEV_DECISION_PREFIX = 'Decisão do dev:';
export const DEV_DECISION_LINE = /(^|["'=]|\\n)\s*(-b\s*)?decis[aã]o do dev\s*:/im;
export const GH_THREAD_COMMAND = /\bgh\s+(issue|pr)\b/;
export const BODY_FILE_FLAGS = ['--body-file', '-F'];
export const BODY_FILE_INLINE = /^(?:--body-file=|-F=?)(.+)$/;
// Only a comment is read as the dev's answer: `create` and `edit` write a description
export const COMMENT_ACTIONS = ['comment', 'review', 'close', 'reopen'];
// A body the shell builds at run time cannot be read here. Backticks do not count: in these bodies
// they are Markdown. Neither does `$(cat <<EOF`, whose text is in the command.
export const BUILT_BODY = /\$(?:[A-Za-z_{]|\((?!\s*cat\s*<<))/;
// A comment inside another command is not parsed
export const WRAPPED_COMMENT =
  /(?:\b(?:ba|z|da)?sh\s+-c\b|\beval\b|\bxargs\b)[\s\S]*\bgh\s+(?:issue|pr)\s+(?:comment|review|close|reopen)\b/;
export const HEREDOC = /<</;
export const STDIN_FILE = '-';

// Issue comments reach /next only through `next-check.mjs comments`, which keeps the approvers'
// (contract §3.2). In a session of next-loop.mjs, `gh issue view` with the comments asks.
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

// Runtimes that must match the Node pinned in .nvmrc and engines
export const NODE_RUNTIMES = ['node', 'npm', 'npx', 'pnpm', 'tsx', 'corepack'];
export const NVM_ACTIVATION = /nvm\.sh|\bnvm\s+(use|exec)\b|\bfnm\s+(use|exec)\b/;

// Prisma CLI (security.md §7). The CLI refuses some destructive actions from an AI agent on its
// own, but does not list which, and gives in to the consent variable below, which the agent could
// set in the same command. The names only match Prisma, so this holds with or without a database
// module.
export const PRISMA_PROGRAM = /^prisma(@.+)?$/;
// Programs that run another one (`npx prisma`, `pnpm exec prisma`, `pnpm --filter x exec prisma`):
// every `prisma` among their arguments is judged with what follows it, so no runner flag needs parsing
export const PACKAGE_RUNNERS = ['npx', 'pnpx', 'bunx', 'pnpm', 'npm', 'yarn', 'bun'];
// Prisma flags that may come before the subcommand and take a value
export const PRISMA_FLAGS_WITH_VALUE = ['--schema', '--config'];
// reset wipes the database; deploy applies to wherever the URL points; resolve rewrites the history
// of applied migrations; db push changes the schema without a migration; db execute runs any SQL
export const PRISMA_BLOCKED_SUBCOMMANDS = [
  'migrate reset',
  'migrate deploy',
  'migrate resolve',
  'db push',
  'db execute',
];
export const PRISMA_DATA_LOSS_FLAGS = ['--accept-data-loss', '--force-reset'];
export const PRISMA_CONSENT_VARIABLE = 'PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION';
// Builtins whose arguments are assignments: `export VAR=1`, `declare -x VAR=1`
export const ASSIGNING_BUILTINS = ['export', 'declare', 'typeset', 'readonly', 'local'];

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
  devDecision: `Bloqueado: a linha "${DEV_DECISION_PREFIX}" é a resposta de um humano à revisão por IA (REVIEW-CONTRACT.md, "Decisão humana"). O agente não a escreve em issue nem em PR; o dev comenta no GitHub.`,
  hiddenComment: `Comentário montado por variável, subshell, entrada padrão ou arquivo que o hook não consegue ler: ele não tem como conferir se traz a linha "${DEV_DECISION_PREFIX}", que o agente nunca escreve. Ponha o texto no comando ou num arquivo já escrito, pelo caminho a partir da pasta atual. Confirme.`,
  issueComments:
    'Comentários de issue chegam ao /next só por node .claude/scripts/next-check.mjs comments <n>, que mostra os dos aprovadores do brief (contrato §3.2). Confirme para ler os de todos.',
  riskyFetch:
    'git fetch comum passa sem perguntar. Este pode rodar um programa (--upload-pack, -c, variável de ambiente ou remoto com ::) ou tem uma variável do shell, que o hook não consegue ler. Confirme.',
  ghApiNotRead:
    'gh api passa sem perguntar só no GET de um caminho do GitHub, com as opções --paginate, --slurp, --jq, --template, --cache, -i, --silent, --verbose e -X GET. Este usa outra forma (método, campo, corpo, graphql, URL completa, variável, outra opção ou arquivo de saída), que pode escrever. Confirme.',
  ghApiUnattended:
    'No modo autônomo, gh api pergunta sempre: a resposta pode trazer texto de terceiros ao /next (contrato §3.2). As leituras do ciclo estão em node .claude/scripts/next-check.mjs.',
  riskyInstall:
    'pnpm install passa sem perguntar só como pnpm install --frozen-lockfile, sem mais nenhum argumento, variável ou cd na mesma linha: ele instala o que já está no lockfile. Este pode trazer pacote novo, trocar o registro ou liberar scripts (contrato §3.2). Confirme.',
  hiddenLabel: `Rótulo dentro de subshell, script ou variável: o hook não consegue conferir se é ${READY_LABEL}, que o agente nunca põe. Confirme.`,
  mergeUnlocked:
    'Só passa sem perguntar o merge travado no SHA conferido: rode node .claude/scripts/next-check.mjs merge <pr> e use o comando que ele imprime (contrato §3.2). Outra forma não confere a revisão por IA nem o gate:assisted, que a proteção da main não cobre. Confirme.',
  mergeRefused: (detail) =>
    `A conferência de next-check.mjs merge não deixou este merge passar sem perguntar (contrato §3.2). ${detail}`,
  gateEdit:
    'Este arquivo é um portão do repositório (workflows, .claude, .githooks, .mcp.json ou contratos do .sdd). Confirme a mudança (contrato §2).',
  nodeMissing: ({ wanted, active, hint }) =>
    `Bloqueado: nenhum Node instalado atende ao projeto (${wanted}), e o ativo é o ${active}. Pare e peça ao dev para instalar: ${hint}. Não instale sozinho; com o Node instalado, a próxima sessão o põe no PATH sozinha (hook node-env.mjs).`,
  readOutsideProject: (path) =>
    `Bloqueado: ${path} fica fora do projeto. A leitura liberada sem pergunta (ls, rg) vale só dentro dele e da worktree do /review; fora disso, peça ao dev.`,
  rgPre: 'Bloqueado: rg --pre roda um programa em cada arquivo buscado. Busque sem --pre.',
  prismaCli:
    'Bloqueado: este comando do CLI do Prisma apaga dado, aplica migração no banco para onde a URL aponta, reescreve o histórico de migrações ou roda SQL arbitrário (security.md §7). Ele é do dev: diga o comando e deixe o dev rodar, seguindo o playbook de migração (.sdd/knowledge/playbooks/README.md). Para o agente ficam generate, validate, format, migrate dev (inclusive --create-only), migrate status e migrate diff.',
  prismaConsent: `Bloqueado: ${PRISMA_CONSENT_VARIABLE} desliga a trava do CLI do Prisma contra ação destrutiva de agente (security.md §7). Só o dev define essa variável, no terminal dele.`,
};
