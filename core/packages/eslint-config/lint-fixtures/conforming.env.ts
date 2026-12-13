// The env module is the one file that reads process.env (code.md §6)
export function readDatabaseUrl() {
  return process.env['DATABASE_URL'];
}
