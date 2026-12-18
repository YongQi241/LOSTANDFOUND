import { actorRequired, id, pageInput, validateClaim, claimDecision, claimAcceptance } from './validation.js';
import { ensure, missing } from '../shared/errors.js';

export function claimDto(claim) {
  const fields = ['claim_id', 'post_id', 'claimant_id', 'security_answer', 'claim_message', 'status', 'decision_reason', 'submitted_at', 'decided_at'];
  return Object.fromEntries(fields.map(key => [key, claim[key]]));
}
export class ClaimService {
  constructor(db, media) { Object.assign(this, { db, media }); }
  async submit(actor, postId, raw, files = []) {
    id.parse(postId);
    const post = await this.db.publicQuery(r => r.publicPost(postId));
    missing(post);
    ensure(post.status === 'ACTIVE', 409, 'POST_NOT_ACTIVE');
    const input = validateClaim(post.post_type, raw, files);
    const proof = await this.media.upload('claim-evidence', actor.user_id, files);
    try {
      return await this.db.transaction('api', async r => {
        actorRequired(await r.actor(actor.user_id));
        const claimId = await r.submitClaim(actor.user_id, postId, input, proof[0]);
        return claimDto(await r.claim(claimId));
      });
    } catch (error) { await this.media.cleanup('claim-evidence', proof); throw error; }
  }
  async list(actor, postId) {
    id.parse(postId);
    return this.db.transaction('api', async r => {
      actorRequired(await r.actor(actor.user_id));
      const post = missing(await r.post(postId));
      ensure(post.owner_id === actor.user_id, 403, 'OWNER_REQUIRED');
      return r.listClaims(postId);
    }, { readOnly: true });
  }
  mine(actor, raw) {
    const page = pageInput.extend({ post_id: id.optional() }).strict().parse(raw);
    return this.db.transaction('api', async r => { actorRequired(await r.actor(actor.user_id)); return r.myClaims(actor.user_id, page); }, { readOnly: true });
  }
  async decide(actor, claimId, raw) {
    return this.#applyDecision(actor, claimId, claimDecision.parse(raw));
  }
  async accept(actor, claimId, raw = {}) {
    return this.#applyDecision(actor, claimId, claimAcceptance.parse(raw));
  }
  async #applyDecision(actor, claimId, input) {
    id.parse(claimId);
    return this.db.transaction('api', async r => {
      actorRequired(await r.actor(actor.user_id));
      await r.decideClaim(actor.user_id, claimId, input);
      return claimDto(await r.claim(claimId));
    });
  }
  async evidence(actor, claimId) {
    id.parse(claimId);
    const key = await this.db.transaction('api', async r => {
      actorRequired(await r.actor(actor.user_id));
      const claim = missing(await r.claim(claimId));
      ensure([claim.claimant_id, claim.owner_id].includes(actor.user_id), 403, 'CLAIM_PARTY_REQUIRED');
      return missing(claim.proof_object_key);
    }, { readOnly: true });
    return this.media.signedUrl('claim-evidence', key);
  }
}
