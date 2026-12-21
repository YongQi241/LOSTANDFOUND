# Backend handoff for Designer and Tester

Issue #76 · Developer: `ngia280206` · 2026-12-09.
Base URL: `http://localhost:3000`. Routes have no `/api` prefix.
This is a repository handoff; frontend/acceptance execution is owned by the
Designer/Tester and is not marked done by this backend implementation.

## Transport and authentication

- Send JSON (`Content-Type: application/json`) except image requests.
- Success: `{ "data": ... }`; failures: `{ "error": { "code": "...", "message": "...", "request_id": "..." } }`.
- Protected routes require `Authorization: Bearer <access_token>`. No cookies.
  Read role via `/auth/me`; browser never calls Supabase Auth or Data API directly.
- IDs are UUIDs. Input uses snake_case, enum values uppercase. Unknown business
  fields (including `owner_id`, `actor_id`, `role`, `status`) are rejected.
- Lists use `page=1&limit=20` (limit 1–20). An empty array is a normal result.
- Errors: 400 malformed JSON, 401 missing/invalid/revoked session, 403 account/
  role/ownership/relationship denied, 404 absent/hidden object, 409 duplicate or
  state conflict, 413 payload/file too large, 422 validation/business rule,
  429 rate limit/temporary login lock, 502 unavailable provider.
- Private/token/signed-image responses use `Cache-Control: no-store`.

## Stable routes

| Method and path | Access | Input / result |
| --- | --- | --- |
| `GET /health`, `GET /ready` | Guest | Process / DB readiness |
| `POST /auth/register` | Guest; rate limited | `{email,password,confirm_password,full_name}` → `{user_id,verification_required,email_status}`; failed email retains unverified account |
| `POST /auth/login` | Guest; rate limited | `{email,password}` → access/refresh tokens, expiry, token type |
| `POST /auth/refresh` | Guest; rate limited | `{refresh_token}` → rotated session tokens; revoked/untracked sessions rejected |
| `GET /auth/confirm` | Guest; rate limited | `?token_hash=...` verifies signup token; JSON confirmation |
| `POST /auth/confirm` | Guest; rate limited | `{token_hash}` equivalent |
| `POST /auth/resend` | Guest; rate limited | `{email}`; same generic success message for ineligible/absent users |
| `GET /auth/me` | Verified active user | Own ID, name, role, status, verification and `notifications_enabled` |
| `POST /auth/logout` | Verified active user | Current token's session only; local revocation is immediate |
| `GET /posts` | Guest | Public search results include `cover_image` with `image_id`, `url` and `expires_at` for the first image (60 seconds), or `null` when absent or unavailable. No contact details. |
| `GET /posts/:id` | Guest | Public ACTIVE/RESOLVED detail and short-lived image URLs |
| `POST /posts` | Verified active user | Post payload + optional images → ACTIVE post DTO |
| `PUT /posts/:id` | Owner; ACTIVE only | Full replacement of content, private input and gallery; type immutable |
| `PATCH /posts/:id` | Owner of an ACTIVE post | JSON `{"title":"New title"}` updates only the title. Requires 1–200 characters after trimming. Other fields are rejected. |
| `POST /posts/:id/resolve` | Owner; ACTIVE only | Self-resolve; reject pending claims; does not open contact |
| `DELETE /posts/:id` | Owner; ACTIVE only | Soft-close; cancel pending claims |
| `GET /me/posts`, `GET /me/posts/:id` | Owner | Own history including REPORTED/CLOSED; no contact |
| `GET /me/posts/:id/edit-details` | Verified, active owner of an ACTIVE post | Private form fields only. Returns `contact_kind`, `contact_value`, `private_identifier` and `storage_location` with `Cache-Control: no-store`. |
| `POST /posts/:id/claims` | Verified active non-owner | Claim input and optional evidence → PENDING |
| `GET /posts/:id/claims` | Owner | Claim review list including answer/message and safe claimant name/status/verification; no email/contact/proof keys |
| `GET /me/claims` | Verified active user | Own claims; optional `post_id` UUID filter, still scoped to current claimant |
| `POST /claims/:id/decision` | Owner; ACTIVE post/PENDING claim | `{action:"ACCEPT"\|"REJECT",reason?}` |
| `POST /claims/:id/accept` | Owner of the ACTIVE post with a PENDING claim | Accepts the claim through the same transaction as `/decision`. The body may be empty or include an optional `reason`. If provided, `action` must be `ACCEPT`. |
| `GET /claims/:id/evidence` | Owner or that claimant | 60-second signed evidence URL, or 404 if none |
| `GET /posts/:id/contact` | Eligible owner/accepted claimant only | `{contact_kind,contact_value}` after accepted Claim; no Admin bypass |
| `GET /claims/:id/contact` | Eligible post owner only | Accepted claimant's verified school email |
| `POST /posts/:id/reports` | Verified active non-owner | `{reason,detail_message?}` → report ID; one report per user/post |
| `GET /admin/moderation`, `GET /admin/moderation/:id` | Admin | REPORTED queue and case details. The case includes report reasons and the same owner fields as `/admin/posts/:id/owner`. |
| `GET /admin/queue` | Admin | Same REPORTED list, pagination and `pending_reporters` counts as `GET /admin/moderation`. |
| `GET /admin/posts/:id/owner` | Admin | Owner ID, full name, full school email, role, status and verification for a public or REPORTED post. The private post contact stays protected under BR-02. |
| `POST /admin/moderation/:id/decision` | Admin | `{action:"KEEP"\|"REMOVE",reason?}`; REMOVE requires reason |
| `GET /admin/users` | Admin | Student accounts with school email, student ID, verification, status and temporary login lock. Search by name, email, student ID or exact user UUID with `q`. Supports `page` and `limit`. |
| `POST /admin/users/:id/ban` | Admin | Requires `{reason}` and a student ID in the path (user UUID). Revokes sessions, hides posts and cancels pending claims in both directions. Preserves history and completed decisions. A report is optional. |
| `GET /categories`, `GET /universities`, `GET /campuses`, `GET /school-domains` | Guest | Active categories/campuses and approved universities/exact domains |
| `GET /admin/categories` | Admin | All categories including hidden and public post counts |
| `POST /admin/categories`, `PUT /admin/categories/:id` | Admin | `{name,is_active?}`; case-insensitive unique name |
| `POST /school-requests` | Guest; rate limited | School request → `{request_id,status:"PENDING"}` |
| `GET /admin/school-requests`, `GET /admin/school-requests/:id` | Admin | Requests and campus detail (contains authorized representative PII) |
| `POST /admin/school-requests/:id/decision` | Admin | `{action:"APPROVE",code}` or `{action:"REJECT",reason}` → result/email status/task ID |
| `GET /admin/integration-tasks` | Admin | Due/failed cleanup, ban and school-mail tasks; sanitized errors |
| `POST /admin/integration-tasks/:id/retry` | Admin | Explicit retry; lease + one-minute failure backoff |
| `GET /notifications` | Current recipient | FR-09 inbox, newest first, `page`/`limit`; enabled by default |
| `GET /notifications/claim-cancellations` | Current recipient | Latest 20 unread ban-related cancellations with notification, post and claim IDs and `decision_reason` |
| `GET /notifications/unread-count` | Current recipient | `{unread_count}` across the recipient's entire inbox |
| `PATCH /notifications/:id/read` | Current recipient | `{notification_id,read_at}`; repeated reads preserve the original timestamp |

## Post input and images

```json
{
  "post_type": "LOST",
  "title": "Lost wallet",
  "description": "Synthetic public description",
  "location_detail": "Library",
  "incident_at": "2026-11-10T00:30:00+07:00",
  "campus_id": "10000000-0000-4000-8000-000000000002",
  "category_id": "10000000-0000-4000-8000-000000000003",
  "contact": {"kind": "PHONE", "value": "0901234567"},
  "private_identifier": "Synthetic private detail"
}
```

FOUND requires `verification_question`, forbids reward/private_identifier and
uses optional private `storage_location`. LOST may have `reward_amount >= 0`,
forbids verification_question/storage_location. Contact is a 10-digit phone or
valid email, required for both. `incident_at` must not be in the future.

For images, submit multipart with **one `payload` field containing the JSON
string** and repeated **`images`** file fields. LOST allows 0–5, FOUND 1–5 files.
JPEG/PNG only, at most **5,242,880 bytes** each. MIME labels/file extensions alone
are not trusted. A JSON request is also supported when no images are submitted.
PUT replaces all images, so the editor must resend the desired gallery and
private input. Post type/owner cannot change. A FOUND question cannot change
while a Claim is PENDING. Fetch the owner's saved fields from the edit-details
endpoint before saving. If the read fails, retry it before submitting a replacement.
Apply migration `006-owner-edit-details.sql` before deploying the API and frontend.

## Search/date examples (TC-DEV-07)

`GET /posts?q=wallet&post_type=LOST&campus_id=<uuid>&category_id=<uuid>&university_id=<uuid>&start_date=2026-11-10&end_date=2026-11-10`

Each filter is optional and filters combine with AND. Keyword uses PostgreSQL
simple full-text matching. Date input is `YYYY-MM-DD` in **Asia/Ho_Chi_Minh**,
both selected dates inclusive; comparisons use **incident_at**, not creation.
The example becomes `[2026-11-09T17:00:00Z,2026-11-10T17:00:00Z)`.
10/11 00:30 ICT and 23:59 ICT are included; 11/11 00:00 ICT is excluded, even
when the post was created later. Reversed/invalid dates return 422.

### Search performance

On each backend process, overlapping `GET /posts` requests with the same
validated filters and page share one database query. The next request after
that query finishes reads PostgreSQL again. Committing a write also prevents
new callers from joining an older read on that process.

The server reuses up to 512 signed cover links, each only for an image key in
the current public result and with more than 30 seconds of validity remaining.
Responses still use `Cache-Control: no-store`. Post details and private Claim
evidence bypass this preview cache.

`API_DB_POOL_MAX` defaults to 8 connections per process. Auth and catalog
each allow up to 4 more. Account for all replicas and other clients when
choosing a limit for a particular database. Changes take effect at restart.

## Claims, reports and school requests

- FOUND claims require a non-empty answer, e.g. `{ "security_answer": "Blue lining" }`.
  One optional proof image may accompany the answer.
- LOST claim: `{ "claim_message": "At library reception" }` or a proof image.
- Both types support multipart `payload` JSON plus one **`evidence`** file field.
  The owner's Claim list exposes `has_evidence` so the UI only offers to open
  an attached image. Signed URLs are issued on demand. Proof is never
  public. Duplicate PENDING claim returns 409. ACCEPT resolves the post and rejects
  other pending claims atomically. Repeating a settled decision returns 409.
- Report reasons: `SPAM`, `FALSE_INFO`, `INAPPROPRIATE`, `OTHER` (detail required).
  Third distinct pending reporter hides the post. Duplicate report returns 409,
  including after moderation; handled reports do not count toward a new threshold.
- School request JSON:

```json
{
  "university_name": "Synthetic University",
  "email_domain": "synthetic.edu.vn",
  "contact_name": "Synthetic representative",
  "contact_email": "representative@example.com",
  "campuses": [{"name": "Main", "address": "Synthetic address"}],
  "notes": "Development fixture only"
}
```

Use the domain without `@`; registration checks an exact approved-domain match.
Approval requires a unique uppercase `code`, creates the university/domain/campuses
in one commit, then attempts mail. A send failure yields `email_status:"FAILED"`
and a retry task; the decision remains committed. No representative PII is public.
The deployed backend can send these emails using Brevo HTTPS when
`MAIL_TRANSPORT=brevo`. Supabase Auth verification email has its own settings.

## Test fixtures and coordination

`npm run db:seed` creates HCMUS's two initial BA example domains, a synthetic
development campus and five categories. No default account/password is created.
Use `/categories` and `/campuses` IDs for the form. Create real dev accounts using
your team's controlled school inboxes after SMTP is configured.

Automated fixtures (`tests/helpers/database.js`) create owner, claimant, second
claimant, three reporters, admin, unverified and banned identities inside an
isolated test DB. They generate small PNGs and model SMTP failure. Integration
tests trace to TC-DEV-04/05/07/09/13/14/15; concurrency tests require PostgreSQL.
Tests **do not** seed confirmed accounts in your live Supabase project.

Designer: implement forms/error states against the stable routes above; choose
frontend folder structure independently. Tester: use the same payloads, boundary
values and account roles, then run real-inbox Auth, real Storage, browser and
acceptance checks. Frontend/acceptance evidence remains a team handoff item.
FR-09 has been selected by the Developer/user and is enabled by default; see
[FR-09 scope decision](fr09-decision.md).

## FR-09 notifications (selected)

The API returns only the authenticated recipient's notifications. A caller cannot
select another recipient, and Admin has no inbox/read bypass. Unauthorized or
missing notification IDs return 404 when marking read. Private responses use
`Cache-Control: no-store`. Lists support the standard `page`/`limit`; unread count
covers all pages. Marking a notification read does not delete it.

```json
{
  "data": [{
    "notification_id": "20000000-0000-4000-8000-000000000001",
    "post_id": "20000000-0000-4000-8000-000000000002",
    "claim_id": "20000000-0000-4000-8000-000000000003",
    "event_type": "CLAIM_RECEIVED",
    "message_code": "CLAIM_RECEIVED",
    "read_at": null,
    "created_at": "2026-12-09T00:00:00Z"
  }]
}
```

| Trigger | Recipient | Message code |
| --- | --- | --- |
| New pending Claim | Post owner | `CLAIM_RECEIVED` |
| ACCEPT | Accepted claimant | `CLAIM_ACCEPTED` |
| REJECT or auto-reject after another acceptance/self-resolve | Affected claimant | `CLAIM_REJECTED` |
| Pending Claim cancelled by post deletion/removal or owner ban | Affected claimant | `CLAIM_CANCELLED` |
| Pending Claim cancelled by claimant ban | Post owner | `CLAIM_CANCELLED` |
| Third distinct pending reporter | Post owner | `POST_REPORTED` |
| Admin KEEP / REMOVE | Post owner | `POST_KEPT` / `POST_REMOVED` |

Use `message_code` for localized text and `post_id`/`claim_id` for navigation;
no phone/email, answers, proof keys or arbitrary message body are included.
Owners can use `/me/posts/:id` for hidden/closed history. Notifications and the
business mutation commit together; rejected/rolled-back operations produce no
extra event. UI can fetch the list/count and mark read when opening an item;
WebSockets/push/email notifications are not part of this implementation.
Banned users receive 403 from protected APIs; stored `ACCOUNT_BANNED` audit events
do not bypass that account restriction. `ENABLE_NOTIFICATIONS=false` remains
an explicit operational rollback switch, not a pending scope decision.
