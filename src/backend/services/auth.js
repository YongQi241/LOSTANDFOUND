import { z } from 'zod';
import { actorRequired, registerInput, loginInput, email } from './validation.js';
import { AppError, ensure, missing } from '../shared/errors.js';
import { sessionIdentity } from '../adapters/supabase.js';

export class AuthService {
  constructor(db, provider, clock = () => Date.now()) { Object.assign(this, { db, provider, clock }); }
  async register(raw) {
    const input = registerInput.parse(raw);
    const result = await this.db.transaction('auth', async r => {
      await r.registrationLock(input.email);
      ensure(await r.domainApproved(input.email.split('@')[1]), 422, 'SCHOOL_DOMAIN_NOT_APPROVED');
      ensure(!await r.userByEmail(input.email), 409, 'ALREADY_EXISTS');
      const user = await this.provider.register(input);
      // If the DB commit fails, retain the Auth identity and use recover-profile CLI.
      await r.createProfile(user, input);
      return { user_id: user.id, verification_required: !user.email_confirmed_at };
    });
    // Persist the unverified identity/profile before attempting delivery (UC-01 E5).
    try { await this.provider.resend(input.email); return { ...result, email_status: 'SENT' }; }
    catch { return { ...result, email_status: 'FAILED' }; }
  }
  async login(raw) {
    const input = loginInput.parse(raw);
    // Return errors from the transaction so failed-attempt counters are committed.
    const result = await this.db.transaction('auth', async r => {
      const user = await r.userByEmail(input.email, true);
      if (!user) return { error: new AppError(401, 'INVALID_CREDENTIALS', 'Email or password incorrect') };
      if (user.status !== 'ACTIVE') return { error: new AppError(403, 'ACCOUNT_BANNED', 'Account banned') };
      const now = this.clock();
      if (user.login_locked_until && Date.parse(user.login_locked_until) > now) return { error: new AppError(429, 'LOGIN_LOCKED', 'Login locked for 15 minutes') };
      const previous = user.login_locked_until ? 0 : user.failed_login_count;
      const response = await this.provider.login(input);
      if (response.invalid) {
        const count = Math.min(previous + 1, 5);
        await r.loginFailures(user.user_id, count, count === 5 ? new Date(now + 900000).toISOString() : null);
        return { error: new AppError(count === 5 ? 429 : 401, count === 5 ? 'LOGIN_LOCKED' : 'INVALID_CREDENTIALS', 'Email or password incorrect') };
      }
      if (response.unverified || !response.user?.email_confirmed_at) return { error: new AppError(403, 'EMAIL_NOT_VERIFIED', 'Verify your email first') };
      ensure(response.user.id === user.user_id, 401, 'INVALID_SESSION');
      await r.verified(user.user_id, true);
      await r.loginFailures(user.user_id, 0, null);
      const identity = sessionIdentity(response.session);
      const existing = await r.session(identity.sessionId);
      ensure(!existing?.revoked_at, 401, 'SESSION_REVOKED');
      await r.saveSession(identity.sessionId, user.user_id, identity.expiresAt);
      return response.session;
    });
    if (result.error) throw result.error;
    return result;
  }
  async authenticate(token) {
    ensure(typeof token === 'string' && token.length <= 10000, 401, 'TOKEN_REQUIRED');
    const identity = await this.provider.verify(token);
    return this.db.transaction('auth', async r => {
      const { email_matches, session_user_id, expires_at, revoked_at, ...actor } = missing(
        await r.sessionContext(identity.userId, (identity.user.email || '').toLowerCase(), identity.sessionId));
      ensure(actor.status === 'ACTIVE', 403, 'ACCOUNT_BANNED');
      ensure(identity.user.email_confirmed_at, 403, 'EMAIL_NOT_VERIFIED');
      ensure(email_matches, 403, 'SCHOOL_IDENTITY_CHANGED');
      ensure(session_user_id === actor.user_id && !revoked_at && Date.parse(expires_at) > this.clock(), 401, 'INVALID_SESSION');
      if (!actor.is_verified) await r.verified(actor.user_id, true);
      return { ...actor, is_verified: true, session_id: identity.sessionId };
    });
  }
  async refresh(raw) {
    const { refresh_token: token } = z.object({ refresh_token: z.string().min(1).max(10000) }).strict().parse(raw);
    const response = await this.provider.refresh(token);
    const identity = sessionIdentity(response.session);
    return this.db.transaction('auth', async r => {
      const actor = await r.actor(identity.userId, true);
      ensure(actor?.status !== 'BANNED', 403, 'ACCOUNT_BANNED');
      ensure(actor?.is_verified !== false, 403, 'EMAIL_NOT_VERIFIED');
      actorRequired(actor);
      const current = await r.session(identity.sessionId);
      ensure(current && !current.revoked_at && current.user_id === identity.userId, 401, 'SESSION_REVOKED');
      await r.saveSession(identity.sessionId, identity.userId, identity.expiresAt);
      return response.session;
    });
  }
  async logout(actor, token) {
    await this.db.transaction('api', r => r.revokeSession(actor.session_id));
    // Local revocation already protects this API if the provider is unavailable.
    try { await this.provider.logout(token); return { revoked: true, provider_revoked: true }; }
    catch { return { revoked: true, provider_revoked: false }; }
  }
  async confirm(raw) {
    const { token_hash: hash } = z.object({ token_hash: z.string().min(1).max(2000) }).strict().parse(raw);
    const user = await this.provider.confirm(hash);
    return this.db.transaction('auth', async r => {
      missing(await r.actor(user.id, true));
      await r.verified(user.id, true);
      return { verified: true };
    });
  }
  async resend(raw) {
    const input = z.object({ email }).strict().parse(raw);
    const eligible = await this.db.transaction('auth', async r => {
      const user = await r.userByEmail(input.email);
      return user && user.status === 'ACTIVE' && !user.is_verified;
    }, { readOnly: true });
    if (eligible) await this.provider.resend(input.email);
    return { message: 'If eligible, a verification email has been sent' };
  }
}
