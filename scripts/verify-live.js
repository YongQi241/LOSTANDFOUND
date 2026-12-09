import { loadConfig } from '../src/backend/config.js';
import { compose } from '../src/backend/composition.js';
import { cli } from './lib.js';
await cli(async () => {
  const services = compose(loadConfig());
  try {
    await services.db.verifyPrivileges();
    console.log('API, Auth and catalogue: connected; restricted privileges passed');
    const data = await services.catalog.list('categories');
    console.log('Public catalogue read passed; categories:', data.length);
  } finally { await services.db.close(); }
});
