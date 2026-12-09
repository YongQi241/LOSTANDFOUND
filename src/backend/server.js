import { loadConfig } from './config.js';
import { compose } from './composition.js';
import { createApp } from './app.js';

let services;
try {
  const config = loadConfig();
  services = compose(config);
  await services.db.verifyPrivileges();
  const server = createApp(services, config).listen(config.port, () => {
    process.stdout.write(`LOSTANDFOUND API listening on port ${config.port}\n`);
  });
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => {
    server.close(async () => { await services.db.close(); process.exit(0); });
  });
} catch {
  await services?.db.close();
  process.stderr.write('Backend startup failed. Check required environment variables and README.\n');
  process.exitCode = 1;
}
