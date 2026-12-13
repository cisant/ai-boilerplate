export function readDatabaseUrl() {
  const { env } = process;
  return env['DATABASE_URL'];
}
