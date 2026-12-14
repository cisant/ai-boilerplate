// AST selectors of the module's own rules. Each group enforces one section of
// `.sdd/knowledge/contexts/web-security.md`; the message names the section so the fix is one click away.

const WEB_SECURITY = '.sdd/knowledge/contexts/web-security.md';

// §1: raw HTML skips the framework's escaping, whether React's prop or the DOM's own sinks
export const RAW_HTML_MESSAGE = `Raw HTML is forbidden by default (${WEB_SECURITY} §1). Render text through the framework's escaping, or change this rule and §1 in the same PR.`;
const HTML_SINK = /^(innerHTML|outerHTML)$/;
export const RAW_HTML_SELECTORS = [
  "JSXAttribute[name.name='dangerouslySetInnerHTML']",
  // createElement(tag, { dangerouslySetInnerHTML }) and props objects spread into JSX
  ":matches(Property[key.name='dangerouslySetInnerHTML'], Property[key.value='dangerouslySetInnerHTML'])",
  `AssignmentExpression[left.property.name=${HTML_SINK}]`,
  "CallExpression[callee.property.name='insertAdjacentHTML']",
  "CallExpression[callee.object.name='document'][callee.property.name=/^(write|writeln)$/]",
];

// §1: a variable with a public prefix goes into the bundle, so its name never says secret or token.
// The prefixes are those the common bundlers and frameworks inline: Next, Vite, SvelteKit and Astro,
// Create React App, Expo, Nuxt, Gatsby.
export const PUBLIC_SECRET_MESSAGE = `A variable with a public prefix (NEXT_PUBLIC_, VITE_, PUBLIC_ and the like) goes into the browser bundle: never a secret or token (${WEB_SECURITY} §1).`;
const PUBLIC_SECRET_NAME =
  /^(NEXT_PUBLIC_|VITE_|PUBLIC_|REACT_APP_|EXPO_PUBLIC_|NUXT_PUBLIC_|GATSBY_)[A-Z0-9_]*(SECRET|TOKEN|PASSWORD|PASSWD|PRIVATE|CREDENTIAL|SERVICE_ROLE)/;
export const PUBLIC_SECRET_SELECTORS = [
  `Identifier[name=${PUBLIC_SECRET_NAME}]`,
  `Literal[value=${PUBLIC_SECRET_NAME}]`,
];
