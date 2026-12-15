import { createClient } from '@supabase/supabase-js';
import { AppError, ensure } from '../shared/errors.js';
import { id } from '../services/validation.js';

export function supabaseClient(config, admin = false) {
  return createClient(config.SUPABASE_URL, admin ? config.SUPABASE_SECRET_KEY : config.SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (url, options = {}) => fetch(url, {
      ...options, signal: options.signal ? AbortSignal.any([options.signal, AbortSignal.timeout(10000)]) : AbortSignal.timeout(10000),
    }) },
  });
}
export function sessionIdentity(session) {
  try {
    const payload = JSON.parse(Buffer.from(session.access_token.split('.')[1], 'base64url').toString());
    const sessionId = id.parse(payload.session_id);
    const userId = id.parse(payload.sub);
    ensure(Number.isFinite(payload.exp) && payload.exp * 1000 > Date.now(), 401, 'INVALID_TOKEN');
    return { sessionId, userId, expiresAt: new Date(payload.exp * 1000).toISOString() };
  } catch { throw new AppError(401, 'INVALID_TOKEN', 'Invalid access token'); }
}
export class SupabaseAuth {
  constructor(config) { this.config = config; }
  async register(input) {
    const { data, error } = await supabaseClient(this.config, true).auth.admin.createUser({
      email: input.email, password: input.password,
      email_confirm: false, user_metadata: { full_name: input.full_name },
    });
    if (error) {
      if (['user_already_exists', 'email_exists'].includes(error.code)) throw new AppError(409, 'ALREADY_EXISTS', 'Email already registered');
      throw new AppError(502, 'AUTH_REGISTRATION_FAILED', 'Registration provider unavailable');
    }
    ensure(data.user, 502, 'AUTH_REGISTRATION_FAILED');
    return data.user;
  }
  async login(input) {
    const { data, error } = await supabaseClient(this.config).auth.signInWithPassword(input);
    if (error) {
      if (error.code === 'email_not_confirmed') return { unverified: true };
      if (error.code === 'invalid_credentials') return { invalid: true };
      throw new AppError(502, 'AUTH_UNAVAILABLE', 'Auth provider unavailable');
    }
    return data;
  }
  async verify(token) {
    const { data, error } = await supabaseClient(this.config).auth.getUser(token);
    if (error) throw new AppError(error.status >= 500 ? 502 : 401, 'INVALID_SESSION', 'Session cannot be verified');
    const identity = sessionIdentity({ access_token: token });
    ensure(data.user?.id === identity.userId, 401, 'INVALID_SESSION');
    return { ...identity, user: data.user };
  }
  async refresh(refreshToken) {
    const { data, error } = await supabaseClient(this.config).auth.refreshSession({ refresh_token: refreshToken });
    ensure(!error && data.session, 401, 'INVALID_SESSION');
    return data;
  }
  async confirm(tokenHash) {
    const { data, error } = await supabaseClient(this.config).auth.verifyOtp({ token_hash: tokenHash, type: 'email' });
    ensure(!error && data.user?.email_confirmed_at, 422, 'INVALID_VERIFICATION_LINK');
    return data.user;
  }
  async resend(email) {
    const { error } = await supabaseClient(this.config).auth.resend({ type: 'signup', email, options: { emailRedirectTo: this.config.redirectUrl } });
    if (error) throw new AppError(502, 'EMAIL_UNAVAILABLE', 'Confirmation email could not be sent');
  }
  async logout(token) {
    const { error } = await supabaseClient(this.config, true).auth.admin.signOut(token, 'local');
    if (error) throw new AppError(502, 'AUTH_UNAVAILABLE', 'Provider logout unavailable');
  }
  async ban(userId) {
    const { error } = await supabaseClient(this.config, true).auth.admin.updateUserById(userId, { ban_duration: '876000h' });
    if (error) throw new AppError(502, 'AUTH_UNAVAILABLE', 'Provider ban unavailable');
  }
}
export class SupabaseStorage {
  constructor(config) { this.client = supabaseClient(config, true); }
  async upload(bucket, key, bytes, mime) {
    const { error } = await this.client.storage.from(bucket).upload(key, bytes, { contentType: mime, upsert: false });
    if (error) throw new AppError(502, 'STORAGE_UNAVAILABLE', 'Image upload failed');
  }
  async remove(bucket, key) {
    const { error } = await this.client.storage.from(bucket).remove([key]);
    if (error) throw new AppError(502, 'STORAGE_UNAVAILABLE', 'Image cleanup failed');
  }
  async signedUrl(bucket, key) {
    const { data, error } = await this.client.storage.from(bucket).createSignedUrl(key, 60);
    if (error) throw new AppError(502, 'STORAGE_UNAVAILABLE', 'Image URL unavailable');
    return { url: data.signedUrl, expires_at: new Date(Date.now() + 60000).toISOString() };
  }
  async signedUrls(bucket, keys) {
    const { data, error } = await this.client.storage.from(bucket).createSignedUrls(keys, 60);
    if (error) throw new AppError(502, 'STORAGE_UNAVAILABLE', 'Image URLs unavailable');
    const expiresAt = new Date(Date.now() + 60000).toISOString();
    const urls = new Map();
    for (const item of data) {
      if (item.path && item.signedUrl && !item.error) {
        urls.set(item.path, { url: item.signedUrl, expires_at: expiresAt });
      }
    }
    return urls;
  }
}
