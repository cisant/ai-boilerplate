/** Terms from the list file: one per line, `#` starts a comment, blank lines ignored. */
export function parseTerms(text) {
  return text
    .split('\n')
    .map((line) => line.replace(/#.*$/, '').trim())
    .filter((line) => line !== '');
}

/** Each term found in the text, case-insensitive, with the line number where it first appears. */
export function findTerms({ text, terms }) {
  const lines = text.split('\n');
  return terms.flatMap((term) => {
    const needle = term.toLowerCase();
    const index = lines.findIndex((line) => line.toLowerCase().includes(needle));
    return index === -1 ? [] : [{ term, line: index + 1 }];
  });
}
