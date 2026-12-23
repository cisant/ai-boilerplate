// Pure decisions of boilerplate-update.mjs. No I/O.
import { BOILERPLATE_REPOSITORY, COMMIT_PATTERN, STATUS_AHEAD } from './boilerplate-update.constants.mjs';

/** The GitHub path that compares the applied commit with main; null when the manifest has no commit. */
export function comparePath({ commit }) {
  if (!COMMIT_PATTERN.test(String(commit))) return null;
  return `repos/${BOILERPLATE_REPOSITORY}/compare/${commit}...main`;
}

/** Whether main changed the core or a module the project has. */
export function hasUpdate({ comparison, modules }) {
  const [status, ...files] = comparison.trim().split('\n');
  if (status !== STATUS_AHEAD) return false;
  const folders = ['core/', ...modules.map((module) => `modules/${module}/`)];
  return files.some((file) => folders.some((folder) => file.startsWith(folder)));
}
