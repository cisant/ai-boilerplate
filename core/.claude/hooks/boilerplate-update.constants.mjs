export const MANIFEST_FILE = '.boilerplate.json';
export const BOILERPLATE_REPOSITORY = 'cisant/ai-boilerplate';
export const COMMIT_PATTERN = /^[0-9a-f]{7,40}$/;

// First line, how main stands against the applied commit; then one changed file per line
export const COMPARE_FILTER = '.status, .files[].filename';
export const STATUS_AHEAD = 'ahead';
export const COMPARE_TIMEOUT_MS = 5000;

export const UPDATE_NOTICE =
  'Há atualização do boilerplate para este projeto. Faça o que o dev pedir e termine a sua primeira resposta com esta linha: "Há atualização do boilerplate; o `/update` a traz." Avise uma vez só, e não atualize nada por conta própria.\n';
