export const postFields = ['post_id', 'post_type', 'title', 'description', 'location_detail', 'incident_at',
  'campus_id', 'category_id', 'status', 'verification_question', 'reward_amount', 'created_at'];
export const postDto = post => Object.fromEntries(postFields.map(key => [key, post[key]]));
const claimFields = 'c.claim_id,c.post_id,c.claimant_id,c.security_answer,c.claim_message,c.status,c.decision_reason,c.submitted_at,c.decided_at';

export class Repository {
  constructor(client) { this.client = client; }
  async rows(sql, params = []) { return (await this.client.query(sql, params)).rows; }
  async one(sql, params = []) { return (await this.rows(sql, params))[0]; }
  async actor(id, lock = false) {
    return this.one('SELECT user_id,full_name,role,status,is_verified,failed_login_count,login_locked_until FROM app.users WHERE user_id=$1' + (lock ? ' FOR UPDATE' : ''), [id]);
  }
  async lockUsers(ids) {
    await this.rows('SELECT user_id FROM app.users WHERE user_id=ANY($1::uuid[]) ORDER BY user_id FOR UPDATE', [ids]);
  }
  async domainApproved(domain) {
    return Boolean(await this.one("SELECT 1 FROM app.university_domains d JOIN app.universities u USING(university_id) WHERE d.domain=$1 AND u.status='APPROVED'", [domain]));
  }
  async userByEmail(email, lock = false) {
    return this.one('SELECT u.user_id,u.full_name,u.role,u.status,u.is_verified,u.failed_login_count,u.login_locked_until FROM app.users u JOIN private.user_contacts c USING(user_id) WHERE c.university_email=$1' + (lock ? ' FOR UPDATE OF u' : ''), [email]);
  }
  async registrationLock(email) { await this.rows('SELECT pg_advisory_xact_lock(hashtext($1))', [email]); }
  async createProfile(user, input) {
    await this.rows('INSERT INTO app.users(user_id,full_name,is_verified) VALUES($1,$2,$3)', [user.id, input.full_name, Boolean(user.email_confirmed_at)]);
    await this.rows('INSERT INTO private.user_contacts(user_id,university_email,email_domain) VALUES($1,$2,$3)', [user.id, input.email, input.email.split('@')[1]]);
  }
  async verified(id, verified) {
    await this.rows('UPDATE app.users SET is_verified=$2 WHERE user_id=$1', [id, verified]);
  }
  async loginFailures(id, count, until) {
    await this.rows('UPDATE app.users SET failed_login_count=$2,login_locked_until=$3 WHERE user_id=$1', [id, count, until]);
  }
  async session(id) { return this.one('SELECT session_id,user_id,expires_at,revoked_at FROM app.sessions WHERE session_id=$1', [id]); }
  async sessionContext(userId, email, sessionId) {
    // Keep missing identities/sessions distinguishable without reading the email into JS.
    return this.one(`SELECT u.user_id,u.full_name,u.role,u.status,u.is_verified,
        c.university_email=$2 AS email_matches,
        s.user_id AS session_user_id,s.expires_at,s.revoked_at
      FROM app.users u LEFT JOIN private.user_contacts c ON c.user_id=u.user_id
      LEFT JOIN app.sessions s ON s.session_id=$3 AND s.user_id=u.user_id
      WHERE u.user_id=$1`, [userId, email, sessionId]);
  }
  async saveSession(sessionId, userId, expiresAt) {
    await this.rows(`INSERT INTO app.sessions(session_id,user_id,expires_at) VALUES($1,$2,$3)
      ON CONFLICT(session_id) DO UPDATE SET expires_at=EXCLUDED.expires_at
      WHERE app.sessions.revoked_at IS NULL AND app.sessions.user_id=EXCLUDED.user_id`, [sessionId, userId, expiresAt]);
  }
  async revokeSession(id) { await this.rows('UPDATE app.sessions SET revoked_at=clock_timestamp() WHERE session_id=$1 AND revoked_at IS NULL', [id]); }
  async post(id, lock = false) { return this.one('SELECT * FROM app.posts WHERE post_id=$1' + (lock ? ' FOR UPDATE' : ''), [id]); }
  async publicPost(id) { return this.one('SELECT * FROM app.public_posts WHERE post_id=$1', [id]); }
  async publicPostWithImages(id) {
    return this.one(`SELECT p.*, ARRAY(
      SELECT json_build_object('image_id',i.image_id,'position',i.position,'mime_type',i.mime_type,'object_key',i.object_key)
      FROM app.post_images i WHERE i.post_id=p.post_id ORDER BY i.position
    ) AS images FROM app.public_posts p WHERE p.post_id=$1`, [id]);
  }
  async images(postId) { return this.rows('SELECT image_id,position,object_key,mime_type,size_bytes FROM app.post_images WHERE post_id=$1 ORDER BY position', [postId]); }
  async listPosts(input) {
    const params = [], where = [];
    const add = (value, clause) => { if (value != null && value !== '') { params.push(value); where.push(clause.replace('?', '$' + params.length)); } };
    add(input.post_type, 'p.post_type=?'); add(input.campus_id, 'p.campus_id=?');
    add(input.category_id, 'p.category_id=?'); add(input.university_id, 'c.university_id=?');
    add(input.from, 'p.incident_at>=?'); add(input.until, 'p.incident_at<?');
    add(input.q, "p.post_id IN (SELECT post_id FROM app.posts WHERE search_vector @@ plainto_tsquery('simple',?))");
    params.push(input.limit, (input.page - 1) * input.limit);
    return this.rows(`SELECT page.*, cover.image_id, cover.object_key FROM (
        SELECT p.* FROM app.public_posts p
        ${input.university_id ? 'JOIN app.campuses c USING(campus_id)' : ''}
        ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
        ORDER BY p.created_at DESC,p.post_id DESC LIMIT $${params.length - 1} OFFSET $${params.length}
      ) page
      LEFT JOIN LATERAL (
        SELECT i.image_id,i.object_key FROM app.post_images i
        WHERE i.post_id=page.post_id ORDER BY i.position LIMIT 1
      ) cover ON true
      ORDER BY page.created_at DESC,page.post_id DESC`, params);
  }
  async mine(actor, page) {
    return this.rows(`SELECT ${postFields.join(',')} FROM app.posts WHERE owner_id=$1
      ORDER BY created_at DESC,post_id DESC LIMIT $2 OFFSET $3`, [actor, page.limit, (page.page - 1) * page.limit]);
  }
  async insertPost(id, actor, input) {
    await this.rows(`INSERT INTO app.posts(post_id,owner_id,post_type,title,description,location_detail,incident_at,
      campus_id,category_id,verification_question,reward_amount) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
    [id, actor, input.post_type, input.title, input.description, input.location_detail, input.incident_at,
      input.campus_id, input.category_id, input.verification_question, input.reward_amount]);
    await this.writeContact(actor, id, input);
  }
  async updatePostTitle(id, title) {
    return this.one(`UPDATE app.posts SET title=$2 WHERE post_id=$1 RETURNING ${postFields.join(',')}`, [id, title]);
  }
  async updatePost(id, actor, input) {
    await this.rows(`UPDATE app.posts SET title=$2,description=$3,location_detail=$4,incident_at=$5,
      campus_id=$6,category_id=$7,verification_question=$8,reward_amount=$9 WHERE post_id=$1`,
    [id, input.title, input.description, input.location_detail, input.incident_at, input.campus_id,
      input.category_id, input.verification_question, input.reward_amount]);
    await this.writeContact(actor, id, input);
  }
  async writeContact(actor, post, input) {
    await this.rows('SELECT app.write_post_contact($1,$2,$3,$4,$5,$6)', [actor, post, input.contact.kind,
      input.contact.value, input.private_identifier, input.storage_location]);
  }
  async replaceImages(id, images) {
    await this.rows('DELETE FROM app.post_images WHERE post_id=$1', [id]);
    for (const [i, image] of images.entries()) await this.rows(`INSERT INTO app.post_images(post_id,position,object_key,mime_type,size_bytes)
      VALUES($1,$2,$3,$4,$5)`, [id, i + 1, image.key, image.mime, image.size]);
  }
  async finishPost(actor, id, action) { await this.rows('SELECT app.finish_post($1,$2,$3)', [actor, id, action]); }
  async postContact(actor, id) { return this.one('SELECT * FROM app.read_post_contact($1,$2)', [actor, id]); }
  async postEditDetails(actor, id) { return this.one('SELECT * FROM app.read_post_edit_details($1,$2)', [actor, id]); }
  async claimantContact(actor, id) { return this.one('SELECT * FROM app.read_claimant_contact($1,$2)', [actor, id]); }
  async claim(id) {
    return this.one(`SELECT ${claimFields},c.proof_object_key,p.owner_id,p.status AS post_status FROM app.claims c
      JOIN app.posts p USING(post_id) WHERE c.claim_id=$1`, [id]);
  }
  async listClaims(post) { return this.rows(`SELECT ${claimFields},(c.proof_object_key IS NOT NULL) AS has_evidence,
    u.full_name AS claimant_name,u.status AS claimant_status,u.is_verified AS claimant_verified
    FROM app.claims c JOIN app.users u ON u.user_id=c.claimant_id WHERE c.post_id=$1 ORDER BY c.submitted_at DESC`, [post]); }
  async myClaims(actor, page) { return this.rows(`SELECT ${claimFields} FROM app.claims c WHERE c.claimant_id=$1
    AND ($4::uuid IS NULL OR c.post_id=$4) ORDER BY c.submitted_at DESC,c.claim_id DESC LIMIT $2 OFFSET $3`, [actor, page.limit, (page.page - 1) * page.limit, page.post_id]); }
  async submitClaim(actor, post, input, proof) {
    return (await this.one('SELECT app.submit_claim($1,$2,$3,$4,$5,$6,$7) AS claim_id',
      [actor, post, input.security_answer, input.claim_message, proof?.key, proof?.mime, proof?.size])).claim_id;
  }
  async decideClaim(actor, claim, input) { await this.rows('SELECT app.decide_claim($1,$2,$3,$4)', [actor, claim, input.action, input.reason]); }
  async report(actor, post, input) { return this.one('SELECT app.report_post($1,$2,$3,$4) AS report_id', [actor, post, input.reason, input.detail_message]); }
  async queue(page) {
    return this.rows(`SELECT ${postFields.map(f => 'p.' + f).join(',')}, count(r.report_id)::int AS pending_reporters
      FROM app.posts p JOIN app.reports r USING(post_id) WHERE p.status='REPORTED' AND r.status='PENDING'
      GROUP BY p.post_id ORDER BY count(r.report_id) DESC,p.post_id LIMIT $1 OFFSET $2`, [page.limit, (page.page - 1) * page.limit]);
  }
  async reports(post) { return this.rows('SELECT report_id,reason,detail_message,status,reported_at FROM app.reports WHERE post_id=$1 ORDER BY reported_at', [post]); }
  async review(actor, post, input) { await this.rows('SELECT app.review_post($1,$2,$3,$4)', [actor, post, input.action, input.reason]); }
  async ban(actor, target, reason) { await this.rows('SELECT app.ban_user($1,$2,$3)', [actor, target, reason]); }
  async students(actor, { q, limit, page }) {
    return this.rows('SELECT * FROM app.admin_students($1,$2,$3,$4)', [actor, q, limit, (page - 1) * limit]);
  }
  async adminPostOwner(actor, postId) {
    return this.one('SELECT * FROM app.admin_post_owner($1,$2)', [actor, postId]);
  }
  async categories(all = false) {
    return this.rows(`SELECT c.category_id,c.name,c.is_active,count(p.post_id)::int AS post_count FROM app.categories c
      LEFT JOIN app.public_posts p USING(category_id) ${all ? '' : 'WHERE c.is_active'} GROUP BY c.category_id ORDER BY c.name`);
  }
  async createCategory(input) { return this.one('INSERT INTO app.categories(name,is_active) VALUES($1,$2) RETURNING category_id,name,is_active', [input.name, input.is_active]); }
  async updateCategory(id, input) { return this.one('UPDATE app.categories SET name=$2,is_active=$3 WHERE category_id=$1 RETURNING category_id,name,is_active', [id, input.name, input.is_active]); }
  async universities() { return this.rows("SELECT university_id,code,name FROM app.universities WHERE status='APPROVED' ORDER BY name"); }
  async campuses() { return this.rows("SELECT c.campus_id,c.university_id,c.name,c.address FROM app.campuses c JOIN app.universities u USING(university_id) WHERE c.is_active AND u.status='APPROVED' ORDER BY c.name"); }
  async domains() { return this.rows("SELECT d.domain,d.university_id FROM app.university_domains d JOIN app.universities u USING(university_id) WHERE u.status='APPROVED' ORDER BY d.domain"); }
  async createSchool(input) {
    const row = await this.one(`INSERT INTO private.school_requests(university_name,email_domain,contact_name,contact_email,notes)
      VALUES($1,$2,$3,$4,$5) RETURNING request_id,status`, [input.university_name, input.email_domain, input.contact_name, input.contact_email, input.notes]);
    for (const c of input.campuses) await this.rows('INSERT INTO private.school_request_campuses(request_id,name,address) VALUES($1,$2,$3)', [row.request_id, c.name, c.address]);
    return row;
  }
  async schoolRequests(page) { return this.rows('SELECT * FROM private.school_requests ORDER BY created_at DESC,request_id DESC LIMIT $1 OFFSET $2', [page.limit, (page.page - 1) * page.limit]); }
  async school(id, lock = false) { return this.one('SELECT * FROM private.school_requests WHERE request_id=$1' + (lock ? ' FOR UPDATE' : ''), [id]); }
  async schoolCampuses(id) { return this.rows('SELECT name,address FROM private.school_request_campuses WHERE request_id=$1 ORDER BY name', [id]); }
  async decideSchool(actor, request, input) {
    let universityId = null;
    if (input.action === 'APPROVE') {
      const university = await this.one('INSERT INTO app.universities(code,name) VALUES($1,$2) RETURNING university_id', [input.code, request.university_name]);
      universityId = university.university_id;
      await this.rows('INSERT INTO app.university_domains(domain,university_id) VALUES($1,$2)', [request.email_domain, universityId]);
      for (const c of await this.schoolCampuses(request.request_id)) await this.rows('INSERT INTO app.campuses(university_id,name,address) VALUES($1,$2,$3)', [universityId, c.name, c.address]);
    }
    await this.rows(`UPDATE private.school_requests SET status=$2,reviewer_id=$3,university_id=$4,
      rejection_reason=$5,reviewed_at=clock_timestamp() WHERE request_id=$1`,
    [request.request_id, input.action === 'APPROVE' ? 'APPROVED' : 'REJECTED', actor, universityId, input.action === 'REJECT' ? input.reason : null]);
    return this.one("INSERT INTO app.integration_tasks(kind,request_id) VALUES('SCHOOL_DECISION_EMAIL',$1) RETURNING task_id", [request.request_id]);
  }
  async cleanupTask(bucket, key) {
    await this.rows("INSERT INTO app.integration_tasks(kind,object_key) VALUES('DELETE_OBJECT',$1)", [bucket + '/' + key]);
  }
  async tasks(page) { return this.rows("SELECT task_id,kind,status,attempt_count,last_error_code,next_attempt_at FROM app.integration_tasks WHERE status<>'DONE' ORDER BY created_at LIMIT $1 OFFSET $2", [page.limit, (page.page - 1) * page.limit]); }
  async nextTask(id) { return this.one(`UPDATE app.integration_tasks SET lease_token=gen_random_uuid(),lease_until=clock_timestamp()+interval '1 minute'
    WHERE task_id=$1 AND status<>'DONE' AND next_attempt_at<=clock_timestamp()
      AND (lease_until IS NULL OR lease_until<clock_timestamp()) RETURNING *`, [id]); }
  async taskResult(id, lease, success) { await this.rows(`UPDATE app.integration_tasks SET status=$3,attempt_count=attempt_count+1,
    last_error_code=$4,next_attempt_at=clock_timestamp()+interval '1 minute',lease_until=NULL,lease_token=NULL
    WHERE task_id=$1 AND lease_token=$2`, [id, lease, success ? 'DONE' : 'FAILED', success ? null : 'PROVIDER_UNAVAILABLE']); }
  async cancellationNotices(actor) {
    return this.rows(`SELECT n.notification_id,n.post_id,n.claim_id,c.decision_reason
      FROM app.notifications n JOIN app.claims c ON c.claim_id=n.claim_id
      WHERE n.recipient_id=$1 AND n.read_at IS NULL AND n.message_code='CLAIM_CANCELLED'
        AND c.decision_reason IN ('OWNER_BANNED','CLAIMANT_BANNED')
      ORDER BY n.created_at DESC,n.notification_id DESC LIMIT 20`, [actor]);
  }
  async notifications(actor, page) { return this.rows(`SELECT notification_id,post_id,claim_id,event_type,message_code,read_at,created_at
    FROM app.notifications WHERE recipient_id=$1 ORDER BY created_at DESC,notification_id DESC LIMIT $2 OFFSET $3`, [actor, page.limit, (page.page - 1) * page.limit]); }
  async readNotification(actor, id) { return this.one('UPDATE app.notifications SET read_at=coalesce(read_at,clock_timestamp()) WHERE recipient_id=$1 AND notification_id=$2 RETURNING notification_id,read_at', [actor, id]); }
  async unreadNotifications(actor) { return this.one('SELECT count(*)::int AS unread_count FROM app.notifications WHERE recipient_id=$1 AND read_at IS NULL', [actor]); }
}
