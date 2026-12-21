import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { z } from 'zod';

export function loadConfig(env = process.env) {
  const required = z.object({
    SUPABASE_URL: z.url(), SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
    SUPABASE_SECRET_KEY: z.string().min(1), DATABASE_URL: z.string().min(1),
    AUTH_DATABASE_URL: z.string().min(1), CATALOG_DATABASE_URL: z.string().min(1),
  }).parse(env);
  return {
    ...required, port: Number(env.PORT || 3000),
    apiPoolMax: z.coerce.number().int().positive().default(8).parse(env.API_DB_POOL_MAX),
    origin: env.CORS_ORIGIN || 'http://localhost:5173',
    notifications: z.enum(['true', 'false']).default('true').parse(env.ENABLE_NOTIFICATIONS) === 'true',
    redirectUrl: env.AUTH_REDIRECT_URL,
  };
}

export function pgOptions(connectionString, env = process.env) {
  const url = new URL(connectionString);
  for (const key of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert']) url.searchParams.delete(key);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  return {
    connectionString: url.toString(),
    ssl: local ? false : {
      rejectUnauthorized: true,
      ...(env.PGSSLROOTCERT ? { ca: readFileSync(env.PGSSLROOTCERT, 'utf8') } : {}),
    },
    max: 4, connectionTimeoutMillis: 10000, idleTimeoutMillis: 30000,
    statement_timeout: 15000, application_name: 'lostandfound-backend',
  };
}
