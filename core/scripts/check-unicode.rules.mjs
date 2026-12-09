import { EMOJI_JOINER, HIDDEN_CLASSES } from './check-unicode.constants.mjs';

const toHex = (character) =>
  `U+${(character.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}`;

/** Each hidden code point in the text, with its line, column (1-based, in code points) and class. */
export function findHiddenUnicode(text) {
  return text.split('\n').flatMap((rawLine, index) => {
    // The joiner inside an emoji sequence is legitimate; blank it so it is not reported
    const line = rawLine.replace(EMOJI_JOINER, ' ');
    return [...line].flatMap((character, column) => {
      const hidden = HIDDEN_CLASSES.find(({ pattern }) => pattern.test(character));
      if (hidden === undefined) return [];
      return [{ line: index + 1, column: column + 1, codePoint: toHex(character), kind: hidden.kind }];
    });
  });
}
