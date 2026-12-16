# Lost and Found user guide

**PA5 preview (untagged deployment candidate):** the public deployment is available
at [lostandfound-henna-six.vercel.app](https://lostandfound-henna-six.vercel.app).
The API is hosted at [lostandfound-45jc.onrender.com](https://lostandfound-45jc.onrender.com/health).
The public deployment evidence identifies backend commit `bd11a30`; a Vercel
source SHA, approved release tag and formal release version have not been
recorded. The current implementation also includes later fixes in PRs 92 and 97,
but the deployment record does not show those changes deployed. Public workflow
checks are limited to those listed in the
[deployment verification record](deployment/public-verification.md).

Browse and search is available without an account. Registration, posting, Claim
and Admin actions require appropriately configured accounts; use only credentials
provided privately by the project team. No shared demo password is published here.

## Supported setup

The supported development setup uses Node.js 24 LTS, npm and a Supabase
development project with PostgreSQL, Auth and Storage. An operator must
configure the environment, apply migrations, provision database roles, seed
the catalogue and create the private storage buckets before starting the app.
Follow the [repository setup instructions](../README.md); never commit `.env`
or put server secrets in frontend configuration.

For local development, configure the backend and Supabase project using the
[repository setup instructions](../README.md), then run these commands from the
repository root in separate PowerShell terminals:

```powershell
npm ci
npm --prefix src/frontend ci
npm run dev
```

In the second terminal, start the frontend:

```powershell
npm run dev:frontend
```

Open <http://127.0.0.1:5173>. The frontend forwards API requests to the local
Express service. Hosted deployment configuration and environment requirements
are documented in the [deployment guide](deployment/README.md). Never commit
`.env` or put server secrets in frontend configuration.

## Register and sign in

1. Choose **Register** and enter your name, password and email from an approved
   school domain.
2. Open the verification message and follow its link. If it does not arrive,
   use **Resend verification**. Sign-in requires a verified, active account.
3. Choose **Login** and enter the verified account credentials. Use **Logout**
   when finished; it revokes the current session.

Real verification messages require Supabase Auth email/SMTP configuration and
a real inbox check. Admin accounts are created by an operator for an existing
verified account; there is no public Admin registration.

## Browse and search

Use the home page to search by keyword and combine post type, campus, category
and incident-date filters. The selected date range uses Vietnam local calendar
dates and filters when the incident happened, not when the post was created.
Open a result to see its public details. Contact information is not shown on
public search results or post details.

![Home page at mobile width](frontend/evidence/home-360.png)

## Create and manage posts

1. Sign in, choose **Create post**, then select **Lost** or **Found**.
2. Enter the item details, campus, category, incident time and a valid contact
   method (10-digit phone number or email). A future incident time is not
   accepted.
3. Add JPG/PNG images no larger than 5 MiB each: Lost posts allow 0--5 images;
   Found posts require 1--5 images and a verification question.
4. Submit the post. It becomes public as **Active**; it is not held for
   pre-publication Admin approval.

From **Bài đăng của tôi**, open your post to edit, resolve or delete it while it
is Active. Editing retains the saved contact and private identifying details;
you can update them in the form. Saving keeps the images retained in the form.
Resolving or deleting ends new Claims on the post.

![Post form at mobile width](frontend/evidence/post-form-360.png)

## Claims and contact

Open another user's Active post and submit a Claim. For a Found post, answer
its verification question. For a Lost post, provide a message or evidence as
requested by the form. You cannot Claim your own post or submit a duplicate
pending Claim.

The post owner reviews Claims from the post's Claim page and chooses **Chấp nhận**
or **Từ chối**. Acceptance resolves the post and rejects its other pending
Claims. Contact is available only to the post owner and accepted claimant,
through the explicit **Xem thông tin liên hệ** action. Admins do not get a contact
access bypass.

You can revisit submitted requests under **Yêu cầu của tôi**. There is no general
notification inbox. When an account ban cancels a pending Claim, the affected
party sees an in-app cancellation notice; other updates remain available in post
and Claim history.

## Admin workflows

Admin pages require an operator-assigned Admin role:

- **Moderation:** inspect reported posts, then choose **Keep** or **Remove**.
  Three distinct users reporting a post hides it from public search and queues
  it for review. Removal requires a reason.
- **Accounts:** ban an offending account with a reason. The action revokes its
  active application sessions. There is no public unban action.
- **Student accounts:** search by name, school email or student ID; view
  verification/lock status and ban a student with a reason. A ban hides that
  student's posts and cancels pending Claims while preserving history.
- **Categories:** create, edit, hide or show item categories.
- **School requests:** review public requests; approve with a unique school
  code or reject with a reason. The decision remains recorded if result email
  delivery fails; an operator must configure and verify the mail integration.

![Admin moderation queue](frontend/evidence/admin-1366.png)

## Release notes

- **Version:** PA5 preview; no version tag or release approval recorded.
- **Public deployment:** backend commit `bd11a30` is shown in the Render record.
  The frontend bundle matched a local build of that commit, but the Vercel SHA
  is not recorded. The guide's later code updates from PRs 92 and 97 have not
  been verified on the public deployment.
- **Implemented:** registration and verified login, lost/found posts, search,
  post management, Claim review, reporting, moderation, categories, school
  requests and Admin account workflows. Recent candidate changes include
  preserved private fields during post editing (PR 92), Vietnamese interface
  text (PR 94), and searchable student accounts with ban/cancellation notices
  (PR 97). See the PA5
  [feature status matrix](../pa/PA5/src_latex/sections/02-implementation.tex)
  for status and evidence per use case.
- **Tester update:** PR 98 reports selected TC-NF-03/06/08/09/11 and TC-06
  checklist work. The PR is approved but still open; the shared execution log
  does not yet contain a complete run summary or exit-criteria result.
- **Known limitations:** production signup verification has a callback redirect
  issue (the email link returned to localhost in the recorded run); retest after
  the provider URL/template configuration is corrected (UC-01 Partial). The
  general notification inbox is omitted, although ban-related Claim cancellation
  notices are implemented (UC-14 Partial). School-decision email requires
  provider setup and real inbox verification (UC-13 Partial). OCR student-card scanning
  (UC-15) and AI Smart Matching (FR-11) are not implemented. Automated
  screenshots use synthetic fixtures and are not independent Tester/Designer
  acceptance.
- **Requirements:** Node.js 24 LTS and npm; hosted operation also requires
  configured Supabase PostgreSQL, Auth, Storage, restricted database roles,
  private image buckets, CORS and email settings as applicable. Refer to the
  [setup guide](../README.md).

See [frontend verification](frontend/verification.md) and the
[public deployment record](deployment/public-verification.md) for the evidence
scope and its limits.
