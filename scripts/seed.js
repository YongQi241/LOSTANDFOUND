import { readFile } from 'node:fs/promises';
import { cli, migrationClient } from './lib.js';
await cli(async () => {
  const client = await migrationClient();
  try {
    await client.query('BEGIN');
    await client.query(await readFile('db/seed.sql', 'utf8'));
    await client.query('COMMIT');
    console.log('Development catalogue seeded (no test accounts created).');
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { await client.end(); }
});
