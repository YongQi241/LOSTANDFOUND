import { actorRequired, id, pageInput } from './validation.js';
import { missing } from '../shared/errors.js';

export class NotificationService {
  constructor(db) { this.db = db; }
  cancellations(actor) {
    return this.db.transaction('api', async r => {
      actorRequired(await r.actor(actor.user_id));
      return r.cancellationNotices(actor.user_id);
    }, { readOnly: true });
  }
  list(actor, raw) {
    const page = pageInput.strict().parse(raw);
    return this.db.transaction('api', async r => { actorRequired(await r.actor(actor.user_id)); return r.notifications(actor.user_id, page); }, { readOnly: true });
  }
  unreadCount(actor) {
    return this.db.transaction('api', async r => {
      actorRequired(await r.actor(actor.user_id));
      return r.unreadNotifications(actor.user_id);
    }, { readOnly: true });
  }
  read(actor, notificationId) {
    id.parse(notificationId);
    return this.db.transaction('api', async r => { actorRequired(await r.actor(actor.user_id)); return missing(await r.readNotification(actor.user_id, notificationId)); });
  }
}
