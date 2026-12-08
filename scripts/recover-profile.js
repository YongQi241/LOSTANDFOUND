import { z } from 'zod';
import { migrationClient, cli } from './lib.js';
import { supabaseClient } from '../src/backend/adapters/supabase.js';
import { Repository } from '../src/backend/repositories/repository.js';
import { email, id } from '../src/backend/services/validation.js';
await cli(async () => {
  const userId = id.parse(process.argv[2]);
  const { data, error } = await supabaseClient(process.env, true).auth.admin.getUserById(userId);
  if (error) throw error;
  const address = email.parse(data.user.email);
  const name = z.string().trim().min(1).max(150).parse(data.user.user_metadata.full_name);
  const client = await migrationClient();
  try {
    await client.query('BEGIN');
    const r = new Repository(client);
    await r.registrationLock(address);
    if (!await r.domainApproved(address.split('@')[1])) throw new Error('Unapproved school domain');
    if (!await r.actor(userId)) await r.createProfile(data.user, { email: address, full_name: name });
    await client.query('COMMIT');
    console.log('Profile recovery completed using verified provider identity.');
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { await client.end(); }
});
