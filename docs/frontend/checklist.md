# Issue #77 checklist

Scope: [PA5 frontend implementation and design conformance](https://github.com/YongQi241/LOSTANDFOUND/issues/77).
User-authorized frontend implementation; notifications UI excluded explicitly.
These local checkboxes record implementation evidence, not teammate sign-off or
the GitHub issue's closure status.

- [x] Inspect baseline and missing screens — [baseline/research](baseline-and-research.md).
- [x] Implement React/Vite using the existing PA3 inventory/navigation — [screen mapping](design-conformance.md).
- [x] Connect Must-have flows to Express; no runtime mock-data mode — [routes and API handoff](README.md).
- [x] Loading/empty/success/error states, validation, role navigation and protected screens — source and browser scenarios.
- [x] Verify 360/768/1366/1920 px — home and key guest/student/admin routes; [evidence](verification.md).
- [x] Check labels/errors, visible focus, keyboard/dialog behavior and relevant automated accessibility — [verification scope/limits](verification.md).
- [x] PA5 2.1: add frontend structure/build/config alongside the existing backend contribution — `frontend-source-structure.tex`.
- [x] PA5 2.5: record meaningful PA3 differences with reasons/impact — `frontend-design-conformance.tex` and [detailed comparison](design-conformance.md).
- [x] Provide representative screenshots — [evidence directory](evidence/).
- [x] Integrate/document API changes and identify test adapters — [setup](README.md), [API contract](../backend/api.md).

Done-when evidence:

- [x] Implemented workflows run through the real Express routes/services/SQL in browser tests.
- [x] Responsive and accessibility evidence is reproducible and linked.
- [x] Actual design deviations are documented, including the requested notification omission.
- [x] Frontend build/configuration and combined PA5 2.1 source structure are available in the repository.

Remaining external acceptance: Designer/Tester review, additional browser/device
and screen-reader checks, and real SMTP/Auth email delivery with the project's
configured provider. These are not represented as completed by fixture tests.
