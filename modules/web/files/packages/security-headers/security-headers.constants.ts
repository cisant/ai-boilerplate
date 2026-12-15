// web-security.md §2: the headers every response of the project carries. The place where the app
// builds its responses (a server middleware, or the proxy in Next) builds them once per request, with
// a fresh nonce.

/** Directives an app may widen with its own origins. Every other directive is fixed. */
export const CSP_ORIGIN_DIRECTIVES = [
  'style-src',
  'img-src',
  'font-src',
  'connect-src',
  'media-src',
  'frame-src',
] as const;

/** What each widenable directive allows before the app's origins. The nonce joins style-src. */
export const CSP_BASE_SOURCES = {
  'style-src': ["'self'"],
  'img-src': ["'self'", 'blob:', 'data:'],
  'font-src': ["'self'"],
  'connect-src': ["'self'"],
  'media-src': ["'self'"],
  'frame-src': ["'self'"],
} as const;

// 'strict-dynamic' lets a script the nonce allowed load its own chunks, and makes CSP 3 browsers
// ignore host lists here, which is why script-src takes no origins: a third-party script goes in a
// <script> tag with the nonce (next/script in Next), and what it loads is allowed through it
export const CSP_SCRIPT_SOURCES = ["'self'", "'strict-dynamic'"] as const;

export const CSP_FIXED_DIRECTIVES = [
  "default-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
] as const;

/** The headers that do not change per request. X-Frame-Options covers browsers without frame-ancestors. */
export const STATIC_SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
} as const;

// 128 bits, the floor CSP 3 asks of a nonce
export const NONCE_BYTES = 16;

// Only an https or wss origin, optionally with a subdomain wildcard and a port. A path, quote, space
// or semicolon would end the directive or add a keyword, and the browser would drop the policy part
// without a word
export const ORIGIN_PATTERN = /^(https|wss):\/\/(\*\.)?[a-z0-9-]+(\.[a-z0-9-]+)*(:\d{1,5})?$/i;
export const NONCE_PATTERN = /^[A-Za-z0-9+/]{22,}={0,2}$/;

export const INVALID_ORIGIN_MESSAGE = 'CSP origin must be an https or wss origin, with no path:';
export const INVALID_NONCE_MESSAGE = 'CSP nonce must be the base64 value createNonce() returns.';
