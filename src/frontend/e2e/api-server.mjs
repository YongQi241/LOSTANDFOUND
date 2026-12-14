// Isolated browser-test infrastructure. Never imported by application source.
import express from 'express';
import { PGlite } from '@electric-sql/pglite';
import { randomUUID } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { compose } from '../../backend/composition.js';
import { createApp } from '../../backend/app.js';
import { Repository } from '../../backend/repositories/repository.js';
import { AppError } from '../../backend/shared/errors.js';

const root = new URL('../../../', import.meta.url);
const engine = new PGlite();
const ids = {
  owner: '40000000-0000-4000-8000-000000000001', claimant: '40000000-0000-4000-8000-000000000002',
  admin: '40000000-0000-4000-8000-000000000003', reporter1: '40000000-0000-4000-8000-000000000004',
  reporter2: '40000000-0000-4000-8000-000000000005', reporter3: '40000000-0000-4000-8000-000000000006',
  unverified: '40000000-0000-4000-8000-000000000007', banned: '40000000-0000-4000-8000-000000000008',
};
const posts = {
  wallet: '50000000-0000-4000-8000-000000000001', card: '50000000-0000-4000-8000-000000000002',
  earphones: '50000000-0000-4000-8000-000000000003', keys: '50000000-0000-4000-8000-000000000004',
  reported: '50000000-0000-4000-8000-000000000005',
};
const fixturePng = await sharp({ create: { width: 16, height: 16, channels: 3, background: '#dce4e9' } }).png().toBuffer();
const objects = new Map(), identities = new Map(), tokens = new Map(), refreshTokens = new Map();
let serial = Promise.resolve();
const db = {
  publicQuery(callback) { return this.transaction('api', callback, { readOnly: true }); },
  transaction(scope, callback, { readOnly = false } = {}) {
    const operation = async () => {
      try {
        await engine.query(readOnly ? 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY' : 'BEGIN');
        await engine.query('SET LOCAL ROLE ' + { api: 'lf_api', auth: 'lf_auth', catalog: 'lf_catalog' }[scope]);
        const result = await callback(new Repository(engine));
        await engine.query('COMMIT'); return result;
      } catch (error) { await engine.query('ROLLBACK'); throw error; }
    };
    const next = serial.then(operation, operation); serial = next.catch(() => {}); return next;
  },
};
function session(user, sessionId = randomUUID()) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const payload = Buffer.from(JSON.stringify({ sub: user.id, session_id: sessionId, exp, jti: randomUUID() })).toString('base64url');
  const value = { access_token: 'fixture.' + payload + '.fixture', refresh_token: randomUUID(), expires_at: exp, token_type: 'bearer' };
  tokens.set(value.access_token, { userId: user.id, sessionId, user }); refreshTokens.set(value.refresh_token, { user, sessionId }); return value;
}
const provider = {
  async register(input) {
    if (identities.has(input.email)) throw new AppError(409, 'ALREADY_EXISTS', 'Fixture duplicate');
    const user = { id: randomUUID(), email: input.email, email_confirmed_at: null, password: input.password };
    // The real provider writes auth.users using its own admin identity. This
    // single-connection test double temporarily restores the test DB owner.
    await engine.query('RESET ROLE');
    try { await engine.query('INSERT INTO auth.users(id,email) VALUES($1,$2)', [user.id, user.email]); }
    finally { await engine.query('SET LOCAL ROLE lf_auth'); }
    identities.set(user.email, user); return user;
  },
  async resend() {},
  async login(input) {
    const user = identities.get(input.email);
    if (!user || user.password !== input.password) return { invalid: true };
    if (!user.email_confirmed_at) return { unverified: true };
    return { user, session: session(user) };
  },
  async verify(token) { const value = tokens.get(token); if (!value) throw new AppError(401, 'INVALID_SESSION', 'Invalid fixture session'); return value; },
  async refresh(token) { const value = refreshTokens.get(token); if (!value) throw new AppError(401, 'INVALID_SESSION', 'Invalid fixture refresh'); refreshTokens.delete(token); return { user: value.user, session: session(value.user, value.sessionId) }; },
  async confirm(hash) {
    if (hash !== 'valid-fixture-hash') throw new AppError(422, 'INVALID_VERIFICATION_LINK', 'Invalid fixture confirmation');
    const user = identities.get('unverified@student.hcmus.edu.vn'); user.email_confirmed_at = new Date().toISOString();
    await engine.query('UPDATE auth.users SET email_confirmed_at=now() WHERE id=$1', [user.id]); return user;
  },
  async logout(token) { tokens.delete(token); }, async ban() {},
};
const storage = {
  async upload(bucket, key, bytes) { objects.set(bucket + '/' + key, bytes); },
  async remove(bucket, key) { objects.delete(bucket + '/' + key); },
  async signedUrl(bucket, key) { return { url: 'http://127.0.0.1:3101/__test/image?key=' + encodeURIComponent(bucket + '/' + key), expires_at: new Date(Date.now() + 60000).toISOString() }; },
  async signedUrls(bucket, keys) { return new Map(await Promise.all(keys.map(async key => [key, await this.signedUrl(bucket, key)]))); },
};
const services = compose({}, { db, provider, storage, mail: { async schoolDecision() {} } });
async function initialize() {
  objects.clear(); identities.clear(); tokens.clear(); refreshTokens.clear();
  await engine.exec('DROP SCHEMA IF EXISTS app CASCADE; DROP SCHEMA IF EXISTS private CASCADE; DROP SCHEMA IF EXISTS auth CASCADE; CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,email_confirmed_at timestamptz)');
  for (const name of (await readdir(new URL('db/migrations/', root))).sort()) await engine.exec(await readFile(new URL('db/migrations/' + name, root), 'utf8'));
  await engine.exec(await readFile(new URL('db/seed.sql', root), 'utf8'));
  await engine.query("UPDATE app.campuses SET name='Nguyễn Văn Cừ',address='Địa chỉ cơ sở kiểm thử' WHERE campus_id='10000000-0000-4000-8000-000000000002'");
  const names = { owner: 'Nguyễn An', claimant: 'Trần Minh', admin: 'Quản trị viên', reporter1: 'Báo cáo viên Một', reporter2: 'Báo cáo viên Hai', reporter3: 'Báo cáo viên Ba', unverified: 'Chưa xác minh', banned: 'Tài khoản bị khóa' };
  for (const [name, id] of Object.entries(ids)) {
    const verified = name !== 'unverified'; const user = { id, email: name + '@student.hcmus.edu.vn', email_confirmed_at: verified ? new Date().toISOString() : null, password: 'FixturePass123!' };
    await engine.query('INSERT INTO auth.users VALUES($1,$2,$3)', [id, user.email, user.email_confirmed_at]);
    await engine.exec('BEGIN');
    await engine.query('INSERT INTO app.users(user_id,full_name,role,is_verified,status,ban_reason) VALUES($1,$2,$3,$4,$5,$6)', [id, names[name], name === 'admin' ? 'ADMIN' : 'STUDENT', verified, name === 'banned' ? 'BANNED' : 'ACTIVE', name === 'banned' ? 'Fixture ban' : null]);
    await engine.query('INSERT INTO private.user_contacts(user_id,university_email,email_domain) VALUES($1,$2,$3)', [id, user.email, 'student.hcmus.edu.vn']);
    await engine.exec('COMMIT'); identities.set(user.email, user);
  }
  for (const [name, id] of Object.entries(posts)) {
    const title = { wallet: 'Ví da màu đen', card: 'Thẻ sinh viên HCMUS', earphones: 'Tai nghe không dây', keys: 'Chìa khóa xe máy', reported: 'Bài đăng cần kiểm duyệt' }[name];
    const type = ['card', 'earphones'].includes(name) ? 'FOUND' : 'LOST';
    await db.transaction('api', async r => {
      await r.insertPost(id, ids.owner, { title, post_type: type, campus_id: '10000000-0000-4000-8000-000000000002', category_id: '10000000-0000-4000-8000-000000000003', incident_at: '2026-11-10T07:30:00Z', description: 'Thông tin vật phẩm tổng hợp phục vụ kiểm thử giao diện.', location_detail: 'Thư viện khu B', verification_question: type === 'FOUND' ? 'Dây đeo có màu gì?' : null, contact: { kind: 'PHONE', value: '0901234567' } });
      const key = 'fixture/' + name + '.png'; objects.set('post-images/' + key, fixturePng);
      await r.replaceImages(id, [{ key, mime: 'image/png', size: fixturePng.length }]);
    });
  }
  await db.transaction('api', r => r.submitClaim(ids.claimant, posts.card, { security_answer: 'Dây đeo màu xanh.' }));
  for (const user of ['reporter1', 'reporter2', 'reporter3']) await db.transaction('api', r => r.report(ids[user], posts.reported, { reason: 'SPAM' }));
}
await initialize();
const app = express();
app.get('/__test/ready', (_req, res) => res.json({ isolated: true }));
app.post('/__test/reset', async (_req, res) => { try { await serial; await initialize(); res.json({ reset: true }); } catch { res.status(500).json({ error: 'FIXTURE_RESET_FAILED' }); } });
app.get('/__test/image', (req, res) => { const data = objects.get(String(req.query.key)); if (!data) return res.sendStatus(404); res.set('Access-Control-Allow-Origin', '*').type('png').send(data); });
app.use(createApp(services, { rateLimits: false, notifications: false, origin: 'http://127.0.0.1:4173' }));
const server = app.listen(3101, '127.0.0.1', () => console.log('Isolated UI test API on 127.0.0.1:3101; no live Supabase access'));
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { server.close(async () => { await engine.close(); process.exit(0); }); });
// Keep path resolution explicit; never load migrations from a hosted/project DB.
void fileURLToPath(root);
