import { randomUUID } from 'node:crypto';
import { actorRequired, id, pageInput, searchInput, postTitleInput, validatePost } from './validation.js';
import { ensure, missing } from '../shared/errors.js';
import { postDto } from '../repositories/repository.js';

async function lockEditablePost(r, actorId, postId) {
  actorRequired(await r.actor(actorId, true));
  const post = missing(await r.post(postId, true));
  ensure(post.owner_id === actorId, 403, 'OWNER_REQUIRED');
  ensure(post.status === 'ACTIVE', 409, 'POST_NOT_ACTIVE');
  return post;
}

export class PostService {
  constructor(db, media) { Object.assign(this, { db, media }); }
  async list(raw) {
    const input = searchInput(raw);
    // Key only the validated public filters, including pagination and date bounds.
    const posts = await this.db.publicQuery(r => r.listPosts(input), 'posts:' + JSON.stringify(input));
    // A storage outage should only remove previews, not the search results.
    const covers = await this.media.postImageUrls(posts, { previews: true }).catch(error => {
      if (error.code !== 'STORAGE_UNAVAILABLE') throw error;
      return new Map();
    });
    return posts.map(post => {
      const cover = covers.get(post.object_key);
      return { ...postDto(post), cover_image: cover ? { image_id: post.image_id, ...cover } : null };
    });
  }
  mine(actor, raw) {
    const page = pageInput.strict().parse(raw);
    return this.db.transaction('api', async r => { actorRequired(await r.actor(actor.user_id)); return r.mine(actor.user_id, page); }, { readOnly: true });
  }
  async editDetails(actor, postId) {
    id.parse(postId);
    return this.db.transaction('api', async r => {
      actorRequired(await r.actor(actor.user_id));
      return missing(await r.postEditDetails(actor.user_id, postId));
    }, { readOnly: true });
  }
  async read(actor, postId, managed = false) {
    id.parse(postId);
    const post = managed ? await this.db.transaction('api', async r => {
      actorRequired(await r.actor(actor.user_id));
      const owned = missing(await r.post(postId));
      ensure(owned.owner_id === actor.user_id, 403, 'OWNER_REQUIRED');
      return { ...owned, images: await r.images(postId) };
    }, { readOnly: true }) : missing(await this.db.publicQuery(r => r.publicPostWithImages(postId)));
    const urls = await this.media.postImageUrls(post.images);
    const images = post.images.map(image => {
      const signed = urls.get(image.object_key);
      ensure(signed, 502, 'STORAGE_UNAVAILABLE', 'Image URL unavailable');
      return { image_id: image.image_id, position: image.position, mime_type: image.mime_type, ...signed };
    });
    return { ...postDto(post), images };
  }
  async create(actor, raw, files = []) {
    const input = validatePost(raw, files);
    const images = await this.media.upload('post-images', actor.user_id, files);
    try {
      return await this.db.transaction('api', async r => {
        actorRequired(await r.actor(actor.user_id, true));
        const postId = randomUUID();
        await r.insertPost(postId, actor.user_id, input);
        await r.replaceImages(postId, images);
        return postDto(await r.post(postId));
      });
    } catch (error) { await this.media.cleanup('post-images', images); throw error; }
  }
  async updateTitle(actor, postId, raw) {
    id.parse(postId);
    const { title } = postTitleInput.parse(raw);
    return this.db.transaction('api', async r => {
      await lockEditablePost(r, actor.user_id, postId);
      return postDto(await r.updatePostTitle(postId, title));
    });
  }
  async update(actor, postId, raw, files = []) {
    id.parse(postId);
    const input = validatePost(raw, files);
    const images = await this.media.upload('post-images', actor.user_id, files);
    let oldImages;
    let result;
    try {
      result = await this.db.transaction('api', async r => {
        const post = await lockEditablePost(r, actor.user_id, postId);
        ensure(post.post_type === input.post_type, 422, 'POST_TYPE_IMMUTABLE');
        oldImages = await r.images(postId);
        await r.updatePost(postId, actor.user_id, input);
        await r.replaceImages(postId, images);
        // Record old-object cleanup in the same commit, so a crash cannot lose it.
        for (const image of oldImages) await r.cleanupTask('post-images', image.object_key);
        return postDto(await r.post(postId));
      });
    } catch (error) { await this.media.cleanup('post-images', images); throw error; }
    return result;
  }
  async finish(actor, postId, action) {
    id.parse(postId);
    ensure(['RESOLVE', 'DELETE'].includes(action), 422, 'INVALID_ACTION');
    return this.db.transaction('api', async r => {
      actorRequired(await r.actor(actor.user_id));
      await r.finishPost(actor.user_id, postId, action);
      return postDto(await r.post(postId));
    });
  }
}
