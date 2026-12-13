import { get } from 'node:https';

export function loadPage(url: string) {
  return get(url);
}
