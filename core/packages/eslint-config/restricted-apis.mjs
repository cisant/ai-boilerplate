// Globals, properties and imports a file may use only in the one module that owns them. Each group
// enforces a section of the standards; the message names the section so the fix is one click away.

const SECURITY = '.sdd/knowledge/contexts/security.md';

// security.md §9: an outbound call goes through the project's *.http.ts module, which checks the
// host, blocks private ranges after DNS, refuses automatic redirects and caps time and size
const OUTBOUND_MESSAGE = `Outbound HTTP goes through the project's *.http.ts module (${SECURITY} §9).`;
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

export const OUTBOUND_GLOBALS = [{ name: 'fetch', message: OUTBOUND_MESSAGE }];

export const OUTBOUND_PROPERTIES = ['globalThis', 'window', 'self', 'global'].map((object) => ({
  object,
  property: 'fetch',
  message: OUTBOUND_MESSAGE,
}));

export const OUTBOUND_IMPORTS = {
  paths: OUTBOUND_MODULES.map((name) => ({ name, message: OUTBOUND_MESSAGE })),
  patterns: [{ group: OUTBOUND_MODULES.map((name) => `${name}/*`), message: OUTBOUND_MESSAGE }],
};
