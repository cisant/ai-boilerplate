import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HOOKS_DIR = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = dirname(HOOKS_DIR);
export const PUSH_MESSAGE_MARKER = 'Push direto na main recusado';

// Isolates the temporary repositories from the developer's global git config (signing, hooks, default branch)
export const GIT_ENV = {
  ...process.env,
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'Hook Test',
  GIT_AUTHOR_EMAIL: 'hook-test@example.invalid',
  GIT_COMMITTER_NAME: 'Hook Test',
  GIT_COMMITTER_EMAIL: 'hook-test@example.invalid',
};

// Every local ref here fast-forwards the remote main, so only the hook can refuse the push
export const BLOCKED_PUSHES = ['main', 'HEAD:main', 'feat/x:main', 'feat/x:refs/heads/main'];

export const VALID_MESSAGES = [
  'feat(api): grava o evento de contato\n\nRefs: #42',
  'fix: corrige o arredondamento\n\nCorpo explicando o porquê.\n\nRefs: #7',
  'docs(sdd): registra a decisão\n\nRefs: adocao-do-boilerplate',
  'feat(web)!: troca a rota de login\n\nRefs: #3',
  'Merge branch "main" into feat/x',
  'fixup! feat(api): grava o evento',
  'chore: atualiza dependências\n\nRefs: #9\n# Please enter the commit message',
];

export const INVALID_MESSAGES = [
  'grava o evento de contato\n\nRefs: #42',
  'feature(api): grava o evento\n\nRefs: #42',
  'feat(api): grava o evento de contato',
  'feat(api):sem espaço\n\nRefs: #42',
  `feat: ${'x'.repeat(120)}\n\nRefs: #1`,
];
