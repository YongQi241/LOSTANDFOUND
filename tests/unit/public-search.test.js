import { afterEach, expect, jest, test } from '@jest/globals';
import { loadConfig } from '../../src/backend/config.js';
import { Database } from '../../src/backend/repositories/database.js';
import { MediaService } from '../../src/backend/services/media.js';
import { PostService } from '../../src/backend/services/posts.js';
import { ids, post } from '../helpers/unit.js';

const url = 'postgresql://127.0.0.1/lostandfound_test';
const env = {
  DATABASE_URL: url, AUTH_DATABASE_URL: url, CATALOG_DATABASE_URL: url,
  SUPABASE_URL: 'https://storage.invalid', SUPABASE_PUBLISHABLE_KEY: 'test', SUPABASE_SECRET_KEY: 'test',
};
const cover = { ...post, image_id: ids.claim, object_key: 'cover-a' };
const signed = key => ({ url: 'https://storage.invalid/' + key, expires_at: new Date(Date.now() + 60000).toISOString() });
let db;
function setup(settings = {}) {
  db = new Database(loadConfig({ ...env, ...settings }));
  const query = jest.spyOn(db.pools.api, 'query').mockResolvedValue({ rows: [cover] });
  const sign = jest.fn(async (_bucket, keys) => new Map(keys.map(key => [key, signed(key)])));
  const media = new MediaService(db, { signedUrls: sign });
  return { query, sign, media, service: new PostService(db, media) };
}
afterEach(async () => {
  jest.restoreAllMocks();
  await db?.close();
  db = undefined;
});

test('only the API pool grows and its connection limit is configurable', () => {
  expect(loadConfig(env).apiPoolMax).toBe(8);
  expect(() => loadConfig({ ...env, API_DB_POOL_MAX: '0' })).toThrow();
  setup({ API_DB_POOL_MAX: '6' });
  expect(db.pools.api.options.max).toBe(6);
  expect(db.pools.auth.options.max).toBe(4);
  expect(db.pools.catalog.options.max).toBe(4);
});

test('100 concurrent equivalent searches share one SELECT and one cover signing batch', async () => {
  const { service, query, sign } = setup();
  const results = await Promise.all(Array.from({ length: 100 }, (_, i) =>
    service.list(i % 2 ? { q: 'bút' } : { limit: '20', q: ' bút ', page: '1' })));
  expect(query).toHaveBeenCalledTimes(1);
  expect(sign).toHaveBeenCalledTimes(1);
  for (const rows of results) {
    expect(rows[0].cover_image.image_id).toBe(ids.claim);
    expect(rows[0]).not.toHaveProperty('object_key');
  }
  // A newly hidden post must disappear even when its old cover URL is still valid.
  query.mockResolvedValueOnce({ rows: [] });
  expect(await service.list({ q: 'bút' })).toEqual([]);
  expect(query).toHaveBeenCalledTimes(2);
  expect(sign).toHaveBeenCalledTimes(1);
});

test('different keywords, pages and filter values never share a SELECT', async () => {
  const { service, query } = setup();
  const variants = [{}, { q: 'ví' }, { page: 2 }, { limit: 1 }, { campus_id: ids.campus },
    { category_id: ids.category }, { university_id: ids.other }, { post_type: 'FOUND' }, { start_date: '2026-12-01' }];
  await Promise.all(variants.map(filter => service.list({ q: 'bút', ...filter })));
  expect(query).toHaveBeenCalledTimes(variants.length);
});

test('a write separates subsequent reads from older in-flight reads', async () => {
  const { service, query } = setup();
  const oldRead = Promise.withResolvers(), newRead = Promise.withResolvers();
  query.mockReturnValueOnce(oldRead.promise).mockReturnValueOnce(newRead.promise);
  const client = { query: jest.fn().mockResolvedValue({ rows: [] }), release: jest.fn() };
  jest.spyOn(db.pools.api, 'connect').mockResolvedValue(client);
  const before = service.list({});
  await db.transaction('api', async () => {});
  const after = service.list({});
  expect(query).toHaveBeenCalledTimes(2);
  oldRead.resolve({ rows: [cover] });
  await before;
  const another = service.list({});
  newRead.resolve({ rows: [] });
  expect(await Promise.all([after, another])).toEqual([[], []]);
  expect(query).toHaveBeenCalledTimes(2);
});

test('database and storage failures do not poison later searches', async () => {
  const { service, query, sign } = setup();
  query.mockRejectedValueOnce(new Error('temporary DB error'));
  await expect(service.list({})).rejects.toThrow('temporary DB error');
  sign.mockRejectedValueOnce({ code: 'STORAGE_UNAVAILABLE' });
  expect((await service.list({}))[0].cover_image).toBeNull();
  expect((await service.list({}))[0].cover_image.url).toBe(signed('cover-a').url);
  expect(sign).toHaveBeenCalledTimes(2);
});

test('only authorized preview keys are reused and near-expiry links are refreshed', async () => {
  const { service, query, sign, media } = setup();
  const start = Date.now();
  const clock = jest.spyOn(Date, 'now').mockReturnValue(start);
  const original = await service.list({});
  clock.mockReturnValue(start + 29000);
  query.mockResolvedValueOnce({ rows: [cover, { ...cover, object_key: 'cover-b' }] });
  expect((await service.list({}))[0].cover_image).toEqual(original[0].cover_image);
  expect(sign).toHaveBeenLastCalledWith('post-images', ['cover-b']);
  clock.mockReturnValue(start + 30000);
  expect((await service.list({}))[0].cover_image.expires_at).not.toBe(original[0].cover_image.expires_at);
  expect(sign).toHaveBeenCalledTimes(3);
  await media.postImageUrls([cover]);
  expect(sign).toHaveBeenCalledTimes(4);
});
