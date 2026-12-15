// The migrations of this project, and the proof of the check (database.md §2). The cases live in
// strings, never in a prisma/migrations/ folder: copied into a project, this test would read them as
// the project's own migrations.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { MESSAGES } from './destructive-migrations.constants.mjs';
import {
  checkMigration,
  findDestructiveCommands,
  listMigrationFiles,
  readMarkers,
} from './destructive-migrations.rules.mjs';

const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const MIGRATION = 'prisma/migrations/20261214000000_change/migration.sql';
const ADR = '.sdd/DECISIONS/ADR-2026-12-14-remove-legacy-name.md';
// What Prisma writes before the change, so each command lands on line 4
const PREAMBLE = '-- CreateTable\nCREATE TABLE "Log" ("id" TEXT NOT NULL);\n\n';

const findIn = (command) => findDestructiveCommands(`${PREAMBLE}${command}\n`);

describe('listMigrationFiles', () => {
  test('takes every migration.sql of a prisma/migrations folder, wherever it is', () => {
    const files = [
      'prisma/migrations/20261214000000_init/migration.sql',
      'packages/db/prisma/migrations/20261214000000_init/migration.sql',
      'prisma/migrations/migration_lock.toml',
      'prisma/schema.prisma',
      'prisma/migrations/a/b/migration.sql',
      'notprisma/migrations/20261214000000_init/migration.sql',
    ];
    assert.deepEqual(listMigrationFiles(files), files.slice(0, 2));
  });
});

describe('findDestructiveCommands', () => {
  const destructive = [
    ['DROP', 'DROP TABLE "User";'],
    ['DROP', 'DROP TABLE IF EXISTS "public"."User" CASCADE;'],
    ['DROP', 'ALTER TABLE "User" DROP COLUMN "name";'],
    ['DROP', 'ALTER TABLE ONLY "User" DROP "name";'],
    ['DROP', 'DROP SCHEMA "legacy" CASCADE;'],
    ['DROP', 'DROP TYPE "Role";'],
    ['DROP', 'DROP VIEW "ActiveUser";'],
    ['DROP', 'DROP MATERIALIZED VIEW "Report";'],
    ['DROP', 'ALTER TABLE "Post" DROP CONSTRAINT "Post_authorId_fkey";'],
    ['TRUNCATE', 'TRUNCATE "Log";'],
    ['DELETE sem WHERE', 'DELETE FROM "Session";'],
    ['UPDATE sem WHERE', 'UPDATE "User" SET "active" = false;'],
    ['RENAME', 'ALTER TABLE "User" RENAME TO "Account";'],
    ['RENAME', 'ALTER TABLE "User" RENAME COLUMN "name" TO "fullName";'],
    ['troca de tipo', 'ALTER TABLE "User" ALTER COLUMN "age" TYPE SMALLINT USING ("age"::SMALLINT);'],
    ['troca de tipo', 'ALTER TABLE "User" ALTER COLUMN "age" SET DATA TYPE SMALLINT;'],
    ['SET NOT NULL', 'ALTER TABLE "User" ALTER COLUMN "email" SET NOT NULL;'],
    ['ADD COLUMN NOT NULL sem DEFAULT', 'ALTER TABLE "User" ADD COLUMN "email" TEXT NOT NULL;'],
  ];

  for (const [kind, command] of destructive) {
    test(`flags ${command} as ${kind}, on its line`, () => {
      const [finding, ...rest] = findIn(command);
      assert.deepEqual(rest, []);
      assert.equal(finding.kind, kind);
      assert.equal(finding.line, 4);
      assert.equal(finding.command, command.slice(0, -1));
    });
  }

  test('flags each action of an ALTER TABLE on the line where it is written', () => {
    // What Prisma writes when a field is renamed in schema.prisma
    const rename = 'ALTER TABLE "User" DROP COLUMN "name",\nADD COLUMN "fullName" TEXT;';
    assert.deepEqual(
      findIn(rename).map(({ kind, line }) => ({ kind, line })),
      [{ kind: 'DROP', line: 4 }],
    );
    const later =
      'ALTER TABLE "User" ADD COLUMN "fullName" TEXT,\nDROP COLUMN "name",\nALTER COLUMN "email" SET NOT NULL;';
    assert.deepEqual(
      findIn(later).map(({ kind, line }) => ({ kind, line })),
      [
        { kind: 'DROP', line: 5 },
        { kind: 'SET NOT NULL', line: 6 },
      ],
    );
  });

  test("flags the change of a column's type and the dropped type when Prisma removes an enum value", () => {
    const enumChange = `BEGIN;
CREATE TYPE "Role_new" AS ENUM ('USER');
ALTER TABLE "User" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "Role_old";
COMMIT;`;
    assert.deepEqual(
      findIn(enumChange).map(({ kind, line }) => ({ kind, line })),
      [
        { kind: 'troca de tipo', line: 6 },
        { kind: 'DROP', line: 9 },
      ],
    );
  });

  test('passes an additive migration', () => {
    const additive = `CREATE TABLE "Post" (
    "id" TEXT NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    CONSTRAINT "Post_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "User" ADD COLUMN "nickname" TEXT;
ALTER TABLE "User" ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "number" SERIAL NOT NULL;
CREATE INDEX "Post_price_idx" ON "Post"("price");
CREATE UNIQUE INDEX CONCURRENTLY "User_email_key" ON "User"("email");
ALTER TABLE "Post" ADD CONSTRAINT "Post_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "User" ALTER COLUMN "nickname" DROP NOT NULL, ALTER COLUMN "active" DROP DEFAULT;
ALTER TYPE "Role" ADD VALUE 'ADMIN';
DROP INDEX "Post_old_idx";
UPDATE "User" SET "active" = true WHERE "active" IS NULL;
DELETE FROM "Session" WHERE "expiresAt" < now();`;
    assert.deepEqual(findIn(additive), []);
  });

  test('ignores commands inside comments, strings and quoted names', () => {
    const quiet = `-- DROP TABLE "User";
/* TRUNCATE "Log";
   DELETE FROM "Session"; */
INSERT INTO "Note" ("text") VALUES ('DROP TABLE x; TRUNCATE y; it''s');
CREATE TABLE "DROP TABLE" ("id" TEXT);`;
    assert.deepEqual(findIn(quiet), []);
  });
});

describe('readMarkers', () => {
  test('reads the cited path and the line of each marker', () => {
    assert.deepEqual(readMarkers(`-- AlterTable\n  --  destrutiva: ${ADR}  \nDROP TABLE "User";\n`), [
      { line: 2, path: ADR },
    ]);
  });

  test('a marker inside another comment line does not count', () => {
    assert.deepEqual(readMarkers(`-- veja -- destrutiva: ${ADR}\n`), []);
  });
});

describe('checkMigration', () => {
  const dropColumn = 'ALTER TABLE "User" DROP COLUMN "name";\n';

  test('fails a destructive command with the file, the line and what to do', () => {
    const [finding, ...rest] = checkMigration({ file: MIGRATION, sql: `\n${dropColumn}`, files: [] });
    assert.deepEqual(rest, []);
    assert.equal(
      finding,
      MESSAGES.destructive({
        file: MIGRATION,
        line: 2,
        kind: 'DROP',
        command: 'ALTER TABLE "User" DROP COLUMN "name"',
      }),
    );
    assert.match(finding, /prisma\/migrations\/20261214000000_change\/migration\.sql:2/);
    assert.match(finding, /-- destrutiva: <caminho do ADR>/);
  });

  test('passes a destructive migration marked with an ADR that exists', () => {
    const sql = `-- destrutiva: ${ADR}\n${dropColumn}`;
    assert.deepEqual(checkMigration({ file: MIGRATION, sql, files: [ADR, MIGRATION] }), []);
  });

  test("passes a marker that cites an ADR in a demand's DECISIONS/", () => {
    const adr = '.sdd/features/2026-12-14-rename-user/DECISIONS/ADR-2026-12-14-drop-name.md';
    const sql = `-- destrutiva: ${adr}\n${dropColumn}`;
    assert.deepEqual(checkMigration({ file: MIGRATION, sql, files: [adr] }), []);
  });

  test('fails a marker whose ADR does not exist, and the command it meant to cover', () => {
    const sql = `-- destrutiva: ${ADR}\n${dropColumn}`;
    assert.deepEqual(checkMigration({ file: MIGRATION, sql, files: [] }), [
      MESSAGES.markerWithoutAdr({ file: MIGRATION, line: 1, path: ADR }),
      MESSAGES.destructive({
        file: MIGRATION,
        line: 2,
        kind: 'DROP',
        command: 'ALTER TABLE "User" DROP COLUMN "name"',
      }),
    ]);
  });

  test('fails a marker that cites a file outside DECISIONS/, or nothing', () => {
    const outside = `-- destrutiva: README.md\n${dropColumn}`;
    assert.equal(checkMigration({ file: MIGRATION, sql: outside, files: ['README.md'] }).length, 2);
    const empty = '-- destrutiva:\nCREATE TABLE "Log" ("id" TEXT);\n';
    assert.deepEqual(checkMigration({ file: MIGRATION, sql: empty, files: [] }), [
      MESSAGES.markerWithoutAdr({ file: MIGRATION, line: 1, path: '' }),
    ]);
  });
});

// The check of this project itself: test:tooling runs it in pnpm verify and in the CI test job, so a
// destructive migration without an ADR fails both. New files count before they are committed.
describe('the migrations of this project', () => {
  test('none is destructive without an ADR', () => {
    const listed = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    });
    assert.equal(listed.status, 0, `${MESSAGES.gitFailed}\n${listed.stderr}`);
    const files = listed.stdout
      .split('\n')
      .filter((file) => file !== '' && existsSync(join(REPO_ROOT, file)));
    const findings = listMigrationFiles(files).flatMap((file) =>
      checkMigration({ file, sql: readFileSync(join(REPO_ROOT, file), 'utf8'), files }),
    );
    assert.deepEqual(findings, [], `${MESSAGES.found}\n${findings.join('\n')}`);
  });
});
