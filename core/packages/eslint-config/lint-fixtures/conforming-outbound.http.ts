import { get } from 'node:https';

// The project's outbound module is the one file allowed to open a connection (security.md §9)
export async function loadAllowedPage(url: URL, signal: AbortSignal) {
  const response = await fetch(url, { redirect: 'manual', signal });
  return response.status;
}

export function openAllowedStream(url: URL) {
  return get(url);
}
