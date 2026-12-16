import { actorRequired, id, pageInput, reportInput, reviewInput, reasonInput, studentSearch } from './validation.js';
import { ensure, missing } from '../shared/errors.js';
import { postDto } from '../repositories/repository.js';

export class ModerationService {
  constructor(db, integrations) { Object.assign(this, { db, integrations }); }
  report(actor, postId, raw) {
    id.parse(postId);
    const input = reportInput.parse(raw);
    return this.db.transaction('api', async r => { actorRequired(await r.actor(actor.user_id)); return r.report(actor.user_id, postId, input); });
  }
  queue(actor, raw) {
    const page = pageInput.strict().parse(raw);
    return this.db.transaction('api', async r => { actorRequired(await r.actor(actor.user_id), true); return r.queue(page); }, { readOnly: true });
  }
  read(actor, postId) {
    id.parse(postId);
    return this.db.transaction('api', async r => {
      actorRequired(await r.actor(actor.user_id), true);
      const post = missing(await r.post(postId));
      ensure(post.status === 'REPORTED', 409, 'POST_NOT_REPORTED');
      const owner = missing(await r.adminPostOwner(actor.user_id, postId));
      return { ...postDto(post), owner, reports: await r.reports(postId) };
    }, { readOnly: true });
  }
  students(actor, raw) {
    const search = studentSearch.parse(raw);
    return this.db.transaction('api', async r => {
      actorRequired(await r.actor(actor.user_id), true);
      return r.students(actor.user_id, search);
    }, { readOnly: true });
  }
  owner(actor, postId) {
    id.parse(postId);
    return this.db.transaction('api', async r => {
      actorRequired(await r.actor(actor.user_id), true);
      return missing(await r.adminPostOwner(actor.user_id, postId));
    }, { readOnly: true });
  }
  review(actor, postId, raw) {
    id.parse(postId);
    const input = reviewInput.parse(raw);
    return this.db.transaction('api', async r => { actorRequired(await r.actor(actor.user_id), true); await r.review(actor.user_id, postId, input); return { reviewed: true }; });
  }
  async ban(actor, userId, raw) {
    id.parse(userId);
    const { reason } = reasonInput.parse(raw);
    await this.db.transaction('api', async r => { actorRequired(await r.actor(actor.user_id), true); await r.ban(actor.user_id, userId, reason); });
    return { banned: true, provider_revocation: 'QUEUED' };
  }
}
