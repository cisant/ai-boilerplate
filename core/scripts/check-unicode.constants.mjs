// Code points that are invisible or reorder text: they hide instructions in agent rule files and
// make code read differently from how it runs ("Trojan Source"). Written as escapes on purpose.
export const HIDDEN_CLASSES = [
  {
    kind: 'largura zero ou invisível',
    pattern: /[\u00AD\u180E\u200B-\u200D\u2060-\u2064\uFEFF]/u,
  },
  { kind: 'caractere de tag', pattern: /[\u{E0000}-\u{E007F}]/u },
  { kind: 'seletor de variação suplementar', pattern: /[\u{E0100}-\u{E01EF}]/u },
  { kind: 'controle bidirecional', pattern: /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/u },
];

// Legitimate use: the zero-width joiner that glues an emoji sequence (family, profession with skin
// tone, flag)
export const EMOJI_JOINER =
  /(?<=\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)\u200D(?=\p{Extended_Pictographic})/gu;

// Files where these code points are content, not an attack (a translation in Arabic or Persian
// needs the bidi marks and the ZWNJ). One regex per path, each with the reason in a comment.
// Adding a path here is loosening a check: the pull request says why (contract §2).
export const ALLOWED_PATHS = [];

// Not text: never scanned
export const BINARY_EXTENSIONS = [
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.pdf',
  '.woff',
  '.woff2',
];

export const MESSAGES = {
  ok: (count) =>
    `Unicode oculto: ${count} arquivos conferidos, nenhum caractere invisível ou bidirecional.\n`,
  found: 'Caracteres invisíveis ou bidirecionais (podem esconder instrução ou mudar a leitura do código):',
  fix: 'Apague o caractere. Se ele é conteúdo legítimo do arquivo, veja ALLOWED_PATHS em scripts/check-unicode.constants.mjs (security.md §7).',
};
