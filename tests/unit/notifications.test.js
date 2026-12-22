import { test, expect, jest } from '@jest/globals';
import { NotificationService } from '../../src/backend/services/notifications.js';
import { loadConfig } from '../../src/backend/config.js';
import { actor, ids, harness } from '../helpers/unit.js';

function fixture(user = actor) {
  const f = harness({ actor: jest.fn().mockResolvedValue(user),
    unreadNotifications: jest.fn().mockResolvedValue({ unread_count: 3 }) });
  return { ...f, service: new NotificationService(f.db) };
}
test('ban-related cancellations use the signed-in recipient only', async () => {
  const f = fixture();
  const notices = [{ claim_id: ids.claim, decision_reason: 'OWNER_BANNED' }];
  f.r.cancellationNotices.mockResolvedValue(notices);
  await expect(f.service.cancellations(actor)).resolves.toEqual(notices);
  expect(f.r.cancellationNotices).toHaveBeenCalledWith(ids.user);
  expect(f.db.transaction).toHaveBeenCalledWith('api', expect.any(Function), { readOnly: true });
});
test('unread count is scoped to authenticated recipient in a read-only snapshot', async () => {
  const f = fixture();
  await expect(f.service.unreadCount(actor)).resolves.toEqual({ unread_count: 3 });
  expect(f.r.unreadNotifications).toHaveBeenCalledWith(ids.user);
  expect(f.db.transaction).toHaveBeenCalledWith('api', expect.any(Function), { readOnly: true });
});
test.each([null, { ...actor, is_verified: false }, { ...actor, status: 'BANNED' }])('ineligible recipient cannot list/count/read notifications', async current => {
  const f = fixture(current);
  for (const action of [() => f.service.cancellations(actor), () => f.service.list(actor, {}), () => f.service.unreadCount(actor), () => f.service.read(actor, ids.post)]) {
    await expect(action()).rejects.toMatchObject({ status: 403 });
  }
  expect(f.r.cancellationNotices).not.toHaveBeenCalled();
  expect(f.r.notifications).not.toHaveBeenCalled();
  expect(f.r.unreadNotifications).not.toHaveBeenCalled();
  expect(f.r.readNotification).not.toHaveBeenCalled();
});
test('missing or other-recipient notification returns 404', async () => {
  await expect(fixture().service.read(actor, ids.post)).rejects.toMatchObject({ status: 404 });
});
test('notification pagination rejects caller-provided recipient and excessive page size', () => {
  const f = fixture();
  expect(() => f.service.list(actor, { recipient_id: ids.other })).toThrow();
  expect(() => f.service.list(actor, { limit: 21 })).toThrow();
  expect(() => f.service.read(actor, 'invalid-uuid')).toThrow();
});
const env = { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'synthetic-public',
  SUPABASE_SECRET_KEY: 'synthetic-secret', DATABASE_URL: 'synthetic', AUTH_DATABASE_URL: 'synthetic', CATALOG_DATABASE_URL: 'synthetic' };
test('FR09 is enabled by default after scope confirmation', () => expect(loadConfig(env).notifications).toBe(true));
test('explicit true enables FR09 and false is a supported operational override', () => {
  expect(loadConfig({ ...env, ENABLE_NOTIFICATIONS: 'true' }).notifications).toBe(true);
  expect(loadConfig({ ...env, ENABLE_NOTIFICATIONS: 'false' }).notifications).toBe(false);
  expect(() => loadConfig({ ...env, ENABLE_NOTIFICATIONS: 'yes' })).toThrow();
});
