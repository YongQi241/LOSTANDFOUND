# Issue #77: frontend baseline and reuse decisions

Baseline: branch `pa5/frontend-implementation`, commit `ead678f`, 2026-12-09.
At inspection the repository had the Express backend and API contract but no
React/Vite application, frontend manifest or executable screens. PA3 Section 6
and its `image/SCR-*.png` assets already described the screen/navigation design.

The user authorized implementing issue #77 and requested research/reuse first.
Notifications are excluded by default for this frontend task; the existing
backend FR-09 implementation remains available. No unread badge, notification
screen or dummy notification interaction is required by this implementation.

## Reviewed existing tools

| Need | Reused tool / official reference | Decision |
| --- | --- | --- |
| React SPA/toolchain | [Vite](https://vite.dev/guide/) | Use Vite + React + TypeScript; keep Express the API boundary. |
| Routing/protected navigation | [React Router](https://reactrouter.com/start/declarative/installation) | Use its declarative router rather than a custom router. |
| Async data/cache/invalidation | [TanStack Query](https://tanstack.com/query/latest/docs/framework/react/overview) | Reuse request state/cache/invalidation; no custom data-cache engine. |
| Forms/focus/validation | [React Hook Form](https://react-hook-form.com/get-started) + Zod resolver | Reuse field registration, errors and focus; API remains authoritative. |
| Accessible modal primitives | [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) | Reuse focus trapping, Escape and return-focus behavior for Claim/report/confirmation dialogs. |
| Icons and typography | Lucide React; [Fontsource Be Vietnam Pro](https://fontsource.org/fonts/be-vietnam-pro/install) | Reuse icons and self-hosted font; style with PA3 tokens. |
| Browser verification | [Playwright](https://playwright.dev/docs/intro) + [axe accessibility testing](https://playwright.dev/docs/accessibility-testing) | Verify actual rendered pages/keyboard/responsive states and API workflows. |

External hosted UI/auth/database services were not added: Supabase is already
integrated behind Express (ADR-001/003), so a browser-side Supabase client would
break the accepted architecture. Radix primitives allow matching the existing
design more closely than adopting a different full visual framework. Native
select/date/file controls are used where they already provide the required
browser behavior. Image bytes still go through the backend validation/Storage
adapter; no new upload service or client-side credentials are introduced.

Only product-specific screens, their composition, API mapping and PA3 styles
are implemented locally. Temporary test doubles are confined to browser tests;
the development/production application calls Express and contains no demo-data mode.
