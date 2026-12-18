import { beforeAll, afterAll, describe, test, expect } from '@jest/globals';
import request from 'supertest';
import sharp from 'sharp';
import { fixture } from '../helpers/database.js';
import { lostInput } from '../helpers/unit.js';

let f, png;
beforeAll(async () => {
  f = await fixture();
  png = await sharp({ create: { width: 3, height: 3, channels: 3, background: '#fff' } }).png().toBuffer();
}, 90000);
afterAll(async () => { if (f) await f.close(); }, 30000);
const as = (method, path, user = 'owner') => request(f.app)[method](path).auth(f.token(user), { type: 'bearer' });
async function post(type = 'LOST') {
  let req = as('post', '/posts').field('payload', JSON.stringify({ ...lostInput(), post_type: type,
    ...(type === 'FOUND' ? { verification_question: 'Describe the lining' } : {}) }));
  if (type === 'FOUND') req = req.attach('images', png, 'item.png');
  const response = await req;
  expect(response.status).toBe(201);
  return response.body.data.post_id;
}
async function claim(postId, user = 'claimant', payload = { claim_message: 'Found at library' }) {
  const response = await as('post', '/posts/' + postId + '/claims', user).send(payload);
  expect(response.status).toBe(201);
  return response.body.data.claim_id;
}
describe('Real SQL + Express API with deterministic Auth/Storage doubles', () => {
  test('health and DB readiness', async () => {
    expect((await request(f.app).get('/health')).status).toBe(200);
    expect((await request(f.app).get('/ready')).status).toBe(200);
  });
  test('session checks use the current account, school identity and revocation state on every request', async () => {
    const userId = f.ids.claimant;
    const me = () => as('get', '/auth/me', 'claimant');
    expect((await me()).status).toBe(200);
    try {
      await f.query("UPDATE private.user_contacts SET university_email='alternate@student.hcmus.edu.vn' WHERE user_id=$1", [userId]);
      expect((await me()).body.error.code).toBe('SCHOOL_IDENTITY_CHANGED');
      await f.query("UPDATE private.user_contacts SET university_email='claimant@student.hcmus.edu.vn' WHERE user_id=$1", [userId]);
      await f.query('UPDATE app.sessions SET revoked_at=now() WHERE user_id=$1', [userId]);
      expect((await me()).body.error.code).toBe('INVALID_SESSION');
    } finally {
      await f.query("UPDATE private.user_contacts SET university_email='claimant@student.hcmus.edu.vn' WHERE user_id=$1", [userId]);
      await f.query('UPDATE app.sessions SET revoked_at=NULL WHERE user_id=$1', [userId]);
    }
  });
  test('TC-DEV-04 LOST zero images commits; FOUND zero images does not save', async () => {
    const id = await post(); expect((await request(f.app).get('/posts/' + id)).status).toBe(200);
    const before = (await f.query('SELECT count(*)::int AS n FROM app.posts')).rows[0].n;
    expect((await as('post', '/posts').send({ ...lostInput(), post_type: 'FOUND', verification_question: 'Question' })).status).toBe(422);
    expect((await f.query('SELECT count(*)::int AS n FROM app.posts')).rows[0].n).toBe(before);
  });
  test('FOUND one PNG succeeds and raw object keys stay private', async () => {
    const id = await post('FOUND'); const result = await request(f.app).get('/posts/' + id);
    expect(result.body.data.images).toHaveLength(1);
    expect(result.body.data.images[0]).not.toHaveProperty('object_key');
  });
  test('paginated public results include just the first image and preserve posts without images', async () => {
    const title = 'Previewgallery';
    const empty = await as('post', '/posts').send({ ...lostInput(), title });
    const created = await as('post', '/posts').field('payload', JSON.stringify({ ...lostInput(), title }))
      .attach('images', png, 'first.png').attach('images', png, 'second.png');
    expect(created.status).toBe(201);
    const detail = await request(f.app).get('/posts/' + created.body.data.post_id);
    expect(detail.body.data.images.map(image => image.position)).toEqual([1, 2]);
    const first = detail.body.data.images[0];
    const response = await request(f.app).get('/posts').query({ q: title, limit: 1 });
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].cover_image).toEqual({ image_id: first.image_id, url: first.url, expires_at: expect.any(String) });
    expect(response.text).not.toMatch(/"images"|"object_key"|"owner_id"|"contact_value"/);
    const next = await request(f.app).get('/posts').query({ q: title, page: 2, limit: 1 });
    expect(next.body.data).toMatchObject([{ post_id: empty.body.data.post_id, cover_image: null }]);
  });
  test('TC-02 edit details are uncached and restricted to the eligible owner of an ACTIVE post', async () => {
    const input = { ...lostInput(), private_identifier: 'Blue lining' };
    const created = await as('post', '/posts').send(input);
    expect(created.status).toBe(201);
    const id = created.body.data.post_id;
    const path = '/me/posts/' + id + '/edit-details';
    await claim(id);
    const result = await as('get', path);
    expect(result.status).toBe(200);
    expect(result.headers['cache-control']).toBe('no-store');
    expect(result.body.data).toEqual({
      contact_kind: 'PHONE', contact_value: input.contact.value, private_identifier: 'Blue lining', storage_location: null,
    });
    expect((await request(f.app).get(path)).status).toBe(401);
    for (const user of ['claimant', 'admin', 'second', 'banned', 'unverified']) {
      const denied = await as('get', path, user);
      expect(denied.status).toBe(403);
      expect(JSON.stringify(denied.body)).not.toMatch(/0901234567|Blue lining/);
    }
    const update = { ...input, title: 'Updated', contact: { kind: 'EMAIL', value: 'edit@example.com' } };
    expect((await as('put', '/posts/' + id).send(update)).status).toBe(200);
    expect((await as('get', path)).body.data).toMatchObject({ contact_value: 'edit@example.com', private_identifier: 'Blue lining' });
    for (const route of ['/posts/' + id, '/me/posts/' + id, '/posts/' + id + '/claims']) {
      const response = await as('get', route);
      expect(response.status).toBe(200);
      expect(JSON.stringify(response.body)).not.toMatch(/edit@example.com|Blue lining|contact_value|private_identifier/);
    }
    expect((await as('post', '/posts/' + id + '/resolve')).status).toBe(200);
    expect((await as('get', path)).status).toBe(403);
  });
  test('TC-02 FOUND requires an answer, allows one image and only exposes its presence to the review UI', async () => {
    const id = await post('FOUND');
    const path = '/posts/' + id + '/claims';
    const attach = data => as('post', path, 'second').field('payload', JSON.stringify(data)).attach('evidence', png, 'proof.png');
    expect((await attach({})).status).toBe(422);
    const first = await claim(id, 'claimant', { security_answer: 'Blue' });
    const second = await attach({ security_answer: 'Green' });
    expect(second.status).toBe(201);
    const review = await as('get', path);
    expect(review.body.data).toEqual(expect.arrayContaining([
      expect.objectContaining({ claim_id: first, has_evidence: false }),
      expect.objectContaining({ claim_id: second.body.data.claim_id, has_evidence: true }),
    ]));
    expect(JSON.stringify(review.body)).not.toMatch(/proof_object_key|claim-evidence|storage.invalid/);
    expect((await as('get', '/claims/' + first + '/evidence')).status).toBe(404);
    expect((await as('get', '/claims/' + second.body.data.claim_id + '/evidence')).status).toBe(200);
  });
  test('TC-DEV-05 forged MIME rejected and uploads not persisted', async () => {
    const before = f.storageObjects.size;
    const response = await as('post', '/posts').field('payload', JSON.stringify({ ...lostInput(), post_type: 'FOUND', verification_question: 'Question' })).attach('images', Buffer.from('fake jpeg'), { filename: 'fake.jpg', contentType: 'image/jpeg' });
    expect(response.status).toBe(422); expect(f.storageObjects.size).toBe(before);
  });
  test('actual file size above 5 MiB rejected by transport', async () => {
    const response = await as('post', '/posts').field('payload', JSON.stringify(lostInput())).attach('images', Buffer.alloc(5242881), 'large.png');
    expect(response.status).toBe(413);
  });
  test('unverified/banned/no identity cannot publish and actor injection is rejected', async () => {
    expect((await request(f.app).post('/posts').send(lostInput())).status).toBe(401);
    for (const user of ['unverified', 'banned']) expect((await as('post', '/posts', user).send(lostInput())).status).toBe(403);
    expect((await as('post', '/posts').send({ ...lostInput(), owner_id: f.ids.admin })).status).toBe(422);
  });
  test('TC-DEV-07 incident date whole ICT day, independent of creation time', async () => {
    const start = await post();
    const atEnd = await as('post', '/posts').send({ ...lostInput(), incident_at: '2026-11-10T23:59:59.999+07:00' });
    const nextDay = await as('post', '/posts').send({ ...lostInput(), incident_at: '2026-11-11T00:00:00+07:00' });
    const result = await request(f.app).get('/posts').query({ start_date: '2026-11-10', end_date: '2026-11-10' });
    const ids = result.body.data.map(p => p.post_id);
    expect(ids).toContain(start); expect(ids).toContain(atEnd.body.data.post_id); expect(ids).not.toContain(nextDay.body.data.post_id);
    expect((await request(f.app).get('/posts').query({ start_date: '2026-11-11', end_date: '2026-11-10' })).status).toBe(422);
  });
  test('search composes keyword, campus, category and type filters', async () => {
    const id = await post();
    const result = await request(f.app).get('/posts').query({ q: 'Wallet', post_type: 'LOST', campus_id: lostInput().campus_id, category_id: lostInput().category_id });
    expect(result.body.data.map(p => p.post_id)).toContain(id);
    expect((await request(f.app).get('/posts').query({ q: "' OR 1=1 --" })).status).toBe(200);
  });
  test('TC-DEV-09 only owner can modify ACTIVE post; type cannot change', async () => {
    const id = await post();
    expect((await as('put', '/posts/' + id, 'claimant').send(lostInput())).status).toBe(403);
    expect((await as('put', '/posts/' + id).send({ ...lostInput(), title: 'Updated wallet' })).status).toBe(200);
    expect((await as('post', '/posts/' + id + '/resolve')).status).toBe(200);
    expect((await as('put', '/posts/' + id).send(lostInput())).status).toBe(409);
    expect((await as('delete', '/posts/' + id)).status).toBe(409);
  });
  test('TC-DEV-09 PATCH edits only the title of an ACTIVE post owned by the caller', async () => {
    const id = await post('FOUND');
    const pending = await claim(id, 'claimant', { security_answer: 'Blue lining' });
    const path = '/posts/' + id;
    const input = { title: '  New wallet title  ' };
    const related = async () => (await f.query(`SELECT i.image_id, i.object_key, d.*, c.*
      FROM app.post_images i JOIN private.post_details d USING(post_id)
      JOIN app.claims c USING(post_id) WHERE i.post_id=$1`, [id])).rows;
    const before = await related();
    expect(before).toMatchObject([{ claim_id: pending, status: 'PENDING' }]);
    await request(f.app).patch(path).send(input).expect(401);
    await as('patch', path, 'second').send(input).expect(403);
    for (const body of [{}, { title: '  ' }, { title: 'x'.repeat(201) }, { ...input, status: 'CLOSED' }]) {
      await as('patch', path).send(body).expect(422);
    }
    expect((await request(f.app).get(path)).body.data.title).toBe(lostInput().title);
    const result = await as('patch', path).send(input).expect(200);
    expect(result.body.data).toMatchObject({ post_id: id, title: input.title.trim(), status: 'ACTIVE' });
    expect(result.text).not.toMatch(/contact_value|object_key|security_answer|owner_id/);
    expect(await related()).toEqual(before);
    await as('post', path + '/resolve').expect(200);
    await as('patch', path).send({ title: 'Too late' }).expect(409);
  });
  test('TC-DEV-12 /accept enforces the same ownership and single decision as /decision', async () => {
    const id = await post();
    const claimId = await claim(id);
    const path = '/claims/' + claimId + '/accept';
    await request(f.app).post(path).expect(401);
    await as('post', path, 'claimant').expect(403);
    await as('post', path).send({ action: 'REJECT' }).expect(422);
    await as('post', path).send({ actor_id: f.ids.owner }).expect(422);
    const result = await as('post', path).expect(200);
    expect(result.body.data).toMatchObject({ claim_id: claimId, status: 'ACCEPTED' });
    await as('post', '/claims/' + claimId + '/decision').send({ action: 'ACCEPT' }).expect(409);
  });
  test('TC-DEV-12 acceptance resolves post, rejects others, protects contacts for accepted parties only', async () => {
    const id = await post();
    for (const user of ['owner', 'claimant', 'admin']) expect((await as('get', '/posts/' + id + '/contact', user)).status).toBe(403);
    const a = await claim(id), b = await claim(id, 'second');
    expect((await as('post', '/claims/' + a + '/decision', 'admin').send({ action: 'ACCEPT' })).status).toBe(403);
    expect((await as('post', '/claims/' + a + '/decision').send({ action: 'ACCEPT' })).status).toBe(200);
    const rows = (await f.query('SELECT claim_id,status FROM app.claims WHERE post_id=$1', [id])).rows;
    expect(rows.find(c => c.claim_id === a).status).toBe('ACCEPTED'); expect(rows.find(c => c.claim_id === b).status).toBe('REJECTED');
    expect((await request(f.app).get('/posts/' + id)).body.data.status).toBe('RESOLVED');
    for (const user of ['owner', 'claimant']) {
      const contact = await as('get', '/posts/' + id + '/contact', user);
      expect(contact.status).toBe(200); expect(contact.headers['cache-control']).toBe('no-store');
    }
    for (const user of ['second', 'admin']) expect((await as('get', '/posts/' + id + '/contact', user)).status).toBe(403);
    expect((await as('get', '/claims/' + a + '/contact')).body.data.contact_value).toBe('claimant@student.hcmus.edu.vn');
    expect((await as('post', '/claims/' + a + '/decision').send({ action: 'ACCEPT' })).status).toBe(409);
  });
  test('Claim answer/evidence, self-claim, duplicate pending constraints', async () => {
    const found = await post('FOUND');
    expect((await as('post', '/posts/' + found + '/claims', 'claimant').send({})).status).toBe(422);
    expect((await as('post', '/posts/' + found + '/claims').send({ security_answer: 'Self' })).status).toBe(422);
    await claim(found, 'claimant', { security_answer: 'Blue' });
    expect((await as('post', '/posts/' + found + '/claims', 'claimant').send({ security_answer: 'Blue' })).status).toBe(409);
    expect((await as('put', '/posts/' + found).field('payload', JSON.stringify({ ...lostInput(), post_type: 'FOUND', verification_question: 'Changed question' })).attach('images', png, 'image.png')).status).toBe(422);
  });
  test('frontend Claim filters remain scoped to current claimant; owner review includes safe profile labels', async () => {
    const ownPost = await post(), otherPost = await post();
    const ownClaim = await claim(ownPost, 'claimant'); await claim(otherPost, 'second');
    const result = await as('get', '/me/claims', 'claimant').query({ post_id: ownPost });
    expect(result.status).toBe(200); expect(result.body.data.map(c => c.claim_id)).toEqual([ownClaim]);
    expect((await as('get', '/me/claims', 'claimant').query({ post_id: otherPost })).body.data).toEqual([]);
    expect((await as('get', '/me/claims', 'claimant').query({ claimant_id: f.ids.second })).status).toBe(422);
    const review = await as('get', '/posts/' + ownPost + '/claims');
    expect(review.body.data[0]).toMatchObject({ claimant_name: 'Synthetic claimant', claimant_status: 'ACTIVE', claimant_verified: true });
    expect(JSON.stringify(review.body)).not.toMatch(/university_email|phone_number|contact_value/);
  });
  test('TC-DEV-15 three distinct reporters hide post; duplicate does not increment; KEEP restores ACTIVE', async () => {
    const id = await post();
    for (const user of ['reporter1', 'reporter2']) expect((await as('post', '/posts/' + id + '/reports', user).send({ reason: 'SPAM' })).status).toBe(201);
    expect((await as('post', '/posts/' + id + '/reports', 'reporter1').send({ reason: 'SPAM' })).status).toBe(409);
    expect((await request(f.app).get('/posts/' + id)).status).toBe(200);
    expect((await as('post', '/posts/' + id + '/reports', 'reporter3').send({ reason: 'SPAM' })).status).toBe(201);
    expect((await request(f.app).get('/posts/' + id)).status).toBe(404);
    expect((await as('get', '/admin/moderation', 'claimant')).status).toBe(403);
    await request(f.app).get('/admin/queue').expect(401);
    await as('get', '/admin/queue', 'claimant').expect(403);
    await as('get', '/admin/queue', 'admin').query({ limit: 0 }).expect(422);
    const queue = await as('get', '/admin/queue', 'admin').expect(200);
    expect(queue.body.data).toContainEqual(expect.objectContaining({ post_id: id, pending_reporters: 3 }));
    expect(queue.body.data).toEqual((await as('get', '/admin/moderation', 'admin')).body.data);
    const review = await as('post', '/admin/moderation/' + id + '/decision', 'admin').send({ action: 'KEEP' });
    expect(review.status).toBe(200); expect((await request(f.app).get('/posts/' + id)).body.data.status).toBe('ACTIVE');
    expect((await f.query("SELECT count(*)::int AS n FROM app.reports WHERE post_id=$1 AND status='PENDING'", [id])).rows[0].n).toBe(0);
  });
  test('REMOVE requires reason, cancels pending claims and keeps audit', async () => {
    const id = await post(), c = await claim(id);
    for (const user of ['reporter1', 'reporter2', 'reporter3']) await as('post', '/posts/' + id + '/reports', user).send({ reason: 'FALSE_INFO' });
    expect((await as('post', '/admin/moderation/' + id + '/decision', 'admin').send({ action: 'REMOVE' })).status).toBe(422);
    expect((await as('post', '/admin/moderation/' + id + '/decision', 'admin').send({ action: 'REMOVE', reason: 'Synthetic removal' })).status).toBe(200);
    expect((await f.query('SELECT status FROM app.claims WHERE claim_id=$1', [c])).rows[0].status).toBe('CANCELLED');
    expect((await as('get', '/me/posts/' + id)).body.data.status).toBe('CLOSED');
    expect((await request(f.app).get('/posts/' + id)).status).toBe(404);
  });
  test('only an eligible Admin can search students and read owner school email without a report', async () => {
    const id = await post();
    const ownerPath = '/admin/posts/' + id + '/owner';
    for (const path of ['/admin/users', ownerPath]) {
      expect((await request(f.app).get(path)).status).toBe(401);
      expect((await as('get', path, 'claimant')).status).toBe(403);
      const response = await as('get', path, 'admin');
      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.text).not.toMatch(/private_identifier|storage_location|password|ban_reason|contact_kind|contact_value|0901234567/);
    }
    expect((await as('get', ownerPath, 'admin')).body.data).toMatchObject({
      user_id: f.ids.owner, university_email: 'owner@student.hcmus.edu.vn',
    });
    for (const q of ['OWNER@student', 'Synthetic owner', f.ids.owner]) {
      const result = await as('get', '/admin/users', 'admin').query({ q });
      expect(result.body.data).toMatchObject([{ user_id: f.ids.owner, is_verified: true, status: 'ACTIVE' }]);
    }
    const users = (await as('get', '/admin/users', 'admin')).body.data;
    expect(users.find(u => u.user_id === f.ids.admin)).toBeUndefined();
    expect(users.find(u => u.user_id === f.ids.banned).status).toBe('BANNED');
    expect(users.find(u => u.user_id === f.ids.unverified).is_verified).toBe(false);
    expect((await as('get', '/admin/users', 'admin').query({ q: '%' })).body.data).toEqual([]);
    expect((await as('get', '/admin/users', 'admin').query({ limit: 21 })).status).toBe(422);
    await expect(f.db.transaction('api', r => r.students(f.ids.claimant, { q: '', limit: 20, page: 1 }))).rejects.toHaveProperty('code', '42501');
    await expect(f.db.transaction('api', r => r.adminPostOwner(f.ids.claimant, id))).rejects.toHaveProperty('code', '42501');
    expect((await request(f.app).get('/posts/' + id)).text).not.toMatch(/university_email|contact_value|0901234567/);
  });
  test('admin moderation shows the full school email while keeping the post contact protected', async () => {
    const id = await post();
    for (const user of ['reporter1', 'reporter2', 'reporter3']) await as('post', '/posts/' + id + '/reports', user).send({ reason: 'SPAM' });
    const result = await as('get', '/admin/moderation/' + id, 'admin');
    expect(result.status).toBe(200); expect(result.body.data.owner).toMatchObject({
      user_id: f.ids.owner, full_name: 'Synthetic owner', university_email: 'owner@student.hcmus.edu.vn',
    });
    expect(result.text).not.toMatch(/private_identifier|storage_location|phone_number|contact_kind|contact_value|0901234567/);
    expect((await as('get', '/admin/moderation/' + id, 'claimant')).status).toBe(403);
  });
  test('self-resolve does not unlock contact; owner delete cancels claims', async () => {
    const id = await post(); await claim(id);
    expect((await as('post', '/posts/' + id + '/resolve')).status).toBe(200);
    expect((await as('get', '/posts/' + id + '/contact')).status).toBe(403);
    const deleted = await post(), c = await claim(deleted);
    expect((await as('delete', '/posts/' + deleted)).status).toBe(200);
    expect((await f.query('SELECT status FROM app.claims WHERE claim_id=$1', [c])).rows[0].status).toBe('CANCELLED');
  });
  test('contact and evidence absent from public/ordinary claim DTOs', async () => {
    const id = await post(); await claim(id);
    for (const response of [await request(f.app).get('/posts'), await request(f.app).get('/posts/' + id), await as('get', '/posts/' + id + '/claims')]) {
      expect(JSON.stringify(response.body)).not.toMatch(/contact_value|university_email|phone_number|proof_object_key|private_identifier|storage_location|0901234567/);
    }
  });
  test('evidence private to owner/claimant, no admin bypass', async () => {
    const id = await post();
    const result = await as('post', '/posts/' + id + '/claims', 'claimant').field('payload', '{}').attach('evidence', png, 'proof.png');
    expect(result.status).toBe(201); const claimId = result.body.data.claim_id;
    expect((await as('get', '/claims/' + claimId + '/evidence')).status).toBe(200);
    expect((await as('get', '/claims/' + claimId + '/evidence', 'claimant')).status).toBe(200);
    expect((await as('get', '/claims/' + claimId + '/evidence', 'admin')).status).toBe(403);
  });
  test('category administration hides choices while preserving old posts', async () => {
    const created = await as('post', '/admin/categories', 'admin').send({ name: 'Synthetic case' });
    expect(created.status).toBe(201);
    const id = created.body.data.category_id;
    expect((await as('put', '/admin/categories/' + id, 'admin').send({ name: 'Synthetic case', is_active: false })).status).toBe(200);
    expect((await request(f.app).get('/categories')).body.data.map(c => c.category_id)).not.toContain(id);
    expect((await as('post', '/posts').send({ ...lostInput(), category_id: id })).status).toBe(422);
    expect((await as('post', '/admin/categories', 'admin').send({ name: 'synthetic CASE' })).status).toBe(409);
  });
  test('school request approval enables exact domain; failed email preserves decision and retry', async () => {
    const input = { university_name: 'Synthetic School', email_domain: 'synthetic.edu.vn', contact_name: 'Synthetic Rep', contact_email: 'rep@example.com', campuses: [{ name: 'Main', address: 'Synthetic address' }] };
    const pending = await request(f.app).post('/school-requests').send(input); expect(pending.status).toBe(201);
    expect((await request(f.app).post('/school-requests').send(input)).status).toBe(409);
    expect((await as('post', '/admin/school-requests/' + pending.body.data.request_id + '/decision', 'admin').send({ action: 'APPROVE', code: 'SYNTHETIC' })).body.data.email_status).toBe('FAILED');
    expect((await request(f.app).get('/school-domains')).body.data.map(d => d.domain)).toContain('synthetic.edu.vn');
    expect((await request(f.app).post('/school-requests').send(input)).status).toBe(409);
    expect((await as('get', '/admin/integration-tasks', 'admin')).body.data.some(t => t.kind === 'SCHOOL_DECISION_EMAIL' && t.status === 'FAILED')).toBe(true);
  });
  test('runtime permissions block private contacts, audit mutation and browser roles', async () => {
    await expect(f.db.transaction('api', r => r.rows('SELECT * FROM private.post_details'))).rejects.toHaveProperty('code', '42501');
    await expect(f.db.transaction('auth', r => r.rows('SELECT phone_number FROM private.user_contacts'))).rejects.toHaveProperty('code', '42501');
    await expect(f.db.transaction('catalog', r => r.rows('SELECT * FROM private.user_contacts'))).rejects.toHaveProperty('code', '42501');
    await expect(f.db.transaction('api', r => r.rows("UPDATE app.moderation_actions SET reason='tamper'"))).rejects.toHaveProperty('code', '42501');
    await f.exec('SET ROLE anon');
    try { await expect(f.query('SELECT * FROM app.public_posts')).rejects.toHaveProperty('code', '42501'); }
    finally { await f.exec('RESET ROLE'); }
  });
  test('ban takes effect for existing token and cancels claims; admins cannot be banned', async () => {
    const id = await post(); const c = await claim(id, 'second');
    const owned = (await as('post', '/posts', 'second').send(lostInput())).body.data.post_id;
    const incoming = await claim(owned);
    const other = await claim(id);
    const resolved = (await as('post', '/posts', 'second').send(lostInput())).body.data.post_id;
    const completed = await claim(resolved);
    expect((await as('post', '/claims/' + completed + '/decision', 'second').send({ action: 'ACCEPT' })).status).toBe(200);
    expect((await as('get', '/posts/' + resolved + '/contact', 'claimant')).status).toBe(200);
    const path = '/admin/users/' + f.ids.second + '/ban';
    expect((await as('post', path, 'admin').send({ reason: '  ' })).status).toBe(422);
    expect((await as('post', path, 'claimant').send({ reason: 'Denied' })).status).toBe(403);
    expect((await as('post', '/admin/users/' + f.ids.second + '/ban', 'admin').send({ reason: 'Synthetic abuse' })).status).toBe(200);
    expect((await as('get', '/auth/me', 'second')).status).toBe(403);
    expect((await request(f.app).get('/posts/' + owned)).status).toBe(404);
    expect((await request(f.app).get('/posts/' + resolved)).status).toBe(404);
    expect((await as('get', '/posts/' + resolved + '/contact', 'claimant')).status).toBe(403);
    expect((await f.query('SELECT status FROM app.claims WHERE claim_id=$1', [completed])).rows[0].status).toBe('ACCEPTED');
    expect((await f.query("SELECT 1 FROM app.notifications WHERE claim_id=$1 AND message_code='CLAIM_CANCELLED'", [completed])).rows).toHaveLength(0);
    expect((await f.query('SELECT status FROM app.posts WHERE post_id=$1', [owned])).rows[0].status).toBe('ACTIVE');
    expect((await f.query('SELECT status FROM app.claims WHERE claim_id=$1', [other])).rows[0].status).toBe('PENDING');
    for (const [who, claimId, reason] of [['owner', c, 'CLAIMANT_BANNED'], ['claimant', incoming, 'OWNER_BANNED']]) {
      const notices = (await as('get', '/notifications/claim-cancellations', who)).body.data;
      const notice = notices.find(n => n.claim_id === claimId);
      expect(notice).toMatchObject({ decision_reason: reason });
      expect((await as('patch', '/notifications/' + notice.notification_id + '/read', who)).status).toBe(200);
      expect((await as('get', '/notifications/claim-cancellations', who)).body.data).not.toContainEqual(notice);
    }
    expect((await as('post', path, 'admin').send({ reason: 'Duplicate' })).status).toBe(409);
    expect((await f.query("SELECT action FROM app.moderation_actions WHERE target_user_id=$1", [f.ids.second])).rows).toEqual([{ action: 'BAN_USER' }]);
    expect((await f.query("SELECT recipient_id FROM app.notifications WHERE claim_id IN ($1,$2) AND message_code='CLAIM_CANCELLED'", [c, incoming])).rows).toHaveLength(2);
    expect((await f.query('SELECT status FROM app.claims WHERE claim_id=$1', [c])).rows[0].status).toBe('CANCELLED');
    expect((await as('post', '/admin/users/' + f.ids.admin + '/ban', 'admin').send({ reason: 'Not allowed' })).status).toBe(403);
  });
  test('trusted Auth email/confirmation changes immediately invalidate the DB school-identity replica', async () => {
    await f.query('UPDATE auth.users SET email=$2,email_confirmed_at=now() WHERE id=$1', [f.ids.reporter1, 'personal@example.com']);
    expect((await f.query('SELECT is_verified FROM app.users WHERE user_id=$1', [f.ids.reporter1])).rows[0].is_verified).toBe(false);
    expect((await f.query('SELECT app.user_can_interact($1) AS eligible', [f.ids.reporter1])).rows[0].eligible).toBe(false);
    await f.query('UPDATE auth.users SET email=$2,email_confirmed_at=now() WHERE id=$1', [f.ids.reporter1, 'reporter1@student.hcmus.edu.vn']);
    expect((await f.query('SELECT is_verified FROM app.users WHERE user_id=$1', [f.ids.reporter1])).rows[0].is_verified).toBe(true);
    await f.query('UPDATE auth.users SET email_confirmed_at=NULL WHERE id=$1', [f.ids.reporter1]);
    expect((await f.query('SELECT is_verified FROM app.users WHERE user_id=$1', [f.ids.reporter1])).rows[0].is_verified).toBe(false);
  });
  test('invalid JSON/UUID errors are safe', async () => {
    const invalid = await request(f.app).post('/auth/login').type('json').send('{invalid');
    expect(invalid.status).toBe(400); expect(JSON.stringify(invalid.body)).not.toMatch(/stack|postgres|password/);
    expect((await request(f.app).get('/posts/not-a-uuid')).status).toBe(422);
  });
});
