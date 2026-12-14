import { test, expect, jest } from '@jest/globals';
import sharp from 'sharp';
import { MediaService } from '../../src/backend/services/media.js';
import { harness, ids } from '../helpers/unit.js';

async function image(format = 'png') { return { buffer: await sharp({ create: { width: 2, height: 2, channels: 3, background: '#fff' } }).toFormat(format).toBuffer() }; }
test.each(['png', 'jpeg'])('actual %s bytes accepted and re-encoded', async format => {
  const service = new MediaService(); await expect(service.prepare(await image(format))).resolves.toMatchObject({ mime: format === 'png' ? 'image/png' : 'image/jpeg' });
});
test.each([Buffer.alloc(0), Buffer.alloc(5242881), Buffer.from('not an image'), Buffer.from([255, 216, 255, 1])])('invalid bytes rejected', async buffer =>
  await expect(new MediaService().prepare({ buffer })).rejects.toMatchObject({ status: 422 }));
test('forged PNG metadata rejected during decode', async () => {
  const buffer = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1]);
  await expect(new MediaService().prepare({ buffer })).rejects.toMatchObject({ code: 'INVALID_IMAGE' });
});
test('failed batch cleans successfully uploaded and ambiguous attempted objects', async () => {
  const f = harness(), upload = jest.fn().mockResolvedValueOnce().mockRejectedValueOnce(new Error('timeout')), remove = jest.fn();
  const service = new MediaService(f.db, { upload, remove });
  await expect(service.upload('post-images', ids.user, [await image(), await image()])).rejects.toThrow('timeout');
  expect(remove).toHaveBeenCalledTimes(2);
});
test('successful batch returns byte metadata', async () => {
  const f = harness(), upload = jest.fn(), service = new MediaService(f.db, { upload });
  const result = await service.upload('post-images', ids.user, [await image()]);
  expect(result[0]).toMatchObject({ mime: 'image/png', size: expect.any(Number), key: expect.stringContaining(ids.user) });
});
test('cleanup failure saved for retry', async () => {
  const f = harness(), service = new MediaService(f.db, { remove: async () => { throw new Error('unavailable'); } });
  await service.cleanup('post-images', [{ key: 'synthetic' }]); expect(f.r.cleanupTask).toHaveBeenCalledWith('post-images', 'synthetic');
});
test('signed URL delegates with authorized scope', async () => {
  const signedUrl = jest.fn().mockResolvedValue({ url: 'url' });
  await expect(new MediaService(null, { signedUrl }).signedUrl('claim-evidence', 'key')).resolves.toEqual({ url: 'url' });
});
test('previews skip empty pages and sign the whole page in one storage call', async () => {
  const signedUrls = jest.fn().mockResolvedValue(new Map());
  const media = new MediaService(null, { signedUrls });
  await media.postImageUrls([{ object_key: null }]);
  expect(signedUrls).not.toHaveBeenCalled();
  await media.postImageUrls([{ object_key: 'a' }, { object_key: null }, { object_key: 'b' }]);
  expect(signedUrls).toHaveBeenCalledTimes(1);
  expect(signedUrls).toHaveBeenCalledWith('post-images', ['a', 'b']);
});
