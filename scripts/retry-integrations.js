import { loadConfig } from '../src/backend/config.js';
import { compose } from '../src/backend/composition.js';
import { cli } from './lib.js';
await cli(async () => {
  const services = compose(loadConfig());
  try {
    const tasks = await services.db.transaction('api', r => r.tasks({ page: 1, limit: 20 }), { readOnly: true });
    for (const task of tasks) console.log(task.task_id, (await services.integrations.run(task.task_id)).status);
  } finally { await services.db.close(); }
});
