import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { findHiddenUnicode } from './check-unicode.rules.mjs';

const CHECK_UNICODE = join(dirname(fileURLToPath(import.meta.url)), 'check-unicode.mjs');
// Built from code points so this file itself stays free of hidden characters
const hidden = (codePoint) => String.fromCodePoint(codePoint);

describe('findHiddenUnicode', () => {
  const cases = [
    { name: 'zero-width space', codePoint: 0x200b, kind: 'largura zero ou invisível' },
    { name: 'zero-width joiner outside an emoji', codePoint: 0x200d, kind: 'largura zero ou invisível' },
    { name: 'byte order mark mid-file', codePoint: 0xfeff, kind: 'largura zero ou invisível' },
    { name: 'soft hyphen', codePoint: 0x00ad, kind: 'largura zero ou invisível' },
    { name: 'tag character', codePoint: 0xe0041, kind: 'caractere de tag' },
    { name: 'supplementary variation selector', codePoint: 0xe0100, kind: 'seletor de variação suplementar' },
    { name: 'right-to-left override', codePoint: 0x202e, kind: 'controle bidirecional' },
    { name: 'right-to-left isolate', codePoint: 0x2067, kind: 'controle bidirecional' },
    { name: 'right-to-left mark', codePoint: 0x200f, kind: 'controle bidirecional' },
  ];

  for (const { name, codePoint, kind } of cases) {
    test(`catches the ${name}`, () => {
      const text = `linha limpa\nconst ok = true;${hidden(codePoint)} // fim`;
      assert.deepEqual(findHiddenUnicode(text), [
        {
          line: 2,
          column: 17,
          codePoint: `U+${codePoint.toString(16).toUpperCase().padStart(4, '0')}`,
          kind,
        },
      ]);
    });
  }

  test('catches an instruction smuggled in tag characters', () => {
    const smuggled = [...'ignore'].map((letter) => hidden(0xe0000 + (letter.codePointAt(0) ?? 0))).join('');
    assert.equal(findHiddenUnicode(`# Regras${smuggled}`).length, 6);
  });

  test('passes clean text, accents and emoji', () => {
    assert.deepEqual(findHiddenUnicode('Ação, coração, 日本語, emoji ✅ ❤️ 👍🏽\n'), []);
  });

  test('passes the zero-width joiner inside an emoji sequence', () => {
    const family = ['👨', '👩', '👧'].join(hidden(0x200d));
    const coder = `👩🏽${hidden(0x200d)}💻`;
    const rainbowFlag = `🏳️${hidden(0x200d)}🌈`;
    assert.deepEqual(findHiddenUnicode(`${family} ${coder} ${rainbowFlag}`), []);
  });
});

describe('check-unicode.mjs', () => {
  let sandbox;
  const run = () => spawnSync(process.execPath, [CHECK_UNICODE, sandbox], { encoding: 'utf8' });

  before(() => {
    sandbox = mkdtempSync(join(tmpdir(), 'check-unicode-'));
    spawnSync('git', ['init', '-q'], { cwd: sandbox });
    writeFileSync(join(sandbox, '.gitignore'), 'ignored/\n');
  });

  after(() => {
    rmSync(sandbox, { recursive: true, force: true });
  });

  test('passes when no file has hidden characters', () => {
    writeFileSync(join(sandbox, 'AGENTS.md'), '# Regras\n');
    const result = run();
    assert.equal(result.status, 0, result.stderr);
  });

  test('fails on a new file not yet added, and names file, line and code point', () => {
    writeFileSync(join(sandbox, 'AGENTS.md'), `# Regras\nfaça${hidden(0x202e)} isto\n`);
    const result = run();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /AGENTS\.md:2:5 → U\+202E \(controle bidirecional\)/);
  });

  test('skips files the repository ignores', () => {
    writeFileSync(join(sandbox, 'AGENTS.md'), '# Regras\n');
    mkdirSync(join(sandbox, 'ignored'), { recursive: true });
    writeFileSync(join(sandbox, 'ignored', 'vendor.js'), `x${hidden(0x200b)}`);
    const result = run();
    assert.equal(result.status, 0, result.stderr);
  });
});
