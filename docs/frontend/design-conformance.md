# PA3 comparison — actual frontend

Reference: PA3 Section 6 and the tracked `SCR-*.png` assets under
`pa/PA3/src_latex/image/`. The implementation retains Be Vietnam Pro, teal
`#0F5C6E`, light background, rounded white cards, search-first navigation,
three-part post forms, Claim/report dialogs, and an admin sidebar/table layout.
This is a comparison of implemented source and browser evidence, not a claim
of pixel-identical reproduction or Designer sign-off.

## Screen/workflow mapping

| PA3 | Implemented route/component | Evidence |
| --- | --- | --- |
| SCR-01/02/03 | `/register`, `/verify-email`, `/auth/confirm`, `/login` | Registration/confirmation/login and invalid-input browser scenarios |
| SCR-04/04b/04m | `/`; URL-backed search, composed filters, empty/error/loading states | `home-{360,768,1366,1920}.png`; search/date/recovery scenarios |
| SCR-05/05m | `/posts/:id`; `/my-posts/:id` for private management | Detail/contact authorization and responsive scenarios |
| SCR-06/06m | `/posts/new`, `/posts/:id/edit` | `post-form-360.png`; LOST/FOUND, multipart and retained-image edit scenarios |
| SCR-07 | `/my-posts` | Protected navigation, own history, self-resolve/delete scenarios |
| SCR-08 | Claim dialog inside post detail | Keyboard trap/Escape/return-focus and submission scenario |
| SCR-09/09b/09c | `/posts/:id/claims`, confirmation dialog, protected contact box | Accept/reject/contact scenarios |
| SCR-10 | Report dialog inside post detail | OTHER reason validation and API scenario |
| SCR-11 | Omitted from this task by explicit user instruction | No notification route, bell/badge or inbox API call |
| SCR-12 | `/admin` | `admin-1366.png`; REMOVE/KEEP/ban scenarios |
| SCR-13 | `/admin/categories` | Add/edit/hide/duplicate-name scenario |
| SCR-14/15 | `/school-request`, `/admin/school-requests` | Public submission/admin approval; responsive scenarios |

## Meaningful deviations and their impact

| ID | Actual difference from PA3 | Reason | Impact |
| --- | --- | --- | --- |
| D01 | SCR-11 and notification controls are absent. | User explicitly requested skipping notifications for issue #77. | Users inspect their post/Claim history for current state; backend FR-09 is retained. This is a deliberate scope exception. |
| D02 | FOUND requires at least one image; LOST allows zero. PA3 SCR-06 described images as optional generally. | Apply the BA-confirmed PA4 image rule, already enforced by the backend. | The form explains and enforces the conditional minimum; zero-image LOST has a placeholder. |
| D03 | Eligible users click **Xem liên hệ** rather than automatically loading contact on an accepted Claim. | Make the protected read explicit and minimize loading sensitive data. The API independently rechecks eligibility. | One additional click; acceptance and authorization rules are unchanged. Self-resolution does not open contact. |
| D04 | Editing requires re-entering contact/private fields; retained images are downloaded from fresh signed URLs and re-uploaded with PUT. | The established API intentionally never returns private write-only values; PUT replaces the full gallery/input. | Users see an explanation before saving; the old public gallery is retained unless removed. Extra upload bandwidth is a known integration cost. |
| D05 | Campus/category use native select controls; dates use native inputs in a popover instead of fully custom chip pickers. | Reuse available keyboard/browser controls and preserve PA3 colours and grouping. | Open dropdown/calendar appearance varies by OS; filter semantics and Vietnam-calendar date boundaries are retained. |
| D06 | `/my-claims` is a dedicated history route; mobile navigation uses an expandable menu. Lists use explicit 20-item pages. | Provide a way to revisit submitted requests without the omitted notifications screen and map the existing paginated API. | Adds a navigation entry; no infinite scrolling. Header stays usable at 360 px. |
| D07 | Own-post rows link to Claim review without an inline pending-Claim count. | The existing own-post DTO does not include aggregate counts; avoid inferring an inaccurate count from a paginated list. | The exact Claim states are available after opening review; the PA3 convenience count is absent. |
| D08 | Claim proof opens on demand with an expiring signed URL, rather than loading a proof thumbnail in every card. | Keep private proof access deliberate and use the established evidence endpoint. | One click to view available evidence; absent proof gives an explanatory error. |
| D09 | Moderation case and school-request details appear below their queues; category editing uses dialogs. School approval also asks for the API-required unique school code. | Reuse the current design's table/detail hierarchy and dialog primitives while matching actionable API fields. | Page composition differs from the static frames; decisions, required reasons and role restrictions are retained. |
| D10 | Test screenshots contain synthetic names and small generated image fixtures rather than the mockup's stock photos. | Keep repeatable automated evidence isolated from real users and private images. | Evidence demonstrates layout and behavior; it is not production content or a claim of final visual acceptance. |

Screenshots are linked in [verification.md](verification.md). Significant
differences above are intentional and reviewable. Layout measurements and axe
checks do not replace Designer review, screen-reader testing or cross-browser
acceptance on actual devices.
