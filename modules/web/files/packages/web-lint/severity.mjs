// The plugins' recommended sets mix warn and error. Here every rule they turn on is an error, so it
// fails any lint script, not only the root one that runs with --max-warnings 0.
const promote = (severity) => (severity === 'warn' ? 'error' : severity);

/** The same rules, each one at error unless it is off. */
export const asErrors = (rules) =>
  Object.fromEntries(
    Object.entries(rules).map(([ruleId, setting]) => [
      ruleId,
      Array.isArray(setting) ? [promote(setting[0]), ...setting.slice(1)] : promote(setting),
    ]),
  );
