# PA4 Business Rules Handoff (Draft)

Audience: Developer and Tester
Owner: Woawynk (Business Analyst)
Status: Ready for review; PA4 image minimum set to 1 per BA decision.

## Rules to use in implementation and test design

1. **School email and account access (FR-01, FR-02; BR-01).** Use an
   extensible allowlist of exact `.edu.vn` domains associated with approved
   universities. PA2 UC-01 supports any `.edu.vn` domain belonging to a school
   already in the system; UC-13 adds its domains after Admin approval. The
   `@student.hcmus.edu.vn` and `@clc.fitus.edu.vn` examples in AC-F01-01/02
   are initial supported domains, not the permanent full list. Reject a
   domain not yet approved (including while a request is pending) and reject
   duplicate registrations. A user must verify the account before creating
   posts or submitting Claims. Do not accept every arbitrary `.edu.vn` domain.
2. **Post publication and images (FR-03; UC-05; PA3 Section 8 changes 1, 3,
   5).** A valid post is published immediately as `ACTIVE`; there is no
   pre-moderation. Contact details are required, using a valid 10-digit phone
   number or email. PA2 UC-05 and PA3 SCR-06 allow no image while PA3 design
   says 1--5. Per the BA decision for PA4, a **Found** post (person found an
   item and is looking for its owner) requires 1--5 JPG/PNG images. A **Lost**
   post (person lost an item and is looking for it) may have 0--5 images.
   Images are limited to 5 MB each. Update the acceptance criteria and
   validation to match before acceptance testing.
3. **Claims and contact (FR-05, FR-06; BR-02, BR-04; UC-07/08; PA3 Section
   4.5).** For a Found post, the Claimant answers the owner's verification
   question. For a Lost post, the Claimant supplies a location description or
   an item image (at least one). The owner decides based on the submitted
   evidence. Only the owner may decide a pending Claim, only while the post is
   `ACTIVE` and the Claimant is eligible. Acceptance sets Claim `ACCEPTED`,
   Post `RESOLVED`, and other pending Claims `REJECTED`; rejection leaves the
   post `ACTIVE`. Protected contact is available only to both eligible parties
   of an accepted Claim; no default Admin access.
4. **Reports and moderation (FR-07; BR-03; UC-09/10; PA3 Section 8 change 2
   and Section 4.5).** Count distinct reporters; a duplicate report does not
   increase the count. The third distinct report changes the Post to
   `REPORTED`, hides it from public search, and adds it to the Admin queue.
   Admin `KEEP` restores the previous `ACTIVE`/`RESOLVED` state. `REMOVE`
   requires a reason, closes/hides the Post, and cancels pending Claims.
   Admin-only actions require an Admin role; a reason is required for removal
   and account locking.

5. **Date filter (BA/P4-02; FR-04; UC-03; AC-F03-04).** Apply the date
   range through the existing post search endpoint `GET /posts`, filtering on
   `incident_at` (when the item was lost/found), not `created_at` (when the
   post was created). Interpret selected dates in `Asia/Ho_Chi_Minh`; both
   start and end dates are inclusive calendar dates. Convert them to the
   half-open instant interval `[start date 00:00 ICT, day after end date
   00:00 ICT)` for comparison with UTC `timestamptz` values. For a 10/11–10/11
   filter, a post created on 12/11 for an event on 10/11 is included; 10/11
   23:59 ICT is included; 11/11 00:00 ICT is excluded. Likewise, 10/11
   00:30 ICT (09/11 17:30 UTC) belongs to 10/11. Reject a range whose start
   date is after its end date with a clear validation error. Dev owns the
   query parameter names/serialization; mirror these expected results in
   `TC-DEV-07` if that developer case is in their test set, and in BA case
   `TC-F03`.

## Scope

- FR-01--FR-08: functional test coverage is mandatory.
- FR-09: conditional only if the group commits to in-app notifications in
  PA5; if included, test recipient and triggering Claim/status event.
- FR-10 OCR and FR-11 AI matching: outside mandatory scope unless approved
  for PA5 with acceptance criteria.

## Source references

- PA2: Sections 5.1, 5.3, 5.4 and UC-01/02/05/07/08/09/10.
- PA3: Section 8 changes 1--5; Section 4.5 state machines; SCR-06.
- PA4 draft: Sections 2.1, 3.2, 4.1--4.2 and 5.
- PA4 source deliverables commit: `82a888f` on `pa4/functional-test-design`.
