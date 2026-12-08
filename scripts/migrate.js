import { cli, migrationClient, migrations } from './lib.js';
await cli(async () => {
  const client = await migrationClient();
  try {
    await client.query("SELECT pg_advisory_lock(hashtext('lostandfound-migrations'))");
    await client.query('CREATE SCHEMA IF NOT EXISTS lf_migrations; REVOKE ALL ON SCHEMA lf_migrations FROM PUBLIC');
    await client.query('CREATE TABLE IF NOT EXISTS lf_migrations.history(name text PRIMARY KEY,checksum text NOT NULL,applied_at timestamptz NOT NULL DEFAULT now())');
    for (const migration of await migrations()) {
      const existing = (await client.query('SELECT checksum FROM lf_migrations.history WHERE name=$1', [migration.name])).rows[0];
      if (existing) {
        if (existing.checksum !== migration.checksum) {
          if (existing.checksum !== migration.legacyChecksum) throw Object.assign(new Error('Migration checksum mismatch'), { code: 'MIGRATION_CHANGED' });
          // Normalize only the identical CRLF baseline recorded by early Windows setup.
          await client.query('UPDATE lf_migrations.history SET checksum=$2 WHERE name=$1', [migration.name, migration.checksum]);
        }
        console.log('Already applied:', migration.name);
        continue;
      }
      await client.query('BEGIN');
      try {
        await client.query(migration.sql);
        await client.query('INSERT INTO lf_migrations.history(name,checksum) VALUES($1,$2)', [migration.name, migration.checksum]);
        await client.query('COMMIT');
        console.log('Applied:', migration.name);
      } catch (error) { await client.query('ROLLBACK'); throw error; }
    }
  } finally { await client.end(); }
});
