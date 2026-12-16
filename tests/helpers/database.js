import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';
import { randomUUID } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { Repository } from '../../src/backend/repositories/repository.js';
import { compose } from '../../src/backend/composition.js';
import { createApp } from '../../src/backend/app.js';
import { tokenSession } from './unit.js';

export async function fixture() {
  const url = process.env.TEST_DATABASE_URL;
  if (url && new URL(url).pathname !== '/lostandfound_test') throw new Error('Tests may reset only lostandfound_test');
  const engine = url ? new pg.Pool({ connectionString: url, max: 12 }) : new PGlite();
  const exec = sql => url ? engine.query(sql) : engine.exec(sql);
  const query = (sql, params) => engine.query(sql, params);
  await exec('DROP SCHEMA IF EXISTS app CASCADE; DROP SCHEMA IF EXISTS private CASCADE; DROP SCHEMA IF EXISTS auth CASCADE; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,email_confirmed_at timestamptz)');
  await exec("DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF; IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; END $$");
  for (const name of (await readdir('db/migrations')).sort()) await exec(await readFile('db/migrations/' + name, 'utf8'));
  await exec(await readFile('db/seed.sql', 'utf8'));
  const ids = Object.fromEntries(['owner', 'claimant', 'second', 'reporter1', 'reporter2', 'reporter3', 'admin', 'unverified', 'banned'].map(key => [key, randomUUID()]));
  const users = new Map(), sessions = new Map();
  for (const [name, id] of Object.entries(ids)) {
    await query('INSERT INTO auth.users(id) VALUES($1)', [id]);
    await exec('BEGIN');
    await query(`INSERT INTO app.users(user_id,full_name,role,is_verified,status,ban_reason) VALUES($1,$2,$3,$4,$5,$6)`,
      [id, 'Synthetic ' + name, name === 'admin' ? 'ADMIN' : 'STUDENT', name !== 'unverified', name === 'banned' ? 'BANNED' : 'ACTIVE', name === 'banned' ? 'Synthetic ban' : null]);
    await query('INSERT INTO private.user_contacts(user_id,university_email,email_domain) VALUES($1,$2,$3)', [id, name + '@student.hcmus.edu.vn', 'student.hcmus.edu.vn']);
    const session = tokenSession(id, randomUUID());
    const payload = JSON.parse(Buffer.from(session.access_token.split('.')[1], 'base64url'));
    await query('INSERT INTO app.sessions(session_id,user_id,expires_at) VALUES($1,$2,$3)', [payload.session_id, id, new Date(payload.exp * 1000)]);
    await exec('COMMIT');
    users.set(session.access_token, { id, email: name + '@student.hcmus.edu.vn', email_confirmed_at: name === 'unverified' ? null : new Date().toISOString() });
    sessions.set(name, session);
  }
  let serial = Promise.resolve();
  const db = {
    publicQuery(callback) { return this.transaction('api', callback, { readOnly: true }); },
    async transaction(scope, callback, { readOnly = false } = {}) {
      const operation = async () => {
        const client = url ? await engine.connect() : engine;
        const role = { api: 'lf_api', auth: 'lf_auth', catalog: 'lf_catalog' }[scope];
        try {
          await client.query(readOnly ? 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY' : 'BEGIN');
          await client.query('SET LOCAL ROLE ' + role);
          const result = await callback(new Repository(client));
          await client.query('COMMIT');
          return result;
        } catch (error) { await client.query('ROLLBACK'); throw error; }
        finally { if (url) client.release(); }
      };
      if (url) return operation();
      const next = serial.then(operation, operation);
      serial = next.catch(() => {});
      return next;
    },
  };
  const storageObjects = new Map();
  const storage = {
    async upload(bucket, key, bytes) { storageObjects.set(bucket + '/' + key, bytes); },
    async remove(bucket, key) { storageObjects.delete(bucket + '/' + key); },
    async signedUrl(bucket, key) { return { url: 'https://storage.invalid/' + bucket + '/' + key, expires_at: new Date(Date.now() + 60000).toISOString() }; },
    async signedUrls(bucket, keys) { return new Map(await Promise.all(keys.map(async key => [key, await this.signedUrl(bucket, key)]))); },
  };
  const provider = {
    async verify(token) {
      const user = users.get(token);
      if (!user) throw Object.assign(new Error('Invalid token'), { status: 401, code: 'INVALID_TOKEN' });
      const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
      return { userId: user.id, sessionId: payload.session_id, user };
    },
    async logout() {}, async ban() {},
  };
  const services = compose({}, { db, provider, storage, mail: { async schoolDecision() { throw new Error('SMTP unavailable fixture'); } } });
  const app = createApp(services, { rateLimits: false });
  return { app, services, ids, sessions, storageObjects, query, exec, db, engine,
    token: name => sessions.get(name).access_token,
    close: () => url ? engine.end() : engine.close(),
  };
}
