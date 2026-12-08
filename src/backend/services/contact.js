import { actorRequired, id } from './validation.js';
import { missing } from '../shared/errors.js';

export class ContactService {
  constructor(db) { this.db = db; }
  read(actor, targetId, kind) {
    id.parse(targetId);
    return this.db.transaction('api', async r => {
      actorRequired(await r.actor(actor.user_id));
      return missing(await (kind === 'post' ? r.postContact(actor.user_id, targetId) : r.claimantContact(actor.user_id, targetId)));
    }, { readOnly: true });
  }
}
