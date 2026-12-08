export const TERMS_FILE = '.private-terms';
// Binary files are not scanned; everything else in the repository is text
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
  noTermsFile: `No ${TERMS_FILE} file: nothing to check. Create one with a term per line to enable the check.\n`,
  clean: (files, terms) => `Private terms: ${files} files checked against ${terms} terms, none found.\n`,
  found: 'Private terms found (they must never be published):',
};
