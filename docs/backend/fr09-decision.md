# FR-09 selected for PA5

Decision date: 2026-12-09 (Asia/Ho_Chi_Minh).
Confirmed by the Developer/user in this conversation: “có sử dụng, code luôn đi”.
This supersedes the initial pending-selection setting in issue #76's backend handoff.
FR-09 retains its PA2 Should-have priority and is now included in the chosen PA5 scope.

Backend implementation:

- Enable notifications by default in config/routes and the environment template;
  the local `.env` is also enabled without changing other configuration.
- `GET /notifications`: paginated, newest-first inbox for the current recipient.
- `GET /notifications/unread-count`: total unread count for that recipient.
- `PATCH /notifications/:id/read`: recipient-only, idempotent read timestamp.
- Claim creation/decisions/cancellation and post reports/moderation create the
  existing PA3 message/event codes in the same transaction as their state change.
- No Admin bypass, contact values, Claim answers or evidence keys in inbox DTOs.
  Failed/duplicate/rolled-back operations must not create extra notifications.
- The existing notification table, indexes and SQL routines already support
  these operations; no new live database migration is required.
- `ENABLE_NOTIFICATIONS=false` remains an explicit operational rollback switch.

Frontend rendering belongs to Designer's issue #77. The Developer provides the
stable endpoints/message mapping in [api.md](api.md); Tester can execute FR-09
against these contracts under issue #80. No frontend/inbox-screen completion is
claimed by this backend change. SMTP is not required for in-app notifications.

Verification uses business unit tests and SQL/API tests covering recipients,
unread/read state, pagination, Claim and moderation events, duplicate suppression,
transaction rollback and authentication/authorization. Final counts and CI
evidence are recorded in [verification.md](verification.md).
