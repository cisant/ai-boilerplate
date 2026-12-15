// Globals, properties and imports a file may use only in the one module that owns them. Each group
// enforces a section of the standards; the message names the section so the fix is one click away.

const OUTBOUND_CONTEXT = '.sdd/knowledge/contexts/outbound-http.md';
const STANDARDS = '.sdd/knowledge/contexts/code.md';

// outbound-http.md: an outbound call goes through the project's *.http.ts module, which checks the
// host, blocks private ranges after DNS, refuses automatic redirects and caps time and size
const OUTBOUND_MESSAGE = `Outbound HTTP goes through the project's *.http.ts module (${OUTBOUND_CONTEXT}).`;
const OUTBOUND_MODULES = [
  'http',
  'https',
  'http2',
  'node:http',
  'node:https',
  'node:http2',
  'undici',
  'axios',
  'got',
  'ky',
  'node-fetch',
];

export const OUTBOUND = {
  globals: [{ name: 'fetch', message: OUTBOUND_MESSAGE }],
  properties: ['globalThis', 'window', 'self', 'global'].map((object) => ({
    object,
    property: 'fetch',
    message: OUTBOUND_MESSAGE,
  })),
  importPaths: OUTBOUND_MODULES.map((name) => ({ name, message: OUTBOUND_MESSAGE })),
  importPatterns: [{ group: OUTBOUND_MODULES.map((name) => `${name}/*`), message: OUTBOUND_MESSAGE }],
};

// code.md §6: the env module validates every variable at boot; everyone else imports from it
const ENV_MESSAGE = `Read env only in the env module (env.ts or *.env.ts) and import from it (${STANDARDS} §6).`;

export const ENV = {
  globals: [],
  // Also catches `const { env } = process`
  properties: [{ object: 'process', property: 'env', message: ENV_MESSAGE }],
  importPaths: ['process', 'node:process'].map((name) => ({
    name,
    importNames: ['env'],
    message: ENV_MESSAGE,
  })),
  importPatterns: [],
};

// A rule set to bare 'error' keeps the options of an earlier block, so an empty list turns it off
const ruleFor = (entries) => (entries.length === 0 ? 'off' : ['error', ...entries]);

/** The three rules that refuse every given group, for one files block. */
export function restrictApis(...groups) {
  const all = (key) => groups.flatMap((group) => group[key]);
  return {
    'no-restricted-globals': ruleFor(all('globals')),
    'no-restricted-properties': ruleFor(all('properties')),
    'no-restricted-imports': ['error', { paths: all('importPaths'), patterns: all('importPatterns') }],
  };
}
