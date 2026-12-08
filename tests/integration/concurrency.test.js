import { beforeAll, afterAll, test, expect } from '@jest/globals';
import request from 'supertest';
import { fixture } from '../helpers/database.js';
import { lostInput } from '../helpers/unit.js';

const realPostgres = process.env.TEST_DATABASE_URL ? test : test.skip;
let f;
beforeAll(async () => { if (process.env.TEST_DATABASE_URL) f = await fixture(); }, 90000);
afterAll(async () => { if (f) await f.close(); });
const as = (method, path, user) => request(f.app)[method](path).auth(f.token(user), { type: 'bearer' });
async function post() {
  const response = await as('post', '/posts', 'owner').send(lostInput());
  expect(response.status).toBe(201); return response.body.data.post_id;
}
async function claim(post, user) {
  const response = await as('post', '/posts/' + post + '/claims', user).send({ claim_message: 'Synthetic evidence' });
  expect(response.status).toBe(201); return response.body.data.claim_id;
}
realPostgres('TC-DEV-14 two simultaneous ACCEPT requests produce exactly one accepted claim', async () => {
  const p = await post(), a = await claim(p, 'claimant'), b = await claim(p, 'second');
  const result = await Promise.all([a, b].map(c => as('post', '/claims/' + c + '/decision', 'owner').send({ action: 'ACCEPT' })));
  expect(result.map(r => r.status).sort()).toEqual([200, 409]);
  const rows = (await f.query('SELECT status,count(*)::int AS n FROM app.claims WHERE post_id=$1 GROUP BY status', [p])).rows;
  expect(rows).toEqual(expect.arrayContaining([{ status: 'ACCEPTED', n: 1 }, { status: 'REJECTED', n: 1 }]));
  expect((await f.query('SELECT status FROM app.posts WHERE post_id=$1', [p])).rows[0].status).toBe('RESOLVED');
});
realPostgres('simultaneous duplicate pending claims commit once', async () => {
  const p = await post();
  const result = await Promise.all([1, 2].map(() => as('post', '/posts/' + p + '/claims', 'claimant').send({ claim_message: 'Synthetic evidence' })));
  expect(result.map(r => r.status).sort()).toEqual([201, 409]);
});
realPostgres('three concurrent distinct reports hide exactly once and retain previous status', async () => {
  const p = await post();
  const responses = await Promise.all(['reporter1', 'reporter2', 'reporter3'].map(user => as('post', '/posts/' + p + '/reports', user).send({ reason: 'SPAM' })));
  expect(responses.every(r => r.status === 201)).toBe(true);
  expect((await f.query('SELECT status,previous_status FROM app.posts WHERE post_id=$1', [p])).rows[0]).toEqual({ status: 'REPORTED', previous_status: 'ACTIVE' });
  expect((await f.query("SELECT count(*)::int AS n FROM app.notifications WHERE post_id=$1 AND message_code='POST_REPORTED'", [p])).rows[0].n).toBe(1);
});
realPostgres('concurrent ban and ACCEPT cannot leave accepted contact accessible to banned claimant', async () => {
  const p = await post(), c = await claim(p, 'second');
  const results = await Promise.all([
    as('post', '/claims/' + c + '/decision', 'owner').send({ action: 'ACCEPT' }),
    as('post', '/admin/users/' + f.ids.second + '/ban', 'admin').send({ reason: 'Synthetic race' }),
  ]);
  expect(results[1].status).toBe(200);
  expect([200, 409, 422]).toContain(results[0].status);
  expect((await as('get', '/posts/' + p + '/contact', 'second')).status).toBe(403);
  expect((await as('get', '/posts/' + p + '/contact', 'owner')).status).toBe(403);
});
