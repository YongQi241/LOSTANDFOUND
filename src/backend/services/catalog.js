import { actorRequired, id, pageInput, categoryInput, schoolInput, schoolDecision } from './validation.js';
import { ensure, missing } from '../shared/errors.js';

export class CatalogService {
  constructor(db, integrations) { Object.assign(this, { db, integrations }); }
  list(kind) { return this.db.transaction('api', r => r[kind](), { readOnly: true }); }
  categories(actor) {
    return this.db.transaction('api', async r => { actorRequired(await r.actor(actor.user_id), true); return r.categories(true); }, { readOnly: true });
  }
  category(actor, raw, categoryId) {
    const input = categoryInput.parse(raw);
    if (categoryId) id.parse(categoryId);
    return this.db.transaction('api', async r => {
      actorRequired(await r.actor(actor.user_id, true), true);
      return missing(await (categoryId ? r.updateCategory(categoryId, input) : r.createCategory(input)));
    });
  }
  school(raw) {
    const input = schoolInput.parse(raw);
    return this.db.transaction('catalog', async r => {
      ensure(!await r.domainApproved(input.email_domain), 409, 'DOMAIN_ALREADY_APPROVED');
      return r.createSchool(input);
    });
  }
  requests(actor, raw) {
    const page = pageInput.strict().parse(raw);
    return this.db.transaction('catalog', async r => { actorRequired(await r.actor(actor.user_id), true); return r.schoolRequests(page); }, { readOnly: true });
  }
  request(actor, requestId) {
    id.parse(requestId);
    return this.db.transaction('catalog', async r => {
      actorRequired(await r.actor(actor.user_id), true);
      return { ...missing(await r.school(requestId)), campuses: await r.schoolCampuses(requestId) };
    }, { readOnly: true });
  }
  async decide(actor, requestId, raw) {
    id.parse(requestId);
    const input = schoolDecision.parse(raw);
    const task = await this.db.transaction('catalog', async r => {
      actorRequired(await r.actor(actor.user_id, true), true);
      const request = missing(await r.school(requestId, true));
      ensure(request.status === 'PENDING', 409, 'REQUEST_ALREADY_DECIDED');
      return r.decideSchool(actor.user_id, request, input);
    });
    const email = await this.integrations.run(task.task_id);
    return { decided: true, email_status: email.status, task_id: task.task_id };
  }
}
