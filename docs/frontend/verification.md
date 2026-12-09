# Frontend verification — issue #77

Executed on 2026-12-09 with Node.js 24, Chromium, Playwright and axe.
Machine-readable results/tool versions are retained in [verification.json](verification.json).

| Check | Result |
| --- | --- |
| TypeScript + Vite production build | Passed; lazy route chunks; no oversized-chunk warning |
| Frontend ESLint | Passed, zero warnings |
| Playwright/Chromium | 31 passed, zero skipped/flaky/failed; covers the flows below |
| Backend build/ESLint after additive API changes | Passed |
| Backend unit tests | 161 passed |
| Real PostgreSQL 16 API/integration/concurrency tests | 40 passed; none skipped |
| PA5 report | XeLaTeX built twice; updated 2.1/2.5 pages rendered and visually inspected |

## Reproduce

Install root/frontend dependencies, then from the repository root:

```powershell
npm run build:frontend
npm run lint:frontend
npm --prefix src/frontend exec playwright install chromium
npm run test:frontend
```

Raw browser results are generated in `src/frontend/test-results/results.json`;
the HTML report is `src/frontend/playwright-report/index.html`. CI uploads them
as `frontend-verification` with failure traces/screenshots and representative
images. These generated folders are ignored by Git. Backend Jest results are
generated under `artifacts/`; the committed JSON summarizes the actual runs.

## Browser coverage and boundary

- Search, composed type/text filters, invalid date range, Vietnam incident-date
  filtering, empty state, delayed response, network/server error and retry.
- Guest route protection/return path, client validation/error focus, real API
  login/logout/reload, password confirmation, registration, resend and expired/
  valid verification responses. Access-token 401 triggers the real refresh API.
- LOST publication with zero images, FOUND minimum image/question, real PNG
  multipart upload, editing with retained gallery and private contact re-entry.
- Claim submission/duplicate prevention, modal focus trap/Escape/return focus,
  owner accept/reject, both parties' eligible contact after acceptance and the
  absence of contact before acceptance. Self-resolution opens no contact.
- Post deletion returns to history with feedback; one expired/broken image
  refresh is bounded and a permanently missing object displays a fallback.
- Report OTHER needs detail; student cannot enter admin. Real moderation
  REMOVE/KEEP, required removal/ban reasons and invalidation of the banned
  owner's existing session are exercised through the API.
- Admin category create/edit/hide and duplicate validation. Public school
  submission/admin approval and rejection; a failed result email still leaves
  the committed rejection visible with an explanatory message.
- Home plus key auth/detail/form/history/Claim/admin routes at **360, 768,
  1366 and 1920 px**: document width does not exceed viewport width.
- axe `wcag2a`, `wcag2aa`, `wcag21aa` scans on home at all four widths,
  invalid login, open Claim dialog, mobile post form and desktop admin queue.
  No violations were reported in these scanned states. Fields link to errors,
  visible focus is styled, and dialogs reuse Radix keyboard behavior.

Browser tests execute the real Express app, business services, migrations and
SQL repositories against fresh **PGlite** data. Auth/Storage/mail are explicitly
controlled adapters in `e2e/api-server.mjs`; images and identities are synthetic.
Error-state tests intercept only the response being simulated: delayed/failed
feed, expired `/auth/me`, missing image, and failed school-result email. In the
email case the real API/SQL rejection runs first, then its email status is
overridden for UI verification. Normal development/production has no mocks.
Separate backend tests use the isolated real PostgreSQL container, including
parallel-session checks. No test resets the Supabase development database or
sends email to real users.

## Representative screens

| Screen | Actual browser capture |
| --- | --- |
| Home / mobile | [360 px](evidence/home-360.png) |
| Home / tablet | [768 px](evidence/home-768.png) |
| Home / desktop | [1366 px](evidence/home-1366.png) |
| Home / wide desktop | [1920 px](evidence/home-1920.png) |
| Three-part post form / mobile | [360 px](evidence/post-form-360.png) |
| Admin moderation queue | [1366 px](evidence/admin-1366.png) |

Screenshots were visually checked for readable content, spacing and overlap.
Generated fixture images are intentionally small neutral tiles. See the
[PA3 comparison](design-conformance.md) for actual deviations and their impact.

## Remaining acceptance limits

This evidence covers Chromium automation and the specified rendered states;
it does not certify every page/state as WCAG-conformant or prove physical-device,
Firefox/WebKit or screen-reader behavior. Real Supabase SMTP/Auth email delivery,
deployment and independent Designer/Tester acceptance require their own checks.
Notifications UI is excluded as requested. PA5 shared sections owned by other
roles (for example feature-status/review summaries) are not finalized by issue #77.
