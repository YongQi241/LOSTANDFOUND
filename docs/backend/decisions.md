# PA5 implementation decisions

Owner: Developer (`ngia280206`), issue #76; 2026-12-09.

1. **Baseline:** no existing application was present. Use JavaScript ESM, Express 5,
   Node 24, PostgreSQL, Supabase Auth/Storage and Jest/Supertest. Routes/controllers
   translate HTTP, services validate/orchestrate, repositories use parameterized
   SQL and shared transactions, adapters isolate external providers. This maps
   CMP-01 Auth, CMP-02 Posts, CMP-03 Search, CMP-04 Claims, CMP-05 Contact,
   CMP-06 Moderation, CMP-07 Catalogue and selected CMP-08 Notifications (FR-09).
   CMP-09 OCR is excluded. HTTP middleware, data access and external adapters
   map to shared CMP-10, CMP-11 and CMP-12; retry orchestration supports CMP-12.
2. **Frozen design:** migrations 001/002 are copies of PA3 schema/rules; PA3 files
   remain unchanged. Migration 003 applies the BA handoff: LOST 0–5 / FOUND 1–5
   images, protected contact only after accepted Claim for both eligible parties,
   no Admin bypass. It also checks changed campus/category IDs and grants DELETE
   only on image metadata for full gallery replacement. Other entities use soft
   closure/append-only history. Migration 004 adds task lease fields; 005 synchronizes
   confirmation/email changes from trusted Auth into profile eligibility.
3. **Contact access and editing (#91 TC-02).** BA rule 3 still governs sharing
   between parties through the two Claim-related contact endpoints. UC-06
   requires the owner to edit saved values. A separate, uncached read on
   `/me/posts/:id/edit-details` restricts form values to the eligible owner of
   an ACTIVE post. Migration 006 checks ownership and status inside the database.
   Contact reads run in one read-only REPEATABLE READ transaction and use fixed
   search-path SECURITY DEFINER routines. Both ordinary post/claim DTOs omit
   contact values, proof keys, private identifiers and storage locations.
4. **Identities:** independent API, Auth and catalogue PostgreSQL logins inherit
   NOLOGIN permission groups; the migration owner is never a runtime fallback.
   Startup refuses elevated identities. Actor UUID/role comes from verified
   tokens and current database profile, never request JSON. Requests also check
   tracked sessions so local logout and bans take effect immediately.
5. **Authentication:** Supabase `getUser(token)` delegates JWT verification to Auth
   before reading session claims; no unverified JWT is accepted as identity.
   `SUPABASE_JWKS_URL` is retained as reference, not a second verification path.
   Login/registration serialize each account using row/advisory locks across the
   bounded Auth call to keep concurrent failure counts/registrations consistent.
   Registration uses server-only Auth admin creation with `email_confirm:false`,
   commits the unverified profile, then requests the signup confirmation email.
   SMTP failure retains that account and returns `email_status:FAILED` for resend.
   This is the explicit exception to avoiding network calls in DB transactions;
   Storage/mail operations remain outside business write transactions. Auth UUIDs
   survive profile-write failures and have an operator recovery command.
6. **Images:** verify actual byte size/signature and decode/re-encode JPG/PNG with
   Sharp; strip metadata and reject undecodable/overlarge images. Both buckets
   are private, including public-post images: API-authorized URLs expire after
   60 seconds, limiting access after a post is hidden. Existing signed URLs can
   remain valid until expiry. New uploads are compensated on DB failure; old
   gallery cleanup is queued in the committing transaction. If both provider
   cleanup and DB task persistence are unavailable, operator recovery is needed.
7. **Dates/search:** `start_date`, `end_date` are ISO calendar dates in ICT, both
   inclusive, converted to `[start midnight, day-after-end midnight)` in UTC;
   filter `incident_at`. Keyword uses PostgreSQL `simple` full-text search with
   parameterized filters and stable descending creation/UUID ordering, max 20/page.
8. **Email/retries:** Supabase manages verification mail/expiry. App Brevo SMTP
   sends school-decision emails after commit; failure returns a failed task,
   preserves the approved/rejected result and permits explicit retry. Ban commits
   local revocation and queues provider ban; middleware enforces it immediately.
   No unban operation is added. Tasks use leases and at-least-once delivery.
9. **Selected scope:** the Developer/user confirmed FR-09 for PA5 on 2026-12-09.
   Notifications are enabled by default (`ENABLE_NOTIFICATIONS=true`), including
   recipient-scoped inbox, unread count and idempotent mark-read endpoints.
   Claim/post events commit atomically with their business transitions. The
   explicit `false` override is retained for operational rollback. This replaces
   the initial pending-selection decision; [scope record](fr09-decision.md).
   FR-10/11 remain outside scope.
10. **Evidence limits:** isolated SQL/API tests use real PostgreSQL/migrations
    with controlled Auth/Storage/mail adapters. Live read-only checks separately
    verify supplied Supabase credentials and runtime privilege boundaries. These
    do not substitute for an inbox-based verification test, browser/acceptance
    testing, Designer review or deployment evidence owned by other members.
11. **HTTP contract choices:** `GET /auth/me` groups the current-user endpoint
    with Auth. Post/category editing uses full `PUT` payloads rather than partial
    `PATCH`. The post gallery and private input are replaced together.
    Claim/moderation choices share `/decision` endpoints with action enums, rather
    than separate accept/reject/keep/remove routes. `/admin/moderation` names the
    queue and `/ban` names permanent account locking. These explicit differences
    from PA3's proposed route names are documented for frontend/test integration;
    the underlying use cases and permission/state rules remain the same.
12. **Test dependencies:** npm overrides pin patched `glob`/`minimatch` releases
    used by Jest's transitive tooling. Build, lint and both suites are rerun after
    this change. Runtime dependencies and the full lockfile audit report zero
    vulnerabilities at the recorded verification date.

References: accepted ADRs in `docs/design/adr/`, BA handoff in
`docs/test/PA4-BA-functional-rules-handoff.md`,
[Supabase getUser](https://supabase.com/docs/reference/javascript/auth-getuser),
[Supabase signUp](https://supabase.com/docs/reference/javascript/auth-signup),
[Storage upload](https://supabase.com/docs/reference/javascript/storage-from-upload).
