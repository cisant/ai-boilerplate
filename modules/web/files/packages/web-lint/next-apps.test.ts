import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, test } from 'vitest';

import { findNextApps } from './next-apps.mjs';

const fixturesDir = fileURLToPath(new URL('./lint-fixtures/', import.meta.url));

describe('findNextApps', () => {
  const sandboxes: string[] = [];
  const appsFolder = (apps: Record<string, object | undefined>) => {
    const appsPath = mkdtempSync(join(tmpdir(), 'web-lint-apps-'));
    sandboxes.push(appsPath);
    for (const [app, manifest] of Object.entries(apps)) {
      mkdirSync(join(appsPath, app));
      if (manifest !== undefined)
        writeFileSync(join(appsPath, app, 'package.json'), JSON.stringify(manifest));
    }
    return appsPath;
  };

  afterEach(() => {
    for (const sandbox of sandboxes.splice(0)) rmSync(sandbox, { recursive: true, force: true });
  });

  test('lists only the fixtures app whose package.json depends on next', () => {
    expect(findNextApps(fixturesDir)).toEqual(['web']);
  });

  test('takes next from dependencies or devDependencies, and skips an app without package.json', () => {
    const appsPath = appsFolder({
      site: { dependencies: { next: '16.5.1' } },
      docs: { devDependencies: { next: '16.5.1' } },
      admin: { dependencies: { react: '19.2.0' } },
      bare: undefined,
    });

    expect(new Set(findNextApps(appsPath))).toEqual(new Set(['docs', 'site']));
  });

  test('gives no app when the apps folder does not exist', () => {
    expect(findNextApps(join(fixturesDir, 'missing'))).toEqual([]);
  });
});
