# LOSTANDFOUND

University lost-and-found application: Express REST API (issue #76) and
React/Vite frontend (issue #77).
The frontend calls this API; it does not access PostgreSQL or Supabase Auth
directly. [API contract and fixtures](docs/backend/api.md) ·
[Implementation baseline](docs/backend/baseline.md) ·
[Design decisions and limits](docs/backend/decisions.md).
[Installation and user guide](docs/user-guide.md) (local setup and recorded PA5 public-preview evidence; no formal release is claimed).

## Frontend

The PA3 screens are implemented in `src/frontend/`. An in-app notice informs
the other party when an account ban cancels a pending claim (#91).
[Setup and architecture](docs/frontend/README.md) ·
[Issue #77 checklist](docs/frontend/checklist.md) ·
[Design comparison](docs/frontend/design-conformance.md) ·
[Browser evidence](docs/frontend/verification.md).

After the backend environment is configured, install frontend dependencies with
`npm --prefix src/frontend ci`. Run `npm run dev` and `npm run dev:frontend` in
separate terminals, then open **http://127.0.0.1:5173**. Vite proxies `/api` to
the backend; the existing root `.env` stays backend-only. Build the frontend
with `npm run build:frontend`; the root `npm run build` builds the API.

## Prerequisites

- Node.js **24 LTS** and npm; dependencies are pinned in `package-lock.json`.
- A **development** Supabase project (PostgreSQL, Auth and Storage).
- A migration connection with schema/role creation privileges. Copy its exact
  connection string from Supabase **Connect → Session pooler** when using IPv4.
- Docker is optional locally; CI uses PostgreSQL 16 for integration/concurrency tests.

Run commands from the repository root. On Windows PowerShell use `npm.cmd` if
execution policy blocks `npm.ps1`.

## Configure and initialize

1. `npm ci`
2. Copy `.env.example` to `.env` **only if `.env` does not exist**; fill the
   Supabase URL, publishable/secret keys and `MIGRATION_DATABASE_URL`. Percent-encode
   special characters in the database password. Never put the secret key in a browser.
3. `npm run db:migrate` applies checksummed, ordered SQL migrations once.
4. `npm run db:provision` creates three restricted login identities and writes
   `DATABASE_URL`, `AUTH_DATABASE_URL`, `CATALOG_DATABASE_URL` and `PGSSLROOTCERT`
   into the ignored `.env`. Existing configured identities are retained. A role
   that already exists without a local credential requires operator recovery;
   the command does not silently rotate its password.
5. `npm run db:seed` inserts the development catalogue, without passwords or users.
6. `npm run storage:setup` creates private `post-images` and `claim-evidence`
   buckets (JPG/PNG, 5 MiB). It is safe to rerun on this project's dev buckets.
7. Complete the Supabase Auth dashboard settings below, then `npm run build`
   and `npm start` (or `npm run dev`). Default address: `http://localhost:3000`.
8. `npm run verify:live` checks restricted runtime connections and catalogue reads.

For existing deployments, run `npm run db:migrate` with the migration connection
to apply `007-admin-student-management.sql` before deploying the API and then
the frontend. Keep `ENABLE_NOTIFICATIONS=true` for cancellation notices.

Migrations use the admin connection only. The running API uses three independent,
restricted pools and refuses elevated/private-contact-readable identities at startup.
TLS verifies both the certificate chain and host. The committed CA is public,
downloaded from [Supabase's certificate distribution](https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt).
Localhost PostgreSQL test connections use no TLS. Never disable certificate verification.

| Variable | Purpose |
| --- | --- |
| `NODE_ENV`, `PORT` | Runtime mode and port (default 3000) |
| `CORS_ORIGIN` | Exact allowed frontend origin (default `http://localhost:5173`) |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | Server-side calls to Auth |
| `SUPABASE_SECRET_KEY` | Backend-only Auth administration and Storage |
| `SUPABASE_JWKS_URL` | Reserved reference URL; this implementation verifies access tokens with Auth `getUser(token)` |
| `DATABASE_URL` | Restricted API identity (`lf_runtime` / `lf_api`) |
| `AUTH_DATABASE_URL` | Auth profile/email identity (`lf_auth_runtime` / `lf_auth`) |
| `CATALOG_DATABASE_URL` | School-request PII identity (`lf_catalog_runtime` / `lf_catalog`) |
| `MIGRATION_DATABASE_URL` | Migration/operator identity; never a runtime fallback |
| `PGSSLROOTCERT` | CA path for verified PostgreSQL TLS |
| `AUTH_REDIRECT_URL` | API verification callback; configure the same URL in Auth |
| `MAIL_TRANSPORT` | `brevo` for HTTPS delivery or `smtp` (default) for SMTP delivery of school decisions |
| `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME` | Brevo transactional API key, verified sender, optional display name (`LostAndFound`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Settings for the `smtp` transport |
| `ENABLE_NOTIFICATIONS` | `true` by default; FR-09 selected for PA5; explicit `false` disables the endpoints operationally |

## Supabase Auth and administrator setup

Enable **email/password** authentication and **Confirm email**. Set the email
confirmation OTP expiry to **86400 seconds** (24 hours). Configure custom Brevo
SMTP and verified sender in Supabase Auth separately from the application's SMTP.
Set Site URL/redirect allowlist to your API callback. In the **Confirm signup**
email template use an API link containing `token_hash`:

```html
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}">Confirm email</a>
```

For local development set Site URL to `http://localhost:3000`; for deployment use
the HTTPS API origin. The API callback verifies a single-use provider token and
returns JSON. The frontend can also send `POST /auth/confirm` with `token_hash`.
Do not configure the SPA to consume Supabase tokens directly. Auth sending limits
and SMTP failures must be checked with a real test inbox before acceptance.

Use `POST /auth/register` with an approved school email, verify it, then sign in.
An operator can promote an existing **verified** account through SQL Editor:

```sql
UPDATE app.users SET role='ADMIN'
WHERE user_id = '<verified-auth-user-uuid>' AND is_verified AND status='ACTIVE';
```

There is no public administrator creation/unban route or default administrator
password. If Auth registration succeeded but profile persistence failed, run
`node scripts/recover-profile.js <auth-user-uuid>`; it verifies identity/email with
Auth, checks the approved domain, and inserts a missing profile idempotently.

## Verification

```powershell
npm.cmd run build
npm.cmd run lint:report
npm.cmd run test:unit -- --json --outputFile=artifacts/unit-results.json
npm.cmd run test:integration
```

Without `TEST_DATABASE_URL`, integration tests use a fresh in-memory PGlite
database with the real migrations/repositories and controlled Auth/Storage/mail
adapters. Parallel-session tests are skipped in that mode. For real PostgreSQL:

```powershell
docker run --detach --name lostandfound-pa5-test --publish 127.0.0.1:55432:5432 --env POSTGRES_PASSWORD=local-pa5-test-only --env POSTGRES_DB=lostandfound_test postgres:16-alpine
$env:TEST_DATABASE_URL='postgres://postgres:local-pa5-test-only@127.0.0.1:55432/lostandfound_test'
npm.cmd run test:integration -- --json --outputFile=artifacts/integration-results.json
```

If the named test container already exists, use `docker start lostandfound-pa5-test`
instead of creating it again.

**Tests reset only the dedicated database named `lostandfound_test`.** Never point
them at the Supabase development/project database. Fixtures contain synthetic users,
known roles and tiny generated images. Their UUIDs/passwordless identities exist
only inside the isolated test database; they do not call or email real Supabase users.

Business-layer statement/branch coverage is generated in `coverage/unit/`.
ESLint JSON and Jest results go to `artifacts/`; CI uploads them together with the
HTML coverage report. CI builds, lints, runs unit tests and PostgreSQL integration/
concurrency tests for PRs and pushes to `pa5/**`. See
[backend-ci.yml](.github/workflows/backend-ci.yml).

## Retry external operations

`npm run integration:retry` processes up to 20 due cleanup, provider-ban and
school-decision email tasks. An admin can also list/retry them through the API.
Decisions remain committed if a provider is unavailable; tasks store sanitized
error codes and a lease prevents concurrent runners. Delivery is at least once
(a crash after an email is sent can cause a duplicate email). No background worker
is required. Failed tasks wait one minute before the next attempt.

## Source layout

```text
src/backend/
  http/           routes, transport controllers, authentication middleware
  services/       validation and business workflow orchestration
  repositories/   PostgreSQL queries and shared transaction context
  adapters/       Supabase Auth/Storage and Brevo mail
  shared/         safe error mapping
  app.js          injectable Express app
  composition.js  dependency wiring
  server.js       startup and graceful shutdown
db/migrations/    frozen PA3 baseline + PA5 business-rule corrections
db/seed.sql       development catalogue
scripts/          build, migrations, provisioning, setup, recovery, retries
tests/            unit + SQL/API + parallel PostgreSQL verification
```
