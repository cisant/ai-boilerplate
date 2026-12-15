// The module's own rules, as a local plugin. They work like no-restricted-syntax, but under their own
// names: no-restricted-syntax is the code-style module's, and setting it here would replace its
// selectors in the apps.
import {
  PUBLIC_SECRET_MESSAGE,
  PUBLIC_SECRET_SELECTORS,
  RAW_HTML_MESSAGE,
  RAW_HTML_SELECTORS,
} from './selectors.mjs';

/** A rule that reports every node one of the selectors matches, with the one message. */
const selectorRule = ({ selectors, message }) => ({
  meta: { type: 'problem', schema: [] },
  create: (context) =>
    Object.fromEntries(selectors.map((selector) => [selector, (node) => context.report({ node, message })])),
});

export const webSecurityPlugin = {
  meta: { name: 'web-security' },
  rules: {
    'no-raw-html': selectorRule({ selectors: RAW_HTML_SELECTORS, message: RAW_HTML_MESSAGE }),
    'no-public-secret': selectorRule({ selectors: PUBLIC_SECRET_SELECTORS, message: PUBLIC_SECRET_MESSAGE }),
  },
};
