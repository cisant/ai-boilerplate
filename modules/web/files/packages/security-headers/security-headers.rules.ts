import {
  CSP_BASE_SOURCES,
  CSP_FIXED_DIRECTIVES,
  CSP_ORIGIN_DIRECTIVES,
  CSP_SCRIPT_SOURCES,
  INVALID_NONCE_MESSAGE,
  INVALID_ORIGIN_MESSAGE,
  NONCE_PATTERN,
  ORIGIN_PATTERN,
  STATIC_SECURITY_HEADERS,
} from './security-headers.constants';
import type { CspOrigins, SecurityHeaders, SecurityHeadersInput } from './security-headers.types';

const directive = (name: string, sources: readonly string[]) => [name, ...sources].join(' ');

// Throws instead of skipping: a malformed source would make the browser drop part of the policy
// without an error anywhere
const checkedOrigins = (origins: readonly string[]) =>
  origins.map((origin) => {
    if (!ORIGIN_PATTERN.test(origin)) throw new Error(`${INVALID_ORIGIN_MESSAGE} ${origin}`);
    return origin;
  });

const contentSecurityPolicy = ({ nonceSource, origins }: { nonceSource: string; origins: CspOrigins }) => {
  const baseSources = { ...CSP_BASE_SOURCES, 'style-src': [...CSP_BASE_SOURCES['style-src'], nonceSource] };
  const widenable = CSP_ORIGIN_DIRECTIVES.map((name) =>
    directive(name, [...baseSources[name], ...checkedOrigins(origins[name] ?? [])]),
  );
  return [
    ...CSP_FIXED_DIRECTIVES,
    directive('script-src', [...CSP_SCRIPT_SOURCES, nonceSource]),
    ...widenable,
  ].join('; ');
};

/** The headers of web-security.md §2 for one response: the CSP with this request's nonce, and the fixed ones. */
export function buildSecurityHeaders({ nonce, origins = {} }: SecurityHeadersInput): SecurityHeaders {
  if (!NONCE_PATTERN.test(nonce)) throw new Error(INVALID_NONCE_MESSAGE);
  return {
    'Content-Security-Policy': contentSecurityPolicy({ nonceSource: `'nonce-${nonce}'`, origins }),
    ...STATIC_SECURITY_HEADERS,
  };
}
