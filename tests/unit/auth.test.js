import { describe, test, expect, jest } from '@jest/globals';
import { AuthService } from '../../src/backend/services/auth.js';
import { actor, ids, harness, tokenSession } from '../helpers/unit.js';

const input = { email: 'student@student.hcmus.edu.vn', password: '12345678' };
const registration = { ...input, full_name: 'Synthetic student', confirm_password: input.password };
const verifiedUser = { id: ids.user, email: input.email, email_confirmed_at: '2026-11-01T00:00:00Z' };
function fixture(methods = {}, provider = {}) {
  const context = harness({ actor: jest.fn().mockResolvedValue(actor), userByEmail: jest.fn().mockResolvedValue(actor), ...methods });
  const service = new AuthService(context.db, provider, () => Date.now());
  return { ...context, service, provider };
}
describe('Authentication policy', () => {
  test('unapproved exact domain rejected before calling provider', async () => {
    const f = fixture({ domainApproved: async () => false }, { register: jest.fn() });
    await expect(f.service.register(registration)).rejects.toMatchObject({ code: 'SCHOOL_DOMAIN_NOT_APPROVED' });
    expect(f.provider.register).not.toHaveBeenCalled();
  });
  test('duplicate registration rejected', async () => {
    const f = fixture({ domainApproved: async () => true });
    await expect(f.service.register(registration)).rejects.toMatchObject({ status: 409 });
  });
  test('register retains provider UUID and unverified status', async () => {
    const f = fixture({ domainApproved: async () => true, userByEmail: async () => null }, { register: async () => ({ id: ids.user }), resend: async () => {} });
    await expect(f.service.register(registration)).resolves.toEqual({ user_id: ids.user, verification_required: true, email_status: 'SENT' });
    expect(f.r.createProfile).toHaveBeenCalledWith({ id: ids.user }, registration);
  });
  test('SMTP failure retains unverified registration for resend', async () => {
    const f = fixture({ domainApproved: async () => true, userByEmail: async () => null }, { register: async () => ({ id: ids.user }), resend: async () => { throw new Error('SMTP unavailable'); } });
    await expect(f.service.register(registration)).resolves.toMatchObject({ user_id: ids.user, verification_required: true, email_status: 'FAILED' });
    expect(f.r.createProfile).toHaveBeenCalled();
  });
  test('unknown email produces generic credential error', async () => {
    const f = fixture({ userByEmail: async () => null });
    await expect(f.service.login(input)).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
  });
  test('banned account never calls provider login', async () => {
    const login = jest.fn(), f = fixture({ userByEmail: async () => ({ ...actor, status: 'BANNED' }) }, { login });
    await expect(f.service.login(input)).rejects.toMatchObject({ code: 'ACCOUNT_BANNED' });
    expect(login).not.toHaveBeenCalled();
  });
  test('active temporary lock prevents login', async () => {
    const f = fixture({ userByEmail: async () => ({ ...actor, login_locked_until: new Date(Date.now() + 60000).toISOString() }) });
    await expect(f.service.login(input)).rejects.toMatchObject({ status: 429 });
  });
  test.each([0, 3, 4])('failed login from count %i commits counter and locks at five', async previous => {
    const f = fixture({ userByEmail: async () => ({ ...actor, failed_login_count: previous }) }, { login: async () => ({ invalid: true }) });
    await expect(f.service.login(input)).rejects.toMatchObject({ status: previous === 4 ? 429 : 401 });
    expect(f.r.loginFailures.mock.calls[0][1]).toBe(previous + 1);
    expect(f.r.loginFailures.mock.calls[0][2] !== null).toBe(previous === 4);
  });
  test('expired lock resets prior count', async () => {
    const f = fixture({ userByEmail: async () => ({ ...actor, failed_login_count: 5, login_locked_until: '2020-01-01T00:00:00Z' }) }, { login: async () => ({ invalid: true }) });
    await expect(f.service.login(input)).rejects.toMatchObject({ status: 401 });
    expect(f.r.loginFailures).toHaveBeenCalledWith(ids.user, 1, null);
  });
  test.each([{ unverified: true }, { user: { id: ids.user } }])('unverified login rejected %j', async response => {
    const f = fixture({}, { login: async () => response });
    await expect(f.service.login(input)).rejects.toMatchObject({ code: 'EMAIL_NOT_VERIFIED' });
  });
  test('successful login synchronizes verification, counter and session', async () => {
    const session = tokenSession(), f = fixture({}, { login: async () => ({ user: verifiedUser, session }) });
    await expect(f.service.login(input)).resolves.toBe(session);
    expect(f.r.loginFailures).toHaveBeenCalledWith(ids.user, 0, null);
    expect(f.r.saveSession).toHaveBeenCalledWith(ids.session, ids.user, expect.any(String));
  });
  test('provider identity mismatch rejected', async () => {
    const f = fixture({}, { login: async () => ({ user: { ...verifiedUser, id: ids.other }, session: tokenSession() }) });
    await expect(f.service.login(input)).rejects.toMatchObject({ status: 401 });
  });
  test('revoked session cannot be restored by login', async () => {
    const f = fixture({ session: async () => ({ revoked_at: '2026-01-01' }) }, { login: async () => ({ user: verifiedUser, session: tokenSession() }) });
    await expect(f.service.login(input)).rejects.toMatchObject({ code: 'SESSION_REVOKED' });
  });
  const identity = { userId: ids.user, sessionId: ids.session, user: verifiedUser };
  const activeSession = { user_id: ids.user, expires_at: new Date(Date.now() + 60000).toISOString(), revoked_at: null };
  const sessionContext = (changes = {}) => jest.fn().mockResolvedValue({
    ...actor, email_matches: true, session_user_id: ids.user, expires_at: activeSession.expires_at, revoked_at: null, ...changes,
  });
  test('authenticated actor comes from provider and current DB profile', async () => {
    const f = fixture({ sessionContext: sessionContext({ is_verified: false }) }, { verify: async () => identity });
    await expect(f.service.authenticate('synthetic-token')).resolves.toMatchObject({ user_id: ids.user, is_verified: true, session_id: ids.session });
    expect(f.r.sessionContext).toHaveBeenCalledWith(ids.user, input.email, ids.session);
    expect(f.r.verified).toHaveBeenCalledWith(ids.user, true);
  });
  test('already verified actor remains verified', async () => {
    const f = fixture({ sessionContext: sessionContext() }, { verify: async () => identity });
    await expect(f.service.authenticate('synthetic-token')).resolves.toMatchObject({ is_verified: true });
  });
  test('provider email changed outside API cannot retain school identity', async () => {
    const f = fixture({ sessionContext: sessionContext({ email_matches: false }) }, { verify: async () => ({ ...identity, user: { ...verifiedUser, email: 'personal@example.com' } }) });
    await expect(f.service.authenticate('synthetic-token')).rejects.toMatchObject({ code: 'SCHOOL_IDENTITY_CHANGED' });
  });
  test.each([null, { ...activeSession, revoked_at: '2026-01-01' }, { ...activeSession, user_id: ids.other }, { ...activeSession, expires_at: '2020-01-01' }])('rejects inactive session %j', async session => {
    const f = fixture({ sessionContext: sessionContext({
      session_user_id: session?.user_id, expires_at: session?.expires_at, revoked_at: session?.revoked_at,
    }) }, { verify: async () => identity });
    await expect(f.service.authenticate('synthetic-token')).rejects.toMatchObject({ status: 401 });
  });
  test('banned account blocked even with a valid token', async () => {
    const f = fixture({ sessionContext: sessionContext({ status: 'BANNED' }) }, { verify: async () => identity });
    await expect(f.service.authenticate('synthetic-token')).rejects.toMatchObject({ status: 403 });
  });
  test('provider verification required', async () => {
    const f = fixture({ sessionContext: sessionContext() }, { verify: async () => ({ ...identity, user: {} }) });
    await expect(f.service.authenticate('synthetic-token')).rejects.toMatchObject({ code: 'EMAIL_NOT_VERIFIED' });
  });
  test('missing token rejected', async () => await expect(fixture().service.authenticate()).rejects.toMatchObject({ status: 401 }));
  test('refresh extends only a tracked non-revoked session', async () => {
    const session = tokenSession(), f = fixture({ session: async () => activeSession }, { refresh: async () => ({ session }) });
    await expect(f.service.refresh({ refresh_token: 'synthetic' })).resolves.toBe(session);
  });
  test.each([
    [{ status: 'BANNED' }, 'ACCOUNT_BANNED'],
    [{ is_verified: false }, 'EMAIL_NOT_VERIFIED'],
  ])('refresh reports the account state before restoring a session %j', async (changes, code) => {
    const f = fixture({ actor: async () => ({ ...actor, ...changes }) }, { refresh: async () => ({ session: tokenSession() }) });
    await expect(f.service.refresh({ refresh_token: 'synthetic' })).rejects.toMatchObject({ status: 403, code });
    expect(f.r.saveSession).not.toHaveBeenCalled();
  });
  test('refresh cannot restore revoked session', async () => {
    const f = fixture({ session: async () => ({ revoked_at: '2026-01-01' }) }, { refresh: async () => ({ session: tokenSession() }) });
    await expect(f.service.refresh({ refresh_token: 'synthetic' })).rejects.toMatchObject({ status: 401 });
  });
  test.each([false, true])('logout keeps local revocation when provider fails=%s', async failed => {
    const f = fixture({}, { logout: async () => { if (failed) throw new Error(); } });
    await expect(f.service.logout({ ...actor, session_id: ids.session }, 'token')).resolves.toEqual({ revoked: true, provider_revoked: !failed });
    expect(f.r.revokeSession).toHaveBeenCalledWith(ids.session);
  });
  test('confirmation synchronizes only verified provider identity', async () => {
    const f = fixture({}, { confirm: async () => verifiedUser });
    await expect(f.service.confirm({ token_hash: 'synthetic-hash' })).resolves.toEqual({ verified: true });
    expect(f.r.verified).toHaveBeenCalledWith(ids.user, true);
  });
  test.each([null, { ...actor, is_verified: true }, { ...actor, status: 'BANNED', is_verified: false }, { ...actor, is_verified: false }])('resend eligibility %j', async user => {
    const resend = jest.fn(), f = fixture({ userByEmail: async () => user }, { resend });
    await f.service.resend({ email: input.email });
    expect(resend).toHaveBeenCalledTimes(user?.status === 'ACTIVE' && !user.is_verified ? 1 : 0);
  });
});
