# PA5 backend AI usage record

Member: `ngia280206` (Developer). Tool: OpenAI Codex. Date: 2026-12-09.

Significant assistance: inspection of issue #76 and PA2/PA3/BA rules; backend
structure, SQL migrations and runtime identities; Express services/adapters;
unit/API/concurrency tests; README/API handoff; ESLint/CI; assigned PA5 sections.

Verification: actual Node/esbuild build, ESLint JSON, Jest/V8 unit report,
PostgreSQL 16 integration and concurrent-session tests, PGlite fallback,
live Supabase migration/seed/Storage setup, restricted DB privilege/read checks,
dependency audit and LaTeX/PDF rendering. Exact results/run links are recorded
in `verification.md` and `verification.json`. No external-service doubles are
presented as real inbox/Storage acceptance tests. Corrections include BA rule
precedence, SMTP account retention, provider email identity enforcement,
runtime schema introspection and isolated test setup.

This record is ready for the owner of PA5 Section 7 to incorporate; that shared
section and other members' assigned deliverables are not overwritten here.

FR-09 follow-up: after explicit user scope confirmation, Codex enabled the feature,
added unread-count access, recipient/transactional event tests and updated backend
contracts/assigned report sections. Verification uses build, ESLint, unit coverage,
isolated PostgreSQL API tests and PR CI; frontend work remains with its owner.
