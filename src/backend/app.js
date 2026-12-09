import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { randomUUID } from 'node:crypto';
import { routes } from './http/routes.js';
import { AppError, errorResponse } from './shared/errors.js';

export function createApp(services, options = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => { req.id = randomUUID(); res.set('X-Request-Id', req.id); next(); });
  app.use(helmet());
  app.use(cors({ origin: options.origin || 'http://localhost:5173', credentials: false }));
  app.use(express.json({ limit: '64kb' }));
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.get('/ready', async (_req, res) => {
    await services.db.transaction('api', r => r.one('SELECT 1 FROM app.categories LIMIT 1'), { readOnly: true });
    res.json({ status: 'ready' });
  });
  app.use(routes(services, options));
  app.use(() => { throw new AppError(404, 'NOT_FOUND', 'Route not found'); });
  app.use(errorResponse);
  return app;
}
