// Which apps are Next apps: the Next plugin lints only those, while accessibility and the web
// security rules lint every app. An app is Next when its own package.json depends on next.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dependsOnNext = ({ dependencies = {}, devDependencies = {} }) =>
  Object.hasOwn(dependencies, 'next') || Object.hasOwn(devDependencies, 'next');

/**
 * @param {string} appsPath the absolute path of the apps folder; each folder inside it is one app.
 * @returns {string[]} the names of the app folders whose package.json depends on next.
 */
export function findNextApps(appsPath) {
  if (!existsSync(appsPath)) return [];
  return readdirSync(appsPath, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((app) => {
      const manifest = join(appsPath, app, 'package.json');
      return existsSync(manifest) && dependsOnNext(JSON.parse(readFileSync(manifest, 'utf8')));
    });
}
