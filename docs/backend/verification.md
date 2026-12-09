# Backend verification — issue #76

Local verification date: 2026-12-09 (Asia/Ho_Chi_Minh).
Exact metrics/tool versions: [verification.json](verification.json).

| Check | Actual result |
| --- | --- |
| Build (`npm run build`) | Passed, executable `dist/server.js` |
| ESLint (`npm run lint:report`) | 41 files; 0 errors, 0 warnings |
| Business-layer unit tests | 161 passed / 161; 5 suites |
| Statement coverage (Jest/V8, services only) | 511/511, 100% |
| Branch coverage (Jest/V8, services only) | 248/250, 99.2% |
| PostgreSQL 16 SQL/API/concurrency tests | 38 passed / 38; no skips |
| PGlite fallback before final Auth adjustment | 21 passed; 4 parallel-session tests intentionally skipped |
| Full dependency audit after patched overrides | 0 vulnerabilities |
| Supabase migrations 001–005 | Applied successfully |
| Restricted DB runtime pools | API/Auth/catalogue connected; elevated/private-contact/audit-write checks passed |
| Development catalogue | 5 categories, 1 synthetic campus, 2 initial BA example school domains |
| Storage setup | `post-images` and `claim-evidence`, private, JPG/PNG, max 5 MiB |
| Built API with live Supabase DB | `/health`, `/ready`, `/categories`, `/campuses` returned 200 |

## Evidence

- Local raw results (ignored): `artifacts/eslint.json`, `artifacts/unit-results.json`,
  `artifacts/integration-results.json`, `coverage/unit/` (HTML/LCOV/summary).
- Report screenshots: `pa/PA5/src_latex/assets/evidence/backend-eslint.png` and
  `backend-coverage.png` capture the actual local JSON/HTML reports.
- Workflow: [backend-ci.yml](../../.github/workflows/backend-ci.yml).
- [Draft PR #87](https://github.com/YongQi241/LOSTANDFOUND/pull/87), FR-09 implementation
  commit `8c2f9e847a1cefdee7c31a31a2b84b018d0fbbd5`.
- [Successful pull_request run 48205861023](https://github.com/YongQi241/LOSTANDFOUND/actions/runs/48205861023)
  executed build, lint, unit coverage and PostgreSQL tests, and uploaded
  `backend-verification`. This is an actual PR run, not the separate push event.
- [Verification artifact](https://github.com/YongQi241/LOSTANDFOUND/actions/runs/48205861023/artifacts/16239610078)
  was downloaded and checked: 161 unit tests, 38 PostgreSQL tests, zero lint
  errors, 100% statements and 99.2% branches. [ci-run.json](ci-run.json)
  preserves actual run/job/step metadata. `backend-ci.png` in the report captures
  a rendering of that metadata and downloaded results.

## Important fixes and test scope

FR-09 follow-up (selected on 2026-12-09): notifications are now enabled by default
and expose the inbox, total unread count and recipient-only idempotent mark-read.
The new PostgreSQL suite covers empty/authenticated inboxes, role/recipient isolation,
Claim received/accepted/rejected/cancelled events, three-reporter/KEEP/REMOVE events,
pagination, duplicate suppression and rollback when a notification insert fails.
No migration is needed because the notification table/indexes/routines already exist.
[FR-09 pull_request run 48205861023](https://github.com/YongQi241/LOSTANDFOUND/actions/runs/48205861023)
passed for commit `8c2f9e8`: 161 unit tests, 38 PostgreSQL tests, zero lint errors,
100% statements and 99.2% branches. Its downloaded artifact was checked and
`ci-run.json`/the report's CI screenshot now describe this FR-09 run.

- PA3's all-post minimum image rule was replaced by BA's LOST 0 / FOUND 1 rule.
  BA's accepted-Claim contact rule also removes the older owner-only early bypass.
- Changed campus/category selections are validated; gallery replacement remains
  transactional and old-object cleanup survives a process crash through task records.
- Failed login counters commit even when the HTTP operation returns an error.
  Five failures lock login for 15 minutes; expiry and success reset the count.
- Logout/ban checks current DB state despite valid older JWTs. A provider email
  change cannot silently retain a different registered school identity.
  A trusted Auth trigger synchronizes confirmation/email changes into DB eligibility,
  so other parties cannot read stale accepted-claim contacts after that change.
- Registration commits an unverified profile before email delivery; SMTP failure
  retains it for resend. School decisions likewise survive SMTP failure.
- Real PostgreSQL tests confirm one ACCEPT under races, one duplicate PENDING,
  one moderation threshold event and safe ban/acceptance races.
- The initial local run needed explicit async setup timeouts. Privilege probes
  were corrected to use catalog OIDs because API users cannot resolve the private
  schema. The isolated database remains protected from test resets by its name guard.
- Patched transitive glob/minimatch overrides remove dev-tool audit findings;
  the final build, lint, unit and PostgreSQL suites were rerun.

Auth, Storage and mail have controlled adapters in isolated API tests. Live
credentials/connections and runtime privileges were checked separately. No real
signup confirmation email, inbox receipt, SMTP delivery, browser workflow,
frontend integration or acceptance completion is claimed. Those require the
remaining SMTP/dashboard configuration and assigned team execution. FR-09 was
subsequently selected and enabled; its follow-up is recorded in [fr09-decision.md](fr09-decision.md). API/fixtures are ready in [api.md](api.md); AI usage
and verification are recorded in [ai-usage.md](ai-usage.md).
