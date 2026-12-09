import 'dotenv/config';
import pg from 'pg';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pgOptions } from '../src/backend/config.js';

export async function migrationClient() {
  if (!process.env.MIGRATION_DATABASE_URL) throw new Error('MIGRATION_DATABASE_URL required');
  const options = pgOptions(process.env.MIGRATION_DATABASE_URL, {
    ...process.env, PGSSLROOTCERT: process.env.PGSSLROOTCERT || 'db/certs/supabase-root-2021.crt',
  });
  const client = new pg.Client(options);
  await client.connect();
  return client;
}
export async function migrations() {
  const names = (await readdir('db/migrations')).filter(n => /^\d+.*\.sql$/.test(n)).sort();
  return Promise.all(names.map(async name => {
    const sql = (await readFile('db/migrations/' + name, 'utf8')).replace(/\r\n/g, '\n');
    return { name, sql, checksum: createHash('sha256').update(sql).digest('hex'),
      legacyChecksum: createHash('sha256').update(sql.replace(/\n/g, '\r\n')).digest('hex') };
  }));
}
export async function cli(action) {
  try { await action(); }
  catch (error) {
    console.error('Operation failed:', /^[A-Z0-9_]{3,50}$/.test(error.code || '') ? error.code : 'CHECK_CONFIGURATION');
    process.exitCode = 1;
  }
}
