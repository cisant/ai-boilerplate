import { describe, expect, test } from 'vitest';

import { createNonce } from './nonce';
import { CSP_ORIGIN_DIRECTIVES } from './security-headers.constants';
import { buildSecurityHeaders } from './security-headers.rules';
import type { CspOrigins } from './security-headers.types';

const policyOf = ({ origins = {}, nonce = createNonce() }: { origins?: CspOrigins; nonce?: string } = {}) =>
  buildSecurityHeaders({ nonce, origins })['Content-Security-Policy'];

// Directive name to its sources, the way the browser splits the header
const directivesOf = (policy: string) =>
  new Map(
    policy.split(';').map((part) => {
      const [name = '', ...sources] = part.trim().split(/\s+/);
      return [name, sources] as const;
    }),
  );

describe('buildSecurityHeaders', () => {
  const apiOrigin = 'https://api.example.com';

  test('returns every header of web-security.md §2', () => {
    const { 'Content-Security-Policy': policy, ...fixed } = buildSecurityHeaders({ nonce: createNonce() });
    expect(policy).toMatch(/^default-src 'self'; /);
    expect(fixed).toEqual({
      'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
    });
  });

  test('puts the nonce in script-src and style-src', () => {
    const nonce = createNonce();
    const directives = directivesOf(policyOf({ nonce }));
    expect(directives.get('script-src')).toContain(`'nonce-${nonce}'`);
    expect(directives.get('style-src')).toContain(`'nonce-${nonce}'`);
  });

  test('carries a different nonce on each call', () => {
    expect(policyOf()).not.toBe(policyOf());
  });

  test('allows no inline or eval script, and no unsafe keyword anywhere', () => {
    const policy = policyOf({ origins: { 'connect-src': [apiOrigin] } });
    expect(directivesOf(policy).get('script-src')).toEqual([
      "'self'",
      "'strict-dynamic'",
      expect.stringMatching(/^'nonce-/),
    ]);
    expect(policy).not.toMatch(/unsafe-/);
  });

  test('refuses framing, plugins, base and form hijack, and mixed content', () => {
    const directives = directivesOf(policyOf());
    expect(directives.get('default-src')).toEqual(["'self'"]);
    expect(directives.get('frame-ancestors')).toEqual(["'none'"]);
    expect(directives.get('object-src')).toEqual(["'none'"]);
    expect(directives.get('base-uri')).toEqual(["'self'"]);
    expect(directives.get('form-action')).toEqual(["'self'"]);
    expect(directives.has('upgrade-insecure-requests')).toBe(true);
  });

  test('adds an extra origin only to the directive it is listed under', () => {
    const directives = directivesOf(policyOf({ origins: { 'connect-src': [apiOrigin] } }));
    expect(directives.get('connect-src')).toEqual(["'self'", apiOrigin]);
    const elsewhere = [...directives].filter(
      ([name, sources]) => name !== 'connect-src' && sources.includes(apiOrigin),
    );
    expect(elsewhere).toEqual([]);
  });

  test.each(CSP_ORIGIN_DIRECTIVES)('accepts an extra origin in %s', (name) => {
    expect(
      directivesOf(policyOf({ origins: { [name]: ['https://*.cdn.example.com:8443'] } })).get(name),
    ).toContain('https://*.cdn.example.com:8443');
  });

  test('accepts a wss origin for a socket', () => {
    expect(
      directivesOf(policyOf({ origins: { 'connect-src': ['wss://live.example.com'] } })).get('connect-src'),
    ).toContain('wss://live.example.com');
  });

  test.each([
    ['plain http', 'http://api.example.com'],
    ['a path', 'https://api.example.com/v1'],
    ['a keyword', "'unsafe-inline'"],
    ['a second directive', 'https://api.example.com; script-src *'],
    ['a bare wildcard', '*'],
    ['a scheme only', 'https:'],
  ])('refuses an origin with %s', (_case, origin) => {
    expect(() => policyOf({ origins: { 'img-src': [origin] } })).toThrow(/CSP origin/);
  });

  test.each([
    ['empty', ''],
    ['too short', 'YWJj'],
    ['a quote', `${createNonce()}'`],
    ['a second directive', `${createNonce()}; script-src *`],
  ])('refuses a nonce that is %s', (_case, nonce) => {
    expect(() => buildSecurityHeaders({ nonce })).toThrow(/CSP nonce/);
  });
});
