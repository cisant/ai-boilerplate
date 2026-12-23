// Which web rules settings.json may allow (contract §3.2, "Permissões"): documentation hosts listed one
// by one. A wildcard is the open web, and GitHub outside its manuals has third-party issues and
// comments, which the guard keeps away from an unattended /next.
const WEB_RULE = /^(Web|\*)/;
const ONE_HOST = /^WebFetch\(domain:((?:[a-z0-9-]+\.)+[a-z]{2,})\)$/;
const GITHUB_HOST = /(^|\.)(github|githubusercontent)\.com$/;
const GITHUB_MANUALS = ['docs.github.com', 'cli.github.com'];

const isListedHost = (rule) => {
  const host = ONE_HOST.exec(rule)?.[1];
  if (host === undefined) return false;
  return GITHUB_MANUALS.includes(host) || !GITHUB_HOST.test(host);
};

/** The rules of an allow list that open more of the web than a listed documentation host. */
export const refusedWebRules = (allow) => allow.filter((rule) => WEB_RULE.test(rule) && !isListedHost(rule));

export const WEB_RULES_ACCEPTED = [
  'WebFetch(domain:eslint.org)',
  'WebFetch(domain:docs.github.com)',
  'Bash(git status:*)',
];

export const WEB_RULES_REFUSED = [
  'WebFetch',
  'WebFetch(*)',
  'WebFetch(domain:*)',
  'WebFetch(domain:*.com)',
  'WebFetch(domain:*.example.com)',
  'WebFetch(domain:)',
  'WebFetch(https://eslint.org)',
  'WebFetch(domain:github.com)',
  'WebFetch(domain:api.github.com)',
  'WebFetch(domain:raw.githubusercontent.com)',
  'WebSearch',
  'WebSearch(*)',
  'Web*',
  '*',
];
