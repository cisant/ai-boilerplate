// The SQL files of the versioned migrations, anywhere in the repository. Another migration tool's
// folder enters as one more pattern here; the checks below read plain PostgreSQL.
export const MIGRATION_FILES = [/(^|\/)prisma\/migrations\/[^/]+\/migration\.sql$/];

// `-- destrutiva: <path of the ADR>` on a line of its own, in the migration itself
export const MARKER = /^[ \t]*--[ \t]*destrutiva:[ \t]*(\S*)[ \t]*\r?$/gm;
// An ADR of the platform or of one demand (EXECUTION-CONTRACT.md §4)
export const ADR_PATH = /^\.sdd\/(features\/[^/]+\/)?DECISIONS\/[^/]+\.md$/;

// What database.md §2 calls destructive, by kind. `statement` is tested on a whole statement,
// `action` on each action of an ALTER TABLE; both get the text upper-cased, with comments gone, the
// inside of strings and quoted names blanked to `_` and whitespace collapsed.
export const DESTRUCTIVE = [
  { kind: 'DROP', statement: /^DROP (TABLE|SCHEMA|TYPE|VIEW|MATERIALIZED VIEW)\b/ },
  { kind: 'TRUNCATE', statement: /^TRUNCATE\b/ },
  { kind: 'DELETE sem WHERE', statement: /^DELETE FROM\b(?!.*\bWHERE\b)/ },
  { kind: 'UPDATE sem WHERE', statement: /^UPDATE\b(?!.*\bWHERE\b)/ },
  // In an ALTER TABLE, DROP is a column (COLUMN is optional) or a constraint
  { kind: 'DROP', action: /^DROP\b/ },
  { kind: 'RENAME', action: /^RENAME (?!CONSTRAINT\b)/ },
  { kind: 'troca de tipo', action: /^ALTER (COLUMN )?\S+ (SET DATA )?TYPE\b/ },
  { kind: 'SET NOT NULL', action: /^ALTER (COLUMN )?\S+ SET NOT NULL\b/ },
  // A column the database fills by itself (default, serial, generated) is not a NOT NULL without value
  {
    kind: 'ADD COLUMN NOT NULL sem DEFAULT',
    action:
      /^ADD (?!(CONSTRAINT|PRIMARY|UNIQUE|FOREIGN|CHECK|EXCLUDE)\b)(?=.*\bNOT NULL\b)(?!.*\b(DEFAULT|GENERATED|SERIAL|SMALLSERIAL|BIGSERIAL)\b)/,
  },
];

// The table an ALTER TABLE changes; what follows it is its list of actions
export const ALTER_TABLE = /^ALTER TABLE (IF EXISTS )?(ONLY )?("[^"]*"|[\w$]+)(\.("[^"]*"|[\w$]+))? ?\*? /;

// A comment, a string or a quoted name; an unclosed one runs to the end of the file
export const COMMENT_OR_QUOTED = /--[^\n]*|\/\*[\s\S]*?(\*\/|$)|'([^']|'')*'?|"([^"]|"")*"?/g;

export const COMMAND_PREVIEW_LENGTH = 120;

export const MESSAGES = {
  destructive: ({ file, line, kind, command }) =>
    `${file}:${line} → ${kind}: ${command}\n  Destrutivo (database.md §2). Siga o expandir e contrair (release.md §3), ou, com ADR, ponha na migração a linha "-- destrutiva: <caminho do ADR>".`,
  markerWithoutAdr: ({ file, line, path }) =>
    `${file}:${line} → a marcação "-- destrutiva: ${path}" não aponta para um ADR existente em .sdd/DECISIONS/ ou no DECISIONS/ de uma demanda.`,
  found: 'Migrações com passo destrutivo sem ADR (database.md §2, migracao.md passo 2):',
  gitFailed: 'git ls-files falhou: a checagem de migração lê a lista de arquivos do Git.',
};
