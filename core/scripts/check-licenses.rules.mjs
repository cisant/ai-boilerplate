/**
 * Whether an SPDX expression is acceptable: `A OR B` needs one allowed side, `A AND B` needs both.
 * Anything not understood (`UNLICENSED`, `Unknown`, `SEE LICENSE IN ...`) is not allowed.
 */
export function isLicenseAllowed({ license, allowed }) {
  const expression = license.replace(/[()]/g, '').trim();
  if (expression.includes(' OR ')) {
    return expression.split(' OR ').some((part) => isLicenseAllowed({ license: part, allowed }));
  }
  if (expression.includes(' AND ')) {
    return expression.split(' AND ').every((part) => isLicenseAllowed({ license: part, allowed }));
  }
  return allowed.includes(expression);
}

/**
 * Exceptions that do not say which package and why: an exception is a recorded decision, and one
 * without its reason cannot be reviewed.
 * @param {{ policy: { exceptions: Array<{ package?: unknown, reason?: unknown }> } }} input
 */
export function findIncompleteExceptions({ policy }) {
  const isFilled = (value) => typeof value === 'string' && value.trim() !== '';
  return policy.exceptions.filter((exception) => !isFilled(exception.package) || !isFilled(exception.reason));
}

/**
 * Packages whose license is outside the policy and not excepted by name.
 * @param {{ report: Record<string, Array<{ name: string, versions: string[] }>>, policy: { allowed: string[], exceptions: Array<{ package: string }> } }} input
 */
export function findLicenseViolations({ report, policy }) {
  const excepted = policy.exceptions.map((exception) => exception.package);
  return Object.entries(report)
    .filter(([license]) => !isLicenseAllowed({ license, allowed: policy.allowed }))
    .flatMap(([license, packages]) =>
      packages
        .filter((dependency) => !excepted.includes(dependency.name))
        .map((dependency) => ({ name: dependency.name, versions: dependency.versions, license })),
    );
}
