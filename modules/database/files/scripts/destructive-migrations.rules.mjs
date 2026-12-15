import {
  ADR_PATH,
  ALTER_TABLE,
  COMMAND_PREVIEW_LENGTH,
  COMMENT_OR_QUOTED,
  DESTRUCTIVE,
  MARKER,
  MESSAGES,
  MIGRATION_FILES,
} from './destructive-migrations.constants.mjs';

const isComment = (token) => token.startsWith('--') || token.startsWith('/*');
const blank = (text) => text.replace(/[^\n]/g, ' ');
const blankInside = (quoted) =>
  `${quoted[0]}${quoted.slice(1, -1).replace(/[^\n]/g, '_')}${quoted.slice(-1)}`;
const lineAt = ({ text, offset }) => text.slice(0, offset).split('\n').length;
const collapse = (text) => text.trim().replace(/\s+/g, ' ');

/** The migration SQL files among the repository's files. */
export function listMigrationFiles(files) {
  return files.filter((file) => MIGRATION_FILES.some((pattern) => pattern.test(file)));
}

/**
 * Two copies of the SQL, both as long as it, so an offset falls on the same line in all three:
 * `readable` without comments, `code` also with the inside of strings and quoted names blanked.
 */
function maskSql(sql) {
  return {
    readable: sql.replace(COMMENT_OR_QUOTED, (token) => (isComment(token) ? blank(token) : token)),
    code: sql.replace(COMMENT_OR_QUOTED, (token) => (isComment(token) ? blank(token) : blankInside(token))),
  };
}

/** The pieces of `text` between `start` and `end` split at `separator` outside parentheses. */
function splitTopLevel({ text, separator, start = 0, end = text.length }) {
  const pieces = [];
  let depth = 0;
  let pieceStart = start;
  for (let index = start; index < end; index += 1) {
    const char = text[index];
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char !== separator || depth !== 0) continue;
    pieces.push({ start: pieceStart, end: index });
    pieceStart = index + 1;
  }
  pieces.push({ start: pieceStart, end });
  return pieces.filter((piece) => text.slice(piece.start, piece.end).trim() !== '');
}

/** The pieces a statement is judged by: itself, or each action of an ALTER TABLE. */
function commandsOf({ code, statement }) {
  const text = collapse(code.slice(statement.start, statement.end)).toUpperCase();
  if (!ALTER_TABLE.test(text)) return [{ ...statement, key: 'statement', text }];
  return splitTopLevel({ text: code, separator: ',', ...statement }).map((action, index) => {
    const actionText = collapse(code.slice(action.start, action.end)).toUpperCase();
    return { ...action, key: 'action', text: index === 0 ? actionText.replace(ALTER_TABLE, '') : actionText };
  });
}

const preview = (text) => {
  const command = collapse(text);
  return command.length > COMMAND_PREVIEW_LENGTH ? `${command.slice(0, COMMAND_PREVIEW_LENGTH)}…` : command;
};

/**
 * The destructive commands of a migration (database.md §2), each with its line, its kind and its
 * text. Comments do not count, nor what is inside a string or a quoted name.
 */
export function findDestructiveCommands(sql) {
  const { readable, code } = maskSql(sql);
  const commands = splitTopLevel({ text: code, separator: ';' }).flatMap((statement) =>
    commandsOf({ code, statement }),
  );
  return commands.flatMap(({ start, end, key, text }) => {
    const rule = DESTRUCTIVE.find((candidate) => candidate[key]?.test(text));
    if (rule === undefined) return [];
    const offset = start + (code.slice(start, end).length - code.slice(start, end).trimStart().length);
    return [
      { line: lineAt({ text: code, offset }), kind: rule.kind, command: preview(readable.slice(start, end)) },
    ];
  });
}

/** The `-- destrutiva: <path>` lines of a migration, with their line and the path they cite. */
export function readMarkers(sql) {
  return [...sql.matchAll(MARKER)].map((match) => ({
    line: lineAt({ text: sql, offset: match.index }),
    path: match[1],
  }));
}

/**
 * What keeps one migration from passing: each marker that cites no existing ADR and, unless one
 * marker cites an existing ADR, each destructive command. Empty when it passes.
 * @param {{ file: string, sql: string, files: string[] }} input
 */
export function checkMigration({ file, sql, files }) {
  const markers = readMarkers(sql);
  const withoutAdr = markers.filter(({ path }) => !ADR_PATH.test(path) || !files.includes(path));
  const markerFindings = withoutAdr.map(({ line, path }) => MESSAGES.markerWithoutAdr({ file, line, path }));
  if (markers.length > withoutAdr.length) return markerFindings;
  const destructive = findDestructiveCommands(sql).map((command) =>
    MESSAGES.destructive({ file, ...command }),
  );
  return [...markerFindings, ...destructive];
}
