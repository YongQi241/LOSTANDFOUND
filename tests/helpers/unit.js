import { jest } from '@jest/globals';
export const ids = {
  user: '20000000-0000-4000-8000-000000000001', other: '20000000-0000-4000-8000-000000000002',
  post: '20000000-0000-4000-8000-000000000003', claim: '20000000-0000-4000-8000-000000000004',
  category: '10000000-0000-4000-8000-000000000003', campus: '10000000-0000-4000-8000-000000000002',
  session: '20000000-0000-4000-8000-000000000005',
};
export const actor = { user_id: ids.user, full_name: 'Synthetic student', status: 'ACTIVE', is_verified: true,
  role: 'STUDENT', failed_login_count: 0, login_locked_until: null };
export const post = { post_id: ids.post, post_type: 'LOST', owner_id: ids.user, status: 'ACTIVE', title: 'Wallet' };
export const lostInput = () => ({ post_type: 'LOST', title: 'Wallet', incident_at: '2026-11-10T00:30:00+07:00',
  campus_id: ids.campus, category_id: ids.category, contact: { kind: 'PHONE', value: '0901234567' } });
export function harness(methods = {}) {
  const r = new Proxy({ ...methods }, { get(target, key) {
    if (!(key in target)) target[key] = jest.fn().mockResolvedValue(undefined);
    return target[key];
  } });
  const db = { publicQuery: jest.fn(fn => fn(r)), transaction: jest.fn(async (_scope, fn) => fn(r)) };
  return { r, db };
}
export function tokenSession(userId = ids.user, sessionId = ids.session) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const payload = Buffer.from(JSON.stringify({ sub: userId, session_id: sessionId, exp })).toString('base64url');
  return { access_token: 'test.' + payload + '.test', refresh_token: 'synthetic-refresh', expires_at: exp, token_type: 'bearer' };
}
