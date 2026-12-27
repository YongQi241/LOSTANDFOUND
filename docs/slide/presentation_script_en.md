# US-Recovery (Team T011) — Final Presentation Script (15 Minutes)

**Deck:** [us_recovery_presentation_en.html](us_recovery_presentation_en.html) (18 slides · Press `G` for grid overview, `←`/`→` or `Space` to navigate)  
**Target Time:** **15:00 presentation** + up to **10:00 Q&A**  
**Rubric Alignment:** Content **30%** · Delivery & English **30%** · Live Demo **40%** · Every member **≥ 2:00**

---

## Speaker Allocation & Pacing Budget

| Block | Speaker & Role | Slides | Time Window | Duration | Total per Member |
| --- | --- | :---: | :---: | :---: | :---: |
| 1 | **Đỗ Vĩnh Kỳ** *(Team Lead / PM)* | 1–7 | `00:00 – 02:45` | 2:45 | **3:30** *(with closing)* |
| 2 | **Huỳnh Thái Hòa** *(Business Analyst)* | 8–10 | `02:45 – 05:00` | 2:15 | **2:15** |
| 3 | **Nguyễn Anh Tá** *(Designer / Architect)* | 11–13 | `05:00 – 07:30` | 2:30 | **2:30** |
| 4 | **Trần Thiên Phú** *(Tester)* | 14–16 | `07:30 – 10:00` | 2:30 | **2:30** |
| 5 | **Nguyễn Gia** *(Developer)* | 17 + Live Demo | `10:00 – 14:15` | 4:15 | **4:15** |
| 6 | **Đỗ Vĩnh Kỳ** *(Team Lead — Close)* | 18 | `14:15 – 15:00` | 0:45 | *(included above)* |

---

## Pre-Flight Checklist (3 Minutes Before Going On Stage)

1. **Wake up Render Free:** Open `https://lostandfound-45jc.onrender.com/health` and `/ready` so the backend is warm (avoids a 30–50 s cold start during the live demo).
2. **Stage 3 browser windows/profiles** (110% zoom so the projector is readable):
   * **Window 1 (Guest):** `https://lostandfound-henna-six.vercel.app` with DevTools → Network tab (`Fetch/XHR` filter) ready.
   * **Window 2 (Student A — Owner & Student B — Claimant):** Pre-logged in two separate browser profiles (or Incognito + Regular), with a small clean test `.png` image on the Desktop.
   * **Window 3 (Admin):** Pre-logged into `/admin` (Moderation Queue & `/admin/users` tab ready).
3. **Offline Backup:** Keep the 8m45s recorded demo video open in a paused media player in case campus Wi-Fi drops.
4. **Slide Navigation:** Open `us_recovery_presentation_en.html` in fullscreen (`F11`).

---

## Slide-by-Slide Spoken Script

---

### BLOCK 1 — Đỗ Vĩnh Kỳ (Team Lead / PM) · `00:00 – 02:45` *(2:45)*

#### Slide 1 — Cover (`00:00 – 00:15` · 15s)
> Good morning/afternoon, instructor. We are **Team T011**, presenting **US-Recovery — release v1.0.0**, a multi-university lost-and-found web platform built for Introduction to Software Engineering.  
> I am **Đỗ Vĩnh Kỳ**, Team Lead, joined by **Hòa** (Business Analyst), **Tá** (Designer and Architect), **Gia** (Developer), and **Phú** (Tester).

#### Slide 2 — Problem & Product Position Statement (`00:15 – 00:45` · 30s)
> Today, students search for lost IDs, wallets, and keys across scattered Facebook and Zalo groups. Posts sink within hours, public phone numbers invite spam or false claims—*"nhận vơ"*—and students who drop items at another campus have no structured way to search.  
> **Our position statement:** For university students piloting at HCMUS, **US-Recovery** is a centralized lost-and-found platform that pairs structured multi-campus search with a verified Claim workflow. Unlike ad-hoc social groups, we enforce approved `.edu.vn` email registration and keep private contact details hidden until a Claim is accepted.

#### Slide 3 — Target Users, Stakeholders & Market (`00:45 – 01:05` · 20s)
> We serve four stakeholder groups: **verified Students** who post and claim items; **Guest visitors** who can browse and filter with zero friction; **Platform Admins** who moderate reported content and ban bad actors—without any contact-read bypass; and **participating Universities**, starting with HCMUS (`student.hcmus.edu.vn` and `clc.fitus.edu.vn`) and scaling to any `.edu.vn` school through public onboarding requests.

#### Slide 4 — Team Structure & Engineering Governance (`01:05 – 01:30` · 25s)
> Our five-member team worked with clear role ownership, explicit backup assignments, and an agreed 20% contribution split across the project.  
> To maintain code quality, we protected our `main` branch on GitHub: every pull request requires peer review, Conventional Commits, and green automated backend and frontend CI pipelines with zero ESLint warnings.

#### Slide 5 — Waterfall Process: 5 Phase Gates & Plan vs. Actual (`01:30 – 02:00` · 30s)
> We followed the course's **Waterfall model**, treating PA1 through PA5 as five formal phase gates with an initial estimate of **259 person-hours**.  
> Comparing plan versus actual: PA1 finished on schedule in Week 3; PA2 and PA3 final reviews carried into Weeks 7 and 8; PA4 merged one day after its milestone on December 7th; and PA5 code merged on December 9th, followed by public deployment checks on the 12th and retesting through December 21st for `v1.0.0`. One honest gap we note is that actual hours—including AI review time—were not logged, so effort variance is unknown.

#### Slide 6 — Waterfall Phase-by-Phase Deliverables (`02:00 – 02:25` · 25s)
> Here is how concrete artifacts flowed across every gate: PA1 locked scope, WBS, and 7 risks; PA2 froze 11 FRs, 5 measurable NFRs, and 13 Use Cases; PA3 produced C4 diagrams, 5 ADRs, a SQL-verified 17-table ERD, and 15 Figma screens while logging post-moderation changes; PA4 resolved image and date rules via the BA handoff into 38 test cases; and PA5 delivered the full stack, automated suites, and live `v1.0.0` release.

#### Slide 7 — Risk Management (R1–R7) & Realized Risks (`02:25 – 02:45` · 20s)
> Of the seven risks we identified in PA1, **three actually materialized in PA5**:
> * **R1:** When the demo video assignment needed reassignment, our backup protocol kicked in—**Hòa (BA)** took over recording and delivered the 8-minute-45-second video on time.
> * **R4:** Render Free blocked outbound SMTP and initial signup links redirected to localhost—we added a Brevo HTTPS adapter with retry tasks and fixed the Auth URL config.
> * **R3:** Heavy search latency initially missed our 2-second target, which we fixed in PR #103.  
>
> **[Transition]** Next, **Hòa** will walk you through our Use Case model, business rules, and non-functional requirements.

---

### BLOCK 2 — Huỳnh Thái Hòa (Business Analyst) · `02:45 – 05:00` *(2:15)*

#### Slide 8 — Use Case Model & Functional Scope (`02:45 – 03:30` · 45s)
> Thank you, Kỳ. Our Use Case model covers **three actors**—Guest, Student, and Admin—and **13 Must-have Use Cases (`UC-01` to `UC-13`)**, all 100% implemented and verified.  
> Guests can register, search, view public post details, and submit university onboarding requests. Verified Students manage posts, submit and decide Claims, and report abuse. Admins moderate reported posts, manage categories, review school requests, and ban offending accounts.  
> Using MoSCoW prioritization, we agreed to keep **UC-14 (Notifications)** as Partial—backend support and ban-cancellation notices are live, while a general inbox UI was deferred. OCR (`UC-15`), AI matching (`FR-11`), native apps, and real-time chat remain explicitly out of scope.

#### Slide 9 — Core Business Rules (BR-01–BR-04) & Workflows (`03:30 – 04:20` · 50s)
> Four core business rules govern the platform:
> * **BR-01 (Auth):** Only emails matching an approved `.edu.vn` domain can register, verified via a 24-hour single-use link, with a 15-minute lockout after 5 consecutive failed logins.
> * **Post rules:** Valid posts publish immediately as `ACTIVE` with no pre-approval bottleneck. **LOST** posts allow 0–5 images and an optional reward; **FOUND** posts require 1–5 images plus a verification question, which locks once a pending Claim exists.
> * **BR-02 & BR-04 (Claims):** Accepting a Claim is atomic—the post turns `RESOLVED`, all other pending Claims become `REJECTED`, and only the owner and accepted claimant unlock each other's contact.
> * **BR-03 (Moderation):** Three distinct reporters automatically hide a post into the Admin queue, and banning an account revokes sessions and cancels pending Claims in both directions.

#### Slide 10 — Measurable Non-Functional Requirements (`04:20 – 05:00` · 40s)
> Every NFR was specified with measurable thresholds in PA2 and passed in PA5:
> * **NFR-01 Performance:** P95 search latency under 100 virtual users must be ≤ 2 seconds—we achieved **0.29 seconds** after optimization.
> * **NFR-02 Security:** Zero contact leakage and 100% HTTPS—verified across all 16 rules **R1–R16**.
> * **NFR-03 Usability:** At least 4 of 5 first-time students published a valid post unaided within 3 minutes.
> * **NFR-04 Compatibility & NFR-05 Availability:** Verified 360 to 1,920 pixels, real Android and iPhone devices, keyboard accessibility, and ≥ 99% uptime over 14 days.  
>
> **[Transition]** I will now hand over to **Tá** to explain our system architecture, ADRs, and data design.

---

### BLOCK 3 — Nguyễn Anh Tá (Designer / Architect) · `05:00 – 07:30` *(2:30)*

#### Slide 11 — 3-Tier Architecture & Technology Stack (`05:00 – 05:50` · 50s)
> Thank you, Hòa. We built a strict **3-tier architecture**:
> * The **Presentation Tier** is a React 19, TypeScript, and Vite SPA hosted on **Vercel**, using TanStack Query, React Hook Form, Zod, and Radix UI. It stores JWTs in tab-scoped `sessionStorage` and holds zero backend secrets.
> * The **Application Tier** is a Node 24 and Express 5 **modular monolith** on **Render**, cleanly separated into HTTP controllers, 10 domain services, parameterized SQL repositories, and external adapters—using `sharp` to validate real JPG/PNG bytes and strip EXIF metadata.
> * The **Data Tier** uses **Supabase** for PostgreSQL 16, Auth, and private Storage buckets, plus **Brevo HTTPS** for school-decision emails. Importantly, the browser never talks directly to PostgreSQL or Supabase Auth.

#### Slide 12 — Key Architecture Decisions (`05:50 – 06:40` · 50s)
> Five Architecture Decision Records guided our trade-offs:
> * **ADR-001 (Modular Monolith):** Keeps Claim acceptance in a single ACID transaction, avoiding microservice overhead and hard-to-test RLS policies.
> * **ADR-002 (PostgreSQL/Supabase):** Gives us strong foreign keys, GIN full-text search, and managed Auth/Storage.
> * **ADR-003 (API-Mediated Auth):** Ensures our API enforces `.edu.vn` allowlists, 5-failure lockouts, and instant session revocation.
> * **ADR-004 (Vercel + Render + Supabase):** Free HTTPS cloud tiers; we handled Render's SMTP block with Brevo HTTPS and an outbox retry table.
> * **ADR-005 (Isolated Contact Table):** Our core security decision. As the locker bar shows, Guests get `401`, and Other Students, Pending Claimants, and even **Admins** get `403`—only the accepted party gets `200`.

#### Slide 13 — Data Design, Least-Privilege Security & UI/UX (`06:40 – 07:30` · 50s)
> At the database layer, we designed **17 tables and 27 foreign keys** split into `app` and `private` schemas. The backend connects through **three restricted least-privilege roles** (`lf_api`, `lf_auth`, `lf_catalog`) and refuses to start if given elevated migration credentials. Partial unique indexes prevent double Claims or double Accepts under concurrency, while read-only `SECURITY DEFINER` routines guard contact queries.  
> On the UI side, we implemented all **15 Figma screens** in Vietnamese with `Be Vietnam Pro`, consistent `#0F5C6E` accents, 360-pixel mobile responsiveness, and WCAG keyboard focus handling—and PR #93 batched cover-image URLs to cut homepage API calls from 15 down to 3.  
>
> **[Transition]** Next, **Phú** will present our test plan, results, defects, and performance optimization.

---

### BLOCK 4 — Trần Thiên Phú (Tester) · `07:30 – 10:00` *(2:30)*

#### Slide 14 — Test Plan, Black-Box Design & Security Matrix (`07:30 – 08:15` · 45s)
> Thank you, Tá. In PA4, we established a **four-level test strategy**: Jest unit tests for business services, Supertest integration and concurrency tests on real PostgreSQL 16, system tests with Playwright, Postman, and k6, and BA acceptance across all 13 Must-have use cases.  
> We applied **Equivalence Partitioning, Boundary Value Analysis**—such as 7/8/9-character passwords and 0/1/5/6 images—**Decision Tables, and State Transition testing**. This produced **38 PA4 test cases** and a **567-step checklist** split across four execution groups, including our **R1–R16 Postman matrix** verifying both initial access denial and immediate revocation upon ban, self-resolution, or report.

#### Slide 15 — Test Results, Automated Suites & CI Pipeline (`08:15 – 09:05` · 50s)
> After fixing defects and retesting, **all 38 of 38 PA4 cases passed**. Our automated regression suite reached **169/169 Jest unit tests**—with 100% statement and 99.2% branch coverage on the initial baseline—**45/45 real PostgreSQL 16 integration and concurrency tests**, and **40/40 Playwright Chromium E2E tests** with `axe-core` accessibility checks.  
> Every pull request triggers two **GitHub Actions CI workflows** on Node 24: `backend-ci.yml` runs build, zero-warning ESLint, Jest coverage, and PostgreSQL 16 integration tests; `frontend-ci.yml` runs TypeScript type-checking, Vite build, lint, and Playwright E2E tests.

#### Slide 16 — Defects Closed & Performance Win (`09:05 – 10:00` · 55s)
> Testing uncovered **three High-severity defects**, all now closed:
> * **DEF-001:** Editing a post omitted saved private contact details—fixed in PR #92 with an owner-only edit-details endpoint.
> * **DEF-002:** Admins needed direct student search and banning without waiting for a report—fixed in PR #97.
> * **DEF-003:** Live verification links initially redirected to `localhost:3000`—fixed in Supabase Auth configuration and retested.  
>
> Most notably, our initial **k6 heavy search test (`TC-NF-02`)** with 100 virtual users for 5 minutes failed at **P95 = 2.37 seconds**. After PR #103 added in-flight query coalescing and a bounded 512-entry cover-URL cache, our rerun handled **26,137 requests with 0% errors** at **P95 = 0.29 seconds**—an **87.7% latency reduction**.  
>
> **[Transition]** Now, **Gia** will run our live demo on the production `v1.0.0` deployment.

---

### BLOCK 5 — Nguyễn Gia (Developer) · `10:00 – 14:15` *(4:15 — 40% Grade!)*

#### Slide 17 — Live Demo Roadmap (`10:00 – 10:15` · 15s)
> Thank you, Phú. I will demonstrate our live `v1.0.0` deployment on Vercel and Render across four scenarios: Guest search with zero-leak proof, creating a FOUND post, end-to-end Claim verification and contact unlock, and Admin moderation and student banning.

#### LIVE BROWSER DEMO (`10:15 – 14:15` · 4:00)

* **Step 1 — Guest Search & Zero-Leak Proof (`10:15 – 11:00` · 45s)**
  * *[Switch to Window 1 — Guest]*
  * **Action:** Type a keyword in Search, filter by `FOUND`/`LOST`, campus, and an ICT incident-date range, then open a public post detail.
  * **Action:** Click the already-open **DevTools → Network** tab, select `GET /posts/:id`, and show the JSON response.
  * **Say:** *"As a Guest, I can filter posts by campus, category, and Vietnam incident date. Looking at the raw API JSON in DevTools, you can verify there is zero `contact_value`, `private_identifier`, or `storage_location` returned—proving `BR-02` and `ADR-005` at the API boundary, not just the UI."*

* **Step 2 — Student A Creates a FOUND Post (`11:00 – 11:45` · 45s)**
  * *[Switch to Window 2A — Student A, already signed in]*
  * **Action:** Click **Đăng bài**, select **Nhặt được đồ (FOUND)**, fill title/campus/category/past incident time, enter a verification question (e.g., *"Móc khóa hình gì?"*), enter a 10-digit phone contact, upload the staged `.png` image, and submit.
  * **Say:** *"Signed in as verified Student A, I create a FOUND post. The backend validates the real PNG bytes via Sharp, strips metadata, stores it in a private Supabase bucket, and publishes immediately as `ACTIVE` with a 60-second signed URL."*

* **Step 3 — Student B Claims → Atomic Accept → Contact Unlock (`11:45 – 13:15` · 1:30)**
  * *[Switch to Window 2B — Student B, already signed in]*
  * **Action:** Open Student A's new post, point out that contact is **not visible**, click **Gửi yêu cầu nhận đồ (Claim)**, answer the verification question, and submit (`PENDING`). Briefly show contact is still unavailable while `PENDING`.
  * *[Switch back to Window 2A — Student A]*
  * **Action:** Open **Bài đăng của tôi → Xem yêu cầu (Claims)**, review Student B's answer, click **Chấp nhận (Accept)** and confirm in the Radix dialog.
  * **Action:** Click **Xem thông tin liên hệ** as Student A (revealing Student B's verified school email), then switch to Window 2B, refresh, and click **Xem thông tin liên hệ** as Student B (revealing Student A's phone number).
  * **Say:** *"While the Claim is pending, contact stays locked. Once Student A accepts, one atomic PostgreSQL transaction marks the post `RESOLVED`, rejects any other pending Claims, and unlocks verified contact exclusively for these two users."*

* **Step 4 — Admin Moderation & Student Ban (`13:15 – 14:15` · 1:00)**
  * *[Switch to Window 3 — Admin, already signed in]*
  * **Action:** Show `/admin` (Moderation Queue for 3-report hidden posts), click **Danh mục** (Categories) and **Yêu cầu thêm trường** (School Requests) briefly, then open **Tài khoản sinh viên (`/admin/users`)**.
  * **Action:** Search a disposable test student account by name/email/student ID, show status & verification info, and *(if using a throwaway test user)* demonstrate the ban modal requiring a mandatory reason—explaining immediate session revocation, hidden posts, and the counterparty cancellation notice.
  * **Say:** *"In the Admin dashboard, we can moderate reported posts, manage categories, approve new universities via Brevo HTTPS email, and—thanks to our PR #97 fix—search and ban offending students directly with a mandatory reason, immediately revoking their active sessions while preserving audit history and without ever exposing private post contacts to Admins."*  
  * *[Switch back to Slide 18]*  
  * **[Transition]** *"That concludes our live demo. I'll pass back to **Kỳ** for our retrospective, AI usage, and closing."*

*(Fallback if Wi-Fi fails: immediately switch to the pre-opened 8m45s video, scrub straight to the Claim acceptance & Admin sections, and narrate live!)*

---

### BLOCK 6 — Đỗ Vĩnh Kỳ (Team Lead — Close) · `14:15 – 15:00` *(0:45)*

#### Slide 18 — Retrospective, AI Usage & Q&A (`14:15 – 15:00` · 45s)
> Thank you, Gia. To wrap up with two key reflections:  
> First, on **Waterfall versus Scrum**: Waterfall's strict PA2–PA4 baselines kept security rules and testing aligned across roles. However, sequential handoffs created idle gaps between deadlines, carried an image-rule conflict from PA2 to PA4, and pushed live email and load discoveries into PA5. With Scrum, we would deploy a vertical slice in Sprint 1 to surface infrastructure risks early and log weekly effort per issue.  
> Second, on **AI Usage**: We logged **16 entries** across Codex, Gemini, Claude, and ChatGPT—never trusting output blindly. Every change passed automated CI and reviews, catching real issues like an AI-generated test fixture using the wrong database role, and prompting me as Team Lead to enforce clear human-verified handoffs instead of raw AI summaries.  
> Thank you for listening—**Team T011** is now ready for your questions.

---

## Quick Q&A Routing Guide (10 Minutes)

| Question Topic | Primary Responder | Key Fact to Cite |
| --- | --- | --- |
| **Contribution 20% / Video handoff / Effort hours** | **Đỗ Vĩnh Kỳ (PM)** | Role-based 20% split across PA0–PA5; BA (Hòa) took over demo video recording under R1 backup; honest that actual hours were untracked. |
| **Requirements / UC-14 Partial / Image & ICT Date rules** | **Huỳnh Thái Hòa (BA)** | 13/13 Must UCs done; UC-14 general inbox deferred by agreed scope; BA Handoff resolved LOST 0–5 / FOUND 1–5 & `incident_at` ICT. |
| **ADRs / Why Modular Monolith / UI Conformance** | **Nguyễn Anh Tá (Arch)** | ADR-001/003/005 keep ACID Claim TX, domain allowlists, and zero contact leak in one testable gateway; 15 Figma screens. |
| **SQL / Concurrency / 3 DB Roles / Brevo / PR #103** | **Nguyễn Gia (Dev)** | Partial unique indexes (`claim_pending_uq`, `claim_accepted_uq`), `lf_api`/`lf_auth`/`lf_catalog`, Brevo HTTPS + outbox, query coalescing. |
| **Test Coverage / Postman R1–R16 / k6 Load / Defects** | **Trần Thiên Phú (Tester)** | 38/38 PA4 cases, 169 unit (100%/99.2% baseline), 45 PG16 integration, 40 Playwright, k6 `2.37s → 0.29s`, DEF-001–003 closed. |
