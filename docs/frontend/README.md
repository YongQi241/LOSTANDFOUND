# Frontend handoff — issue #77

React/Vite/TypeScript application implementing the existing PA3 screens. The
browser calls the Express API exclusively. It has no sample-data mode and does
not connect directly to Supabase Auth, Storage or PostgreSQL.

## Run locally

Use Node.js 24 LTS. From the repository root:

```powershell
npm ci
npm --prefix src/frontend ci
# Terminal 1: uses the existing root .env
npm run dev
# Terminal 2: defaults already target the local Express server
npm run dev:frontend
```

Open **http://127.0.0.1:5173**. The Vite development server forwards `/api/*` to
`http://127.0.0.1:3000/*`; no additional frontend environment file is necessary
for this setup. Keep the root `.env` in place; do not copy it into the frontend.
See the root README for the existing backend/database setup.

Optional frontend configuration is shown in
[`src/frontend/.env.example`](../../src/frontend/.env.example):

| Variable | Meaning |
| --- | --- |
| `VITE_API_BASE_URL` | Public API base, default `/api`; use the deployed HTTPS API origin for separate hosting. Embedded at build time. |
| `DEV_API_TARGET` | Server-side Vite proxy target, default `http://127.0.0.1:3000`; development only. |

For separate API hosting set backend `CORS_ORIGIN` to the exact frontend origin.
Only `VITE_*` variables are browser-public; no secret, database password or
Supabase secret key belongs there. The API client stores tokens in tab-scoped
`sessionStorage`, refreshes once on 401, and clears the session/cache on logout.
Route guards provide navigation feedback; the API enforces authorization.

## Build and hosting

```powershell
npm run build:frontend
npm run lint:frontend
```

Static output: `src/frontend/dist/`. The root `npm run build` still builds
the backend. Deploy the frontend output to a static host, configure the public
API base before building, and rewrite SPA paths to `index.html`. Netlify-style
`public/_redirects` and a Vercel SPA rewrite are provided. These rewrites do not
create an API proxy: same-origin production `/api` requires a real reverse
proxy that strips the `/api` prefix. Vite's development proxy is not active in
`vite preview` or on a static host. No deployment is claimed in this task.

Supabase verification emails can keep the existing backend JSON callback, or
operators can update the allowed URL/template to the frontend `/auth/confirm`
with **`token_hash` only**. This screen calls `POST /auth/confirm`; it never
consumes provider access tokens from the URL. Real SMTP delivery still needs
the configured development provider and a real test inbox.

## Structure and reusable dependencies

```text
src/frontend/
  src/main.tsx          router, lazy pages, query/auth providers
  src/lib/              typed API, session handling, auth guards, catalogue queries
  src/components/       layout, labelled fields, Radix dialogs, shared actions/images
  src/pages/            auth/search/posts/claims/reports/school/admin screens
  src/styles.css        PA3 colours, typography, focus and responsive layout
  e2e/                  browser scenarios + isolated Express/SQL fixture server
  public/_redirects     static-host SPA fallback
  vite.config.ts        toolchain and local API proxy
  playwright.config.ts  Chromium + axe checks and artifact output
```

The [research record](baseline-and-research.md) explains why React Router,
TanStack Query, React Hook Form/Zod, Radix Dialog, Fontsource and Playwright
were reused. Lockfiles pin installed dependencies. React DayPicker supplies the
Vietnamese calendar. The date fields accept `dd/mm/yyyy` and incident times
use a 24-hour clock in Vietnam time.

## Screens and integration

Guest: search/filter, detail, registration/login/verification and school request.
Student: create/edit/delete/self-resolve posts, own post/Claim history, submit
Claim/report, review Claim/evidence and read eligible contact after acceptance.
Admins can review reports, manage categories and decide school requests.
At `/admin/users` they can search students by name, school email or student ID,
check account status and ban a student with a reason, even without a report.
LOST accepts 0–5 images. FOUND requires 1–5 and a question.
Private contact remains absent from public post responses.

With notifications enabled, a signed-in user sees a notice when a ban cancels
a pending claim involving their account. The notice links to the corresponding
claim list and can be marked read. The frontend checks for unread cancellations
every minute while active. A general inbox and OCR remain outside this scope.

The [API contract](../backend/api.md) covers claim filtering, account status
and admin access to the post owner's full school email.
Public post responses and the contact rules for claim participants are unchanged.

## Verify and review

```powershell
npm --prefix src/frontend exec playwright install chromium
npm run test:frontend
```

The tests start their own Vite/Express servers on **4173/3101** and a fresh PGlite
database with the real migrations and SQL repositories. Controlled Auth, Storage
and mail adapters exist only in `e2e/api-server.mjs`; no real accounts, emails,
root `.env` or Supabase database are used. Stop unrelated processes on these two
ports before testing. Synthetic fixture credentials are not production accounts.

[Checklist](checklist.md) · [PA3 comparison](design-conformance.md) ·
[Verification and screenshots](verification.md) · [AI-use record](ai-usage.md).
The frontend CI uploads Playwright HTML/JSON, failure traces and screenshots.
Designer/Tester review and real provider/inbox acceptance remain separate from
the automated evidence recorded here.
