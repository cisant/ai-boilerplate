import type { CSP_ORIGIN_DIRECTIVES, STATIC_SECURITY_HEADERS } from './security-headers.constants';

export type CspOriginDirective = (typeof CSP_ORIGIN_DIRECTIVES)[number];

/** The app's own origins, per directive; each one widens only the directive it is listed under. */
export type CspOrigins = Partial<Record<CspOriginDirective, readonly string[]>>;

export interface SecurityHeadersInput {
  /** From createNonce(), once per request. */
  nonce: string;
  origins?: CspOrigins;
}

export type SecurityHeaderName = 'Content-Security-Policy' | keyof typeof STATIC_SECURITY_HEADERS;

export type SecurityHeaders = Readonly<Record<SecurityHeaderName, string>>;
