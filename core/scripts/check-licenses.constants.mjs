export const POLICY_FILE = '.github/license-policy.json';
// Every installed package of the whole workspace (root, packages/*, apps/*), dev tools included: an
// agent adds those too, and without --recursive pnpm lists only the root's (#119)
export const LICENSES_COMMAND = ['licenses', 'list', '--json', '--recursive'];

export const MESSAGES = {
  ok: (count) => `Licenças: ${count} pacotes conferidos, todos dentro da política.\n`,
  found: 'Pacotes com licença fora da política (.github/license-policy.json):',
  fix: 'Troque a dependência, ou decida no PR: a licença entra em "allowed", ou o pacote entra em "exceptions" com o motivo (security.md §5).',
  notInstalled:
    'Sem node_modules, o pnpm não tem as licenças e listaria todo pacote como Unknown. Rode pnpm install --frozen-lockfile antes.\n',
  noReport: 'Não foi possível listar as licenças. Rode pnpm install antes.',
  incomplete: 'Exceções da política de licenças sem "package" ou sem "reason" (.github/license-policy.json):',
  incompleteFix: 'Toda exceção diz o pacote e o motivo da decisão (security.md §5).',
};
