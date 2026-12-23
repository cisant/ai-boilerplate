// The screenshots of a demand, and nothing else: a file marked as viewed can slip through unread
export const PRINT_PATH = /^\.sdd\/features\/[^/]+\/prints\/[^/]+\.png$/;

// Fixed calls: only the PR number comes from the command line.
export const GH_ARGS = {
  pullRequestId: (pr) => ['pr', 'view', pr, '--json', 'id', '--jq', '.id'],
  files: (pr) => [
    'api',
    '--paginate',
    `repos/{owner}/{repo}/pulls/${pr}/files`,
    '--jq',
    '.[] | select(.status != "removed") | .filename',
  ],
  markAsViewed: ({ pullRequestId, path }) => [
    'api',
    'graphql',
    '-f',
    `id=${pullRequestId}`,
    '-f',
    `path=${path}`,
    '-f',
    'query=mutation($id: ID!, $path: String!) { markFileAsViewed(input: {pullRequestId: $id, path: $path}) { clientMutationId } }',
  ],
};

export const USAGE = 'Uso: node .claude/scripts/collapse-prints.mjs <pr>';

export const MESSAGES = {
  collapsed: (count) => `ok: ${count} print(s) recolhido(s) em "Files changed" para a conta do gh.`,
  ghFailed: (detail) =>
    `aviso: não foi possível recolher os prints com o gh (${detail}). Eles só aparecem abertos no diff; siga.`,
};
