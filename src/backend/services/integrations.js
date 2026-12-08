import { actorRequired, id, pageInput } from './validation.js';
import { ensure, missing } from '../shared/errors.js';

export class IntegrationService {
  constructor(db, provider, storage, mail) { Object.assign(this, { db, provider, storage, mail }); }
  list(actor, raw) {
    const page = pageInput.strict().parse(raw);
    return this.db.transaction('api', async r => { actorRequired(await r.actor(actor.user_id), true); return r.tasks(page); }, { readOnly: true });
  }
  async retry(actor, taskId) {
    id.parse(taskId);
    await this.db.transaction('api', async r => actorRequired(await r.actor(actor.user_id), true), { readOnly: true });
    return this.run(taskId);
  }
  async run(taskId) {
    const task = await this.db.transaction('catalog', r => r.nextTask(taskId));
    if (!task) return { status: 'NOT_DUE_OR_DONE' };
    let success = false;
    try {
      if (task.kind === 'DELETE_OBJECT') {
        const slash = task.object_key.indexOf('/');
        const bucket = task.object_key.slice(0, slash), key = task.object_key.slice(slash + 1);
        ensure(['post-images', 'claim-evidence'].includes(bucket) && key, 422, 'INVALID_CLEANUP_TARGET');
        await this.storage.remove(bucket, key);
      } else if (task.kind === 'REVOKE_SESSIONS') await this.provider.ban(task.target_user_id);
      else {
        const request = await this.db.transaction('catalog', r => r.school(task.request_id), { readOnly: true });
        await this.mail.schoolDecision(missing(request));
      }
      success = true;
    } catch { /* Keep the committed business decision and expose a retryable task. */ }
    await this.db.transaction('catalog', r => r.taskResult(taskId, task.lease_token, success));
    return { status: success ? 'DONE' : 'FAILED' };
  }
}
