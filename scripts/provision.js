import { readFile, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { parse } from 'dotenv';
import { cli, migrationClient } from './lib.js';

await cli(async () => {
  const client = await migrationClient();
  let contents = await readFile('.env', 'utf8');
  const local = parse(contents);
  const entries = [
    ['DATABASE_URL', 'lf_runtime', 'lf_api'], ['AUTH_DATABASE_URL', 'lf_auth_runtime', 'lf_auth'],
    ['CATALOG_DATABASE_URL', 'lf_catalog_runtime', 'lf_catalog'],
  ];
  const append = (key, value) => {
    const line = key + '=' + JSON.stringify(value);
    const pattern = new RegExp('^' + key + '=.*$', 'm');
    contents = pattern.test(contents) ? contents.replace(pattern, () => line) : contents.trimEnd() + '\n' + line + '\n';
  };
  try {
    await client.query('BEGIN');
    for (const [key, role, group] of entries) {
      const exists = (await client.query('SELECT 1 FROM pg_roles WHERE rolname=$1', [role])).rowCount;
      if (exists && local[key]) { console.log('Keeping existing identity:', role); continue; }
      if (exists) throw Object.assign(new Error('Runtime identity already exists without local credential'), { code: 'ROLE_ALREADY_EXISTS' });
      const password = randomBytes(32).toString('base64url');
      await client.query(`CREATE ROLE ${pg.escapeIdentifier(role)} LOGIN INHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD ${pg.escapeLiteral(password)}`);
      await client.query(`GRANT ${pg.escapeIdentifier(group)} TO ${pg.escapeIdentifier(role)}`);
      const connection = new URL(process.env.MIGRATION_DATABASE_URL);
      const originalUser = decodeURIComponent(connection.username);
      const suffix = originalUser.includes('.') ? originalUser.slice(originalUser.indexOf('.')) : '';
      connection.username = role + suffix;
      connection.password = password;
      append(key, connection.toString());
    }
    if (!local.PGSSLROOTCERT) append('PGSSLROOTCERT', 'db/certs/supabase-root-2021.crt');
    // Write credentials before committing role creation; a failed commit is safe to retry.
    await writeFile('.env', contents, { mode: 0o600 });
    await client.query('COMMIT');
    console.log('Runtime identities ready; credentials saved only in ignored .env');
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { await client.end(); }
});
