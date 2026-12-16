import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { AppError, ensure } from '../shared/errors.js';

export class MediaService {
  constructor(db, storage) { Object.assign(this, { db, storage }); }
  async prepare(file) {
    ensure(file.buffer?.length > 0 && file.buffer.length <= 5242880, 422, 'IMAGE_SIZE');
    const png = file.buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const jpeg = file.buffer[0] === 255 && file.buffer[1] === 216 && file.buffer[2] === 255;
    ensure(png || jpeg, 422, 'IMAGE_FORMAT');
    try {
      const image = sharp(file.buffer, { limitInputPixels: 25000000, failOn: 'warning' });
      const metadata = await image.metadata();
      ensure(metadata.format === (png ? 'png' : 'jpeg') && !metadata.pages, 422, 'IMAGE_FORMAT');
      const bytes = await (png ? image.png() : image.jpeg()).toBuffer();
      ensure(bytes.length <= 5242880, 422, 'IMAGE_SIZE');
      return { bytes, mime: png ? 'image/png' : 'image/jpeg', extension: png ? 'png' : 'jpg' };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(422, 'INVALID_IMAGE', 'Image cannot be decoded');
    }
  }
  async upload(bucket, actor, files) {
    // Validate the entire batch before making external changes.
    const prepared = await Promise.all(files.map(file => this.prepare(file)));
    const uploaded = [];
    try {
      for (const file of prepared) {
        const key = actor + '/' + randomUUID() + '.' + file.extension;
        // Include the attempted key: provider timeouts may follow a successful write.
        uploaded.push({ key, mime: file.mime, size: file.bytes.length });
        await this.storage.upload(bucket, key, file.bytes, file.mime);
      }
      return uploaded;
    } catch (error) { await this.cleanup(bucket, uploaded); throw error; }
  }
  async cleanup(bucket, images) {
    for (const image of images) {
      try { await this.storage.remove(bucket, image.key); }
      catch {
        // Failures are persisted without user data for explicit retry.
        await this.db.transaction('api', r => r.cleanupTask(bucket, image.key));
      }
    }
  }
  signedUrl(bucket, key) { return this.storage.signedUrl(bucket, key); }
  async postImageUrls(images) {
    const keys = images.map(image => image.object_key).filter(Boolean);
    return keys.length ? this.storage.signedUrls('post-images', keys) : new Map();
  }
}
