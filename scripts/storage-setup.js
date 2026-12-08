import 'dotenv/config';
import { supabaseClient } from '../src/backend/adapters/supabase.js';
import { cli } from './lib.js';
await cli(async () => {
  const client = supabaseClient(process.env, true);
  const options = { public: false, fileSizeLimit: 5242880, allowedMimeTypes: ['image/jpeg', 'image/png'] };
  const { data: buckets, error } = await client.storage.listBuckets();
  if (error) throw error;
  for (const name of ['post-images', 'claim-evidence']) {
    const result = buckets.some(b => b.id === name)
      ? await client.storage.updateBucket(name, options) : await client.storage.createBucket(name, options);
    if (result.error) throw result.error;
    console.log('Private bucket ready:', name);
  }
});
