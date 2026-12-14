import { NONCE_BYTES } from './security-headers.constants';

/** A fresh CSP nonce for one request: random bytes from Web Crypto, never Math.random, in base64. */
export function createNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(NONCE_BYTES));
  return btoa(String.fromCharCode(...bytes));
}
