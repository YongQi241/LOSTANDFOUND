import { z } from 'zod';
import { ensure } from '../shared/errors.js';

export const id = z.uuid();
const text = max => z.string().trim().min(1).max(max);
const optionalText = max => text(max).nullable().optional();
export const email = z.email().max(254).transform(s => s.toLowerCase());
export const domain = z.string().trim().toLowerCase().regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+edu\.vn$/).max(253);
export const registerInput = z.object({
  email, password: z.string().min(8).max(128), confirm_password: z.string(), full_name: text(150),
}).strict().refine(x => x.password === x.confirm_password, { message: 'Passwords must match' });
export const loginInput = z.object({ email, password: z.string().min(1).max(128) }).strict();
export const pageInput = z.object({ page: z.coerce.number().int().min(1).max(10000).default(1), limit: z.coerce.number().int().min(1).max(20).default(20) });
export const studentSearch = pageInput.extend({ q: z.string().trim().max(254).default('') }).strict();
export const contactInput = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('PHONE'), value: z.string().regex(/^\d{10}$/) }).strict(),
  z.object({ kind: z.literal('EMAIL'), value: email }).strict(),
]);
export const postInput = z.object({
  post_type: z.enum(['LOST', 'FOUND']), title: text(200), description: optionalText(10000),
  location_detail: optionalText(1000), incident_at: z.iso.datetime({ offset: true }),
  campus_id: id, category_id: id, verification_question: optionalText(1000),
  reward_amount: z.number().min(0).max(9999999999.99).nullable().optional(),
  contact: contactInput, private_identifier: optionalText(2000), storage_location: optionalText(2000),
}).strict();
export const postTitleInput = postInput.pick({ title: true });
export function validatePost(raw, files = [], now = Date.now()) {
  const input = postInput.parse(raw);
  ensure(Date.parse(input.incident_at) <= now, 422, 'FUTURE_INCIDENT');
  ensure(files.length <= 5 && (input.post_type === 'LOST' || files.length >= 1), 422, 'IMAGE_COUNT');
  if (input.post_type === 'FOUND') {
    ensure(input.verification_question && input.reward_amount == null && !input.private_identifier, 422, 'FOUND_FIELDS');
  } else ensure(!input.verification_question && !input.storage_location, 422, 'LOST_FIELDS');
  return input;
}
export const claimInput = z.object({ security_answer: optionalText(2000), claim_message: optionalText(3000) }).strict();
export function validateClaim(type, raw, files = []) {
  const input = claimInput.parse(raw);
  ensure(files.length <= 1, 422, 'PROOF_COUNT');
  ensure(type === 'FOUND' ? input.security_answer : input.claim_message || files.length === 1, 422, 'CLAIM_EVIDENCE_REQUIRED');
  return input;
}
export const claimDecision = z.object({ action: z.enum(['ACCEPT', 'REJECT']), reason: optionalText(2000) }).strict();
export const claimAcceptance = claimDecision.extend({ action: z.literal('ACCEPT').default('ACCEPT') });
export const reportInput = z.object({ reason: z.enum(['SPAM', 'FALSE_INFO', 'INAPPROPRIATE', 'OTHER']), detail_message: optionalText(2000) }).strict()
  .refine(x => x.reason !== 'OTHER' || x.detail_message, { message: 'OTHER requires detail_message' });
export const reviewInput = z.object({ action: z.enum(['KEEP', 'REMOVE']), reason: optionalText(2000) }).strict()
  .refine(x => x.action !== 'REMOVE' || x.reason, { message: 'REMOVE requires reason' });
export const reasonInput = z.object({ reason: text(2000) }).strict();
export const categoryInput = z.object({ name: text(100), is_active: z.boolean().default(true) }).strict();
export const schoolInput = z.object({
  university_name: text(200), email_domain: domain, contact_name: text(150), contact_email: email,
  notes: optionalText(3000), campuses: z.array(z.object({ name: text(150), address: text(1000) }).strict()).min(1).max(20),
}).strict().refine(x => new Set(x.campuses.map(c => c.name.toLowerCase())).size === x.campuses.length, { message: 'Duplicate campuses' });
export const schoolDecision = z.object({ action: z.enum(['APPROVE', 'REJECT']), code: z.string().regex(/^[A-Z0-9_-]{1,30}$/).optional(), reason: optionalText(2000) }).strict()
  .refine(x => x.action === 'APPROVE' ? x.code : x.reason, { message: 'APPROVE requires code; REJECT requires reason' });

const day = z.iso.date();
export function dateRange(start, end) {
  if (start) day.parse(start);
  if (end) day.parse(end);
  ensure(!start || !end || start <= end, 422, 'REVERSED_DATE_RANGE');
  const from = start ? new Date(start + 'T00:00:00+07:00').toISOString() : null;
  const until = end ? new Date(Date.parse(end + 'T00:00:00+07:00') + 86400000).toISOString() : null;
  return { from, until };
}
export function searchInput(raw) {
  const input = pageInput.extend({
    q: z.string().trim().max(200).optional(), post_type: z.enum(['LOST', 'FOUND']).optional(),
    campus_id: id.optional(), category_id: id.optional(), university_id: id.optional(),
    start_date: day.optional(), end_date: day.optional(),
  }).strict().parse(raw);
  return { ...input, ...dateRange(input.start_date, input.end_date) };
}
export function actorRequired(actor, admin = false) {
  ensure(actor && actor.status === 'ACTIVE' && actor.is_verified, 403, 'ACCOUNT_INELIGIBLE');
  if (admin) ensure(actor.role === 'ADMIN', 403, 'ADMIN_REQUIRED');
  return actor;
}
