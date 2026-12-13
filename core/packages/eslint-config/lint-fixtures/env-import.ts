import { env } from 'node:process';

export function readDatabaseUrl() {
  return env['DATABASE_URL'];
}
