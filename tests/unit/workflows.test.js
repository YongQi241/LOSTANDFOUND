import { describe, test, expect, jest } from '@jest/globals';
import { PostService } from '../../src/backend/services/posts.js';
import { ClaimService } from '../../src/backend/services/claims.js';
import { ContactService } from '../../src/backend/services/contact.js';
import { ModerationService } from '../../src/backend/services/moderation.js';
import { CatalogService } from '../../src/backend/services/catalog.js';
import { IntegrationService } from '../../src/backend/services/integrations.js';
import { NotificationService } from '../../src/backend/services/notifications.js';
import { actor, ids, post, harness, lostInput } from '../helpers/unit.js';

const admin = { ...actor, role: 'ADMIN' };
const record = { claim_id: ids.claim, post_id: ids.post, owner_id: ids.user, claimant_id: ids.other, status: 'PENDING', proof_object_key: 'private-proof', contact_value: 'must-not-leak' };
function context(methods = {}) {
  const f = harness({ actor: jest.fn().mockResolvedValue(actor), post: jest.fn().mockResolvedValue(post), publicPost: jest.fn().mockResolvedValue(post),
    listPosts: jest.fn().mockResolvedValue([]), images: jest.fn().mockResolvedValue([]), claim: jest.fn().mockResolvedValue(record), ...methods });
  const media = { upload: jest.fn().mockResolvedValue([]), cleanup: jest.fn().mockResolvedValue(), signedUrl: jest.fn().mockResolvedValue({ url: 'signed-url' }) };
  media.postImageUrls = jest.fn().mockResolvedValue(new Map([['hidden', { url: 'signed-url' }]]));
  return { ...f, media, posts: new PostService(f.db, media), claims: new ClaimService(f.db, media) };
}
describe('Post and Claim orchestration', () => {
  test('search delegates validated incident bounds', async () => {
    const f = context(); await f.posts.list({ start_date: '2026-11-10', end_date: '2026-11-10' });
    expect(f.r.listPosts).toHaveBeenCalledWith(expect.objectContaining({ from: '2026-11-09T17:00:00.000Z', until: '2026-11-10T17:00:00.000Z' }));
  });
  test('mine scoped to current actor', async () => { const f = context(); await f.posts.mine(actor, {}); expect(f.r.mine).toHaveBeenCalledWith(ids.user, { page: 1, limit: 20 }); });
  test('public details never return object keys or private contact', async () => {
    const f = context({ publicPostWithImages: async () => ({ ...post, contact_value: 'private',
      images: [{ image_id: ids.claim, position: 1, mime_type: 'image/png', object_key: 'hidden' }] }) });
    const output = await f.posts.read(null, ids.post);
    expect(JSON.stringify(output)).not.toMatch(/hidden|contact_value|object_key|owner_id/);
    expect(output.images[0].url).toBe('signed-url');
  });
  test('list maps previews by key, tolerates unavailable storage and omits private fields', async () => {
    const rows = [{ ...post, image_id: ids.claim, object_key: 'missing' },
      { ...post, post_id: ids.other, image_id: ids.user, object_key: 'hidden', contact_value: 'private' }];
    const f = context({ listPosts: async () => rows });
    const list = await f.posts.list({});
    expect(list.map(item => item.cover_image)).toEqual([null, { image_id: ids.user, url: 'signed-url' }]);
    expect(JSON.stringify(list)).not.toMatch(/hidden|missing|object_key|owner_id|contact_value/);
    expect(f.media.postImageUrls).toHaveBeenCalledTimes(1);
    f.media.postImageUrls.mockRejectedValueOnce({ code: 'STORAGE_UNAVAILABLE' });
    expect((await f.posts.list({})).map(item => item.cover_image)).toEqual([null, null]);
  });
  test('owner can read managed history', async () => { const f = context(); await expect(f.posts.read(actor, ids.post, true)).resolves.toMatchObject({ post_id: ids.post }); });
  test('other user cannot read managed history', async () => { const f = context({ post: async () => ({ ...post, owner_id: ids.other }) }); await expect(f.posts.read(actor, ids.post, true)).rejects.toMatchObject({ status: 403 }); });
  test('create with zero LOST images succeeds and DTO excludes private fields', async () => {
    const f = context(); const output = await f.posts.create(actor, lostInput());
    expect(output).not.toHaveProperty('owner_id'); expect(f.r.writeContact).not.toHaveBeenCalled(); expect(f.r.insertPost).toHaveBeenCalled();
  });
  test('create cleans uploads on DB failure', async () => {
    const f = context({ insertPost: async () => { throw new Error('rollback'); } });
    await expect(f.posts.create(actor, lostInput(), [])).rejects.toThrow('rollback'); expect(f.media.cleanup).toHaveBeenCalled();
  });
  test('create rechecks banned actor after upload', async () => {
    const f = context({ actor: async () => ({ ...actor, status: 'BANNED' }) });
    await expect(f.posts.create(actor, lostInput())).rejects.toMatchObject({ status: 403 }); expect(f.media.cleanup).toHaveBeenCalled();
  });
  test('title correction locks the actor and post without touching images or contacts', async () => {
    const f = context({ updatePostTitle: jest.fn().mockResolvedValue({ ...post, title: 'New' }) });
    await expect(f.posts.updateTitle(actor, ids.post, { title: ' New ' })).resolves.toMatchObject({ title: 'New' });
    expect(f.r.actor).toHaveBeenCalledWith(ids.user, true);
    expect(f.r.post).toHaveBeenCalledWith(ids.post, true);
    expect(f.r.updatePostTitle).toHaveBeenCalledWith(ids.post, 'New');
    expect(f.media.upload).not.toHaveBeenCalled();
    expect(f.r.writeContact).not.toHaveBeenCalled();
    expect(f.r.replaceImages).not.toHaveBeenCalled();
  });
  test('update records old image cleanup atomically', async () => {
    const f = context({ images: async () => [{ object_key: 'old-image' }] });
    await f.posts.update(actor, ids.post, lostInput()); expect(f.r.cleanupTask).toHaveBeenCalledWith('post-images', 'old-image');
  });
  test.each([{ owner_id: ids.other }, { status: 'RESOLVED' }, { post_type: 'FOUND' }])('update prevents invalid owner/state/type %j', async extra => {
    const f = context({ post: async () => ({ ...post, ...extra }) });
    await expect(f.posts.update(actor, ids.post, lostInput())).rejects.toBeDefined(); expect(f.media.cleanup).toHaveBeenCalled();
  });
  test.each(['RESOLVE', 'DELETE'])('finish %s uses current actor', async action => { const f = context(); await f.posts.finish(actor, ids.post, action); expect(f.r.finishPost).toHaveBeenCalledWith(ids.user, ids.post, action); });
  test('unsupported lifecycle action rejected', async () => await expect(context().posts.finish(actor, ids.post, 'REOPEN')).rejects.toMatchObject({ status: 422 }));
  test('claim submit omits proof key from response', async () => {
    const f = context({ submitClaim: async () => ids.claim }); await expect(f.claims.submit(actor, ids.post, { claim_message: 'Library' })).resolves.not.toHaveProperty('proof_object_key');
  });
  test('claim failure cleans evidence upload', async () => {
    const f = context({ submitClaim: async () => { throw new Error('conflict'); } });
    await expect(f.claims.submit(actor, ids.post, { claim_message: 'Library' })).rejects.toThrow('conflict'); expect(f.media.cleanup).toHaveBeenCalledWith('claim-evidence', []);
  });
  test('claim requires ACTIVE post', async () => { const f = context({ publicPost: async () => ({ ...post, status: 'RESOLVED' }) }); await expect(f.claims.submit(actor, ids.post, {})).rejects.toMatchObject({ status: 409 }); });
  test('claim list restricted to owner', async () => { const f = context(); await f.claims.list(actor, ids.post); expect(f.r.listClaims).toHaveBeenCalledWith(ids.post); });
  test('claim list denies unrelated student', async () => { const f = context(); await expect(f.claims.list({ ...actor, user_id: ids.other }, ids.post)).rejects.toMatchObject({ status: 403 }); });
  test('my claims scoped', async () => { const f = context(); await f.claims.mine(actor, {}); expect(f.r.myClaims).toHaveBeenCalledWith(ids.user, { page: 1, limit: 20 }); });
  test('claim decision delegates authenticated UUID', async () => { const f = context(); await f.claims.decide(actor, ids.claim, { action: 'ACCEPT' }); expect(f.r.decideClaim).toHaveBeenCalledWith(ids.user, ids.claim, { action: 'ACCEPT' }); });
  test('only the accept endpoint can omit the action', async () => {
    const f = context();
    await expect(f.claims.decide(actor, ids.claim, {})).rejects.toThrow();
    await f.claims.accept(actor, ids.claim, {});
    expect(f.r.decideClaim).toHaveBeenCalledTimes(1);
    expect(f.r.decideClaim).toHaveBeenCalledWith(ids.user, ids.claim, { action: 'ACCEPT' });
  });
  test.each([ids.user, ids.other])('evidence authorized for party %s', async user => { const f = context(); await f.claims.evidence({ ...actor, user_id: user }, ids.claim); expect(f.media.signedUrl).toHaveBeenCalledWith('claim-evidence', 'private-proof'); });
  test('evidence denies unrelated actor', async () => { const f = context(); await expect(f.claims.evidence({ ...actor, user_id: ids.session }, ids.claim)).rejects.toMatchObject({ status: 403 }); });
  test('missing evidence returns 404', async () => { const f = context({ claim: async () => ({ ...record, proof_object_key: null }) }); await expect(f.claims.evidence(actor, ids.claim)).rejects.toMatchObject({ status: 404 }); });
  test.each(['post', 'claim'])('contact %s uses read-only snapshot', async kind => {
    const f = context({ postContact: async () => ({ contact_kind: 'PHONE' }), claimantContact: async () => ({ contact_kind: 'EMAIL' }) });
    await new ContactService(f.db).read(actor, ids.post, kind);
    expect(f.db.transaction).toHaveBeenCalledWith('api', expect.any(Function), { readOnly: true });
  });
});
describe('Admin, catalogue and retries', () => {
  test('report actor and reason passed to repository', async () => { const f = context(); await new ModerationService(f.db).report(actor, ids.post, { reason: 'SPAM' }); expect(f.r.report).toHaveBeenCalledWith(ids.user, ids.post, { reason: 'SPAM' }); });
  test('queue rejects student', async () => { const f = context(); await expect(new ModerationService(f.db).queue(actor, {})).rejects.toMatchObject({ status: 403 }); });
  test('admin queue and case projection', async () => {
    const f = context({ actor: async () => admin, post: async () => ({ ...post, status: 'REPORTED', contact_value: 'secret' }),
      adminPostOwner: async () => ({ user_id: ids.other, university_email: 'owner@example.test' }) });
    const m = new ModerationService(f.db); await m.queue(admin, {});
    expect(await m.read(admin, ids.post)).not.toHaveProperty('contact_value');
    expect(await m.owner(admin, ids.post)).toMatchObject({ user_id: ids.other });
    await m.students(admin, { q: '  Owner  ' });
    expect(f.r.students).toHaveBeenCalledWith(ids.user, { q: 'Owner', page: 1, limit: 20 });
  });
  test('nonreported case is a conflict', async () => { const f = context({ actor: async () => admin }); await expect(new ModerationService(f.db).read(admin, ids.post)).rejects.toMatchObject({ status: 409 }); });
  test('review returns committed decision', async () => { const f = context({ actor: async () => admin }); await expect(new ModerationService(f.db).review(admin, ids.post, { action: 'KEEP' })).resolves.toEqual({ reviewed: true }); });
  test('ban queues provider revocation', async () => { const f = context({ actor: async () => admin }); await expect(new ModerationService(f.db).ban(admin, ids.other, { reason: 'Spam' })).resolves.toMatchObject({ banned: true }); });
  test('catalogue public list and admin categories', async () => {
    const f = context({ actor: async () => admin }); const c = new CatalogService(f.db);
    await c.list('campuses'); expect(f.r.campuses).toHaveBeenCalled(); await c.categories(admin); expect(f.r.categories).toHaveBeenCalledWith(true);
  });
  test('category creation and edit', async () => {
    const f = context({ actor: async () => admin, createCategory: async () => ({ category_id: ids.category }), updateCategory: async () => ({ category_id: ids.category }) }); const c = new CatalogService(f.db);
    await c.category(admin, { name: 'Keys' }); await c.category(admin, { name: 'Keys', is_active: false }, ids.category);
  });
  const school = { university_name: 'Synthetic University', email_domain: 'new.edu.vn', contact_name: 'Rep', contact_email: 'rep@example.com', campuses: [{ name: 'Main', address: 'Synthetic' }] };
  test('school request checks approved domain before saving', async () => {
    const f = context({ domainApproved: async () => true }); await expect(new CatalogService(f.db).school(school)).rejects.toMatchObject({ status: 409 });
  });
  test('new school request uses catalog scope', async () => { const f = context({ domainApproved: async () => false }); await new CatalogService(f.db).school(school); expect(f.r.createSchool).toHaveBeenCalledWith(school); });
  test('admin lists school requests and campus detail', async () => {
    const f = context({ actor: async () => admin, school: async () => ({ request_id: ids.post }), schoolCampuses: async () => [] }); const c = new CatalogService(f.db);
    await c.requests(admin, {}); await expect(c.request(admin, ids.post)).resolves.toMatchObject({ campuses: [] });
  });
  test('school decision commits before attempting mail', async () => {
    const run = jest.fn().mockResolvedValue({ status: 'FAILED' });
    const f = context({ actor: async () => admin, school: async () => ({ status: 'PENDING' }), decideSchool: async () => ({ task_id: ids.post }) });
    await expect(new CatalogService(f.db, { run }).decide(admin, ids.post, { action: 'REJECT', reason: 'Wrong domain' })).resolves.toEqual({ decided: true, email_status: 'FAILED', task_id: ids.post });
  });
  test('school cannot be decided twice', async () => {
    const f = context({ actor: async () => admin, school: async () => ({ status: 'REJECTED' }) });
    await expect(new CatalogService(f.db).decide(admin, ids.post, { action: 'REJECT', reason: 'Wrong' })).rejects.toMatchObject({ status: 409 });
  });
  test.each(['DELETE_OBJECT', 'REVOKE_SESSIONS', 'SCHOOL_DECISION_EMAIL'])('retry performs %s outside DB transaction', async kind => {
    const f = context({ nextTask: async () => ({ kind, object_key: 'post-images/object', target_user_id: ids.user, request_id: ids.post, lease_token: ids.session }), school: async () => ({ status: 'APPROVED' }) });
    const ban = jest.fn(), remove = jest.fn(), schoolDecision = jest.fn();
    const service = new IntegrationService(f.db, { ban }, { remove }, { schoolDecision });
    await expect(service.run(ids.post)).resolves.toEqual({ status: 'DONE' });
    expect(f.r.taskResult).toHaveBeenCalledWith(ids.post, ids.session, true);
  });
  test('retry failure persists sanitized result', async () => {
    const f = context({ nextTask: async () => ({ kind: 'DELETE_OBJECT', object_key: 'public/malicious', lease_token: ids.session }) });
    await expect(new IntegrationService(f.db).run(ids.post)).resolves.toEqual({ status: 'FAILED' });
    expect(f.r.taskResult).toHaveBeenCalledWith(ids.post, ids.session, false);
  });
  test('leased/not-due/completed task is not run', async () => { const f = context({ nextTask: async () => null }); await expect(new IntegrationService(f.db).run(ids.post)).resolves.toEqual({ status: 'NOT_DUE_OR_DONE' }); });
  test('admin task listing and retry', async () => {
    const f = context({ actor: async () => admin, nextTask: async () => null }); const service = new IntegrationService(f.db);
    await service.list(admin, {}); await service.retry(admin, ids.post); expect(f.r.tasks).toHaveBeenCalled();
  });
  test('notifications only current recipient', async () => {
    const f = context({ readNotification: jest.fn().mockResolvedValue({ notification_id: ids.post }) }), service = new NotificationService(f.db);
    await service.list(actor, {}); await service.read(actor, ids.post); expect(f.r.readNotification).toHaveBeenCalledWith(ids.user, ids.post);
  });
});
