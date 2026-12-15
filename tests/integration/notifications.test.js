import { beforeAll, afterAll, test, expect } from '@jest/globals';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { fixture } from '../helpers/database.js';
import { lostInput } from '../helpers/unit.js';
import { createApp } from '../../src/backend/app.js';

let f;
beforeAll(async () => { f = await fixture(); }, 90000);
afterAll(async () => { if (f) await f.close(); }, 30000);
const as = (method, path, user = 'owner') => request(f.app)[method](path).auth(f.token(user), { type: 'bearer' });
async function post() {
  const result = await as('post', '/posts').send(lostInput());
  expect(result.status).toBe(201); return result.body.data.post_id;
}
async function claim(postId, user = 'claimant') {
  const result = await as('post', '/posts/' + postId + '/claims', user).send({ claim_message: 'Synthetic library evidence' });
  expect(result.status).toBe(201); return result.body.data.claim_id;
}
async function list(user = 'owner') {
  const result = await as('get', '/notifications', user);
  expect(result.status).toBe(200); expect(result.headers['cache-control']).toBe('no-store');
  return result.body.data;
}
async function count(user = 'owner') {
  const result = await as('get', '/notifications/unread-count', user);
  expect(result.status).toBe(200); expect(result.headers['cache-control']).toBe('no-store');
  return result.body.data.unread_count;
}
async function report(postId, user) {
  const result = await as('post', '/posts/' + postId + '/reports', user).send({ reason: 'SPAM' });
  expect(result.status).toBe(201);
}
test('FR09 endpoints default to enabled; authenticated empty inbox/count are valid', async () => {
  expect(await list()).toEqual([]); expect(await count()).toBe(0);
  for (const path of ['/notifications', '/notifications/unread-count']) {
    expect((await request(f.app).get(path)).status).toBe(401);
    for (const user of ['unverified', 'banned']) expect((await as('get', path, user)).status).toBe(403);
  }
});
test('new Claim notifies only the post owner with safe routing context', async () => {
  const p = await post(), c = await claim(p);
  const items = await list();
  expect(items).toHaveLength(1);
  expect(items[0]).toMatchObject({ post_id: p, claim_id: c, event_type: 'CLAIM_RECEIVED', message_code: 'CLAIM_RECEIVED', read_at: null });
  expect(Object.keys(items[0]).sort()).toEqual(['notification_id', 'post_id', 'claim_id', 'event_type', 'message_code', 'read_at', 'created_at'].sort());
  expect(JSON.stringify(items)).not.toMatch(/0901234567|@|claim_message|security_answer|proof_object_key|contact/);
  expect(await list('claimant')).toEqual([]); expect(await list('admin')).toEqual([]);
  expect(await count()).toBe(1); expect(await count('claimant')).toBe(0);
  // Duplicate pending Claim fails and does not enqueue a second event.
  expect((await as('post', '/posts/' + p + '/claims', 'claimant').send({ claim_message: 'Duplicate' })).status).toBe(409);
  expect((await list()).filter(n => n.claim_id === c)).toHaveLength(1);
});
test('only recipient can mark read; admin has no bypass; repeated read is idempotent', async () => {
  const item = (await list())[0];
  for (const user of ['claimant', 'admin']) {
    expect((await as('patch', '/notifications/' + item.notification_id + '/read', user)).status).toBe(404);
  }
  expect((await request(f.app).patch('/notifications/' + item.notification_id + '/read')).status).toBe(401);
  expect((await as('patch', '/notifications/not-a-uuid/read')).status).toBe(422);
  expect((await as('patch', '/notifications/' + randomUUID() + '/read')).status).toBe(404);
  expect(await count()).toBe(1);
  const first = await as('patch', '/notifications/' + item.notification_id + '/read');
  const second = await as('patch', '/notifications/' + item.notification_id + '/read');
  expect(first.status).toBe(200); expect(first.body.data.read_at).toBeTruthy();
  expect(second.body.data.read_at).toBe(first.body.data.read_at);
  expect(await count()).toBe(0); expect((await list())[0].read_at).toBe(first.body.data.read_at);
});
test('ACCEPT notifies the accepted and auto-rejected claimants exactly once', async () => {
  const p = await post(), a = await claim(p), b = await claim(p, 'second');
  expect((await as('post', '/claims/' + a + '/decision').send({ action: 'ACCEPT' })).status).toBe(200);
  expect((await list('claimant')).filter(n => n.claim_id === a)).toMatchObject([{ message_code: 'CLAIM_ACCEPTED', post_id: p }]);
  expect((await list('second')).filter(n => n.claim_id === b)).toMatchObject([{ message_code: 'CLAIM_REJECTED', post_id: p }]);
  expect((await as('post', '/claims/' + a + '/decision').send({ action: 'ACCEPT' })).status).toBe(409);
  expect((await list('claimant')).filter(n => n.claim_id === a)).toHaveLength(1);
});
test('REJECT notifies its claimant and leaves post ACTIVE', async () => {
  const p = await post(), c = await claim(p);
  expect((await as('post', '/claims/' + c + '/decision').send({ action: 'REJECT' })).status).toBe(200);
  expect((await list('claimant')).filter(n => n.claim_id === c)).toMatchObject([{ message_code: 'CLAIM_REJECTED' }]);
  expect((await request(f.app).get('/posts/' + p)).body.data.status).toBe('ACTIVE');
});
test('three reporters and KEEP notify only the owner; duplicate reports do not duplicate events', async () => {
  const p = await post();
  await report(p, 'reporter1'); await report(p, 'reporter2');
  expect((await list()).filter(n => n.post_id === p)).toEqual([]);
  await report(p, 'reporter3');
  expect((await as('post', '/posts/' + p + '/reports', 'reporter1').send({ reason: 'SPAM' })).status).toBe(409);
  expect((await list()).filter(n => n.post_id === p)).toMatchObject([{ message_code: 'POST_REPORTED', claim_id: null }]);
  expect((await as('post', '/admin/moderation/' + p + '/decision', 'admin').send({ action: 'KEEP' })).status).toBe(200);
  expect((await list()).filter(n => n.post_id === p).map(n => n.message_code).sort()).toEqual(['POST_KEPT', 'POST_REPORTED']);
  expect(await list('reporter1')).toEqual([]); expect(await list('admin')).toEqual([]);
});
test('REMOVE notifies the owner and pending claimants; failed decisions do not enqueue events', async () => {
  const p = await post(), c = await claim(p);
  for (const user of ['reporter1', 'reporter2', 'reporter3']) await report(p, user);
  const before = await count();
  expect((await as('post', '/admin/moderation/' + p + '/decision', 'admin').send({ action: 'REMOVE' })).status).toBe(422);
  expect(await count()).toBe(before);
  expect((await as('post', '/admin/moderation/' + p + '/decision', 'admin').send({ action: 'REMOVE', reason: 'Synthetic spam' })).status).toBe(200);
  expect((await list()).filter(n => n.post_id === p).map(n => n.message_code)).toContain('POST_REMOVED');
  expect((await list('claimant')).filter(n => n.claim_id === c)).toMatchObject([{ message_code: 'CLAIM_CANCELLED' }]);
});
test.each([['resolve', 'CLAIM_REJECTED'], ['delete', 'CLAIM_CANCELLED']])('owner %s notifies affected pending claimant', async (action, code) => {
  const p = await post(), c = await claim(p);
  const result = action === 'delete' ? await as('delete', '/posts/' + p) : await as('post', '/posts/' + p + '/resolve');
  expect(result.status).toBe(200);
  expect((await list('claimant')).filter(n => n.claim_id === c)).toMatchObject([{ message_code: code }]);
});
test('pagination is stable and cannot select another recipient', async () => {
  const expected = (await f.query('SELECT notification_id FROM app.notifications WHERE recipient_id=$1 ORDER BY created_at DESC,notification_id DESC LIMIT 2', [f.ids.owner])).rows;
  const a = await as('get', '/notifications').query({ limit: 1, page: 1 });
  const b = await as('get', '/notifications').query({ limit: 1, page: 2 });
  expect([a.body.data[0].notification_id, b.body.data[0].notification_id]).toEqual(expected.map(n => n.notification_id));
  expect((await as('get', '/notifications').query({ recipient_id: f.ids.claimant })).status).toBe(422);
  expect((await as('get', '/notifications').query({ limit: 21 })).status).toBe(422);
  expect((await as('get', '/notifications').query({ page: 10000 })).body.data).toEqual([]);
});
test('a failed notification write rolls back the Claim in the same transaction', async () => {
  const p = await post();
  await f.exec(`CREATE FUNCTION app.fixture_notification_failure() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN IF NEW.post_id='${p}'::uuid THEN RAISE EXCEPTION 'Synthetic notification failure' USING ERRCODE='23514'; END IF; RETURN NEW; END $$;
    CREATE TRIGGER fixture_notification_failure BEFORE INSERT ON app.notifications FOR EACH ROW EXECUTE FUNCTION app.fixture_notification_failure()`);
  try {
    expect((await as('post', '/posts/' + p + '/claims', 'claimant').send({ claim_message: 'Synthetic evidence' })).status).toBe(422);
    expect((await f.query('SELECT claim_id FROM app.claims WHERE post_id=$1', [p])).rows).toEqual([]);
    expect((await list()).filter(n => n.post_id === p)).toEqual([]);
  } finally { await f.exec('DROP TRIGGER fixture_notification_failure ON app.notifications; DROP FUNCTION app.fixture_notification_failure()'); }
});
test('notifications can be disabled explicitly for an operational rollback', async () => {
  const app = createApp(f.services, { notifications: false, rateLimits: false });
  expect((await request(app).get('/notifications/claim-cancellations').auth(f.token('owner'), { type: 'bearer' })).status).toBe(404);
  for (const [method, path] of [['get', '/notifications'], ['get', '/notifications/unread-count'], ['patch', '/notifications/' + randomUUID() + '/read']]) {
    expect((await request(app)[method](path).auth(f.token('owner'), { type: 'bearer' })).status).toBe(404);
  }
});
