# ReFind — Test Report

**Project:** ReFind – A Cloud-Based Lost and Found Portal ("Lost Something? ReFind It!")
**Course:** 7th-semester Software Engineering — Cloud Computing, Islamia University Bahawalpur (IUB)
**Stack under test:** React + TypeScript + Vite + Tailwind CSS frontend; Supabase (Auth, PostgreSQL, Storage, Realtime, Row Level Security) as the cloud backend.

## Test environment

- **Live cloud environment:** the real Supabase project (PostgreSQL database, Auth, Storage buckets `item-images` / `avatars`), exercised end-to-end through the same public REST/Auth APIs the frontend uses, with real test accounts playing the roles of item owner, claimant, and (after SQL promotion of the owner account) admin.
- **Local validation environment:** the Phase 2 SQL migrations (001–006) were additionally executed against a local PostgreSQL instance with minimal Supabase stubs (auth/storage schemas) to prove the SQL runs cleanly and idempotently from scratch before it was applied to the live project.
- **Frontend:** production build (`npm run build` — TypeScript + Vite) served locally; every route checked for a successful response.

Every result below marked **Pass** was actually executed and observed — either against the live Supabase project or, where noted, in the local validation database. Nothing in this report is assumed or copied from the design documents.

## Test cases

### Database & Row Level Security (Phase 2, re-verified in Phases 4–6)

| ID | Area | Test case | Expected | Result |
|---|---|---|---|---|
| DB-01 | RLS / privacy | Anonymous visitor queries `item_private_details` | Zero rows visible — private identifying details are never public | Pass |
| DB-02 | RLS / privacy | Report owner reads their own `item_private_details` row | The owner (and only the owner / an admin) can read it | Pass |
| DB-03 | RLS / security | Signed-in user tries to set their own profile `role` to `admin` | Rejected by the guard trigger; role stays `user` | Pass |
| DB-04 | RLS / security | Signed-in user tries to suspend another user's profile | Zero rows updated; target account unchanged | Pass |
| DB-05 | Storage | User uploads a file into another user's storage folder | Rejected — uploads are only allowed inside the uploader's own user-id folder | Pass |
| DB-06 | Database | Second pending claim by the same user on the same item | Rejected with HTTP 409 — the partial unique index allows only one pending claim per user per item | Pass |
| DB-07 | SQL quality | Migrations 001–006 applied twice in a row (local validation DB) | Clean, idempotent re-run with no errors | Pass |

### Authentication & profiles (Phase 3)

| ID | Area | Test case | Expected | Result |
|---|---|---|---|---|
| AU-01 | Auth | Sign up with a new email | Account created with an instant session (email confirmation OFF, decision D1) | Pass |
| AU-02 | Auth / trigger | Profile row after signup | A `profiles` row is auto-created by the database trigger, with the full name from signup and role `user` | Pass |
| AU-03 | Auth | Login with correct credentials | Login succeeds (HTTP 200) and a session is issued | Pass |
| AU-04 | Auth | Login with a wrong password | Rejected with `invalid_credentials`; no session | Pass |

### Item reports (Phase 4)

| ID | Area | Test case | Expected | Result |
|---|---|---|---|---|
| IT-01 | Items | Signed-in user creates a lost report | Report created (HTTP 201) with status `active` | Pass |
| IT-02 | Items | Signed-in user creates a found report | Report created (HTTP 201) with status `active` | Pass |
| IT-03 | Items / privacy | Private identifying details submitted with a report | Stored only in `item_private_details`, never on the public report | Pass |
| IT-04 | Items | Anonymous visitor browses reports | Both test reports are publicly readable — browse works without login | Pass |
| IT-05 | Items / categories | Category list loads from the database | All 9 seeded categories returned | Pass |

### Claims (Phase 5)

| ID | Area | Test case | Expected | Result |
|---|---|---|---|---|
| CL-01 | Claims | A second user claims someone else's found item | Claim created (HTTP 201) with status `pending` | Pass |
| CL-02 | Claims | Same user submits a second claim on the same item | Blocked (HTTP 409, duplicate pending claim) | Pass |
| CL-03 | Claims / RLS | Claimant reads their own claims; item reporter reads claims on their item | Both can read the claim (reporter is view-only, decision D5) | Pass |
| CL-04 | Claims / RLS | Anonymous visitor queries claims | Zero claims visible | Pass |
| CL-05 | Claims / security | Claimant tries to approve their own claim | Zero rows updated — claim status changes are admin-only; claim stays `pending` | Pass |
| CL-06 | Claims / rules | User tries to claim their own item | Refused by the RLS insert policy | Pass |

### Notifications (Phase 5)

| ID | Area | Test case | Expected | Result |
|---|---|---|---|---|
| NT-01 | Notifications | Claim submitted on a report | The item's reporter receives a "New claim submitted" notification, created by the database trigger | Pass |
| NT-02 | Notifications | Claim approved by admin | The claimant receives a "Your claim was approved" notification | Pass |
| NT-03 | Notifications | Claim completed by admin | The claimant receives a "Your claim was completed" notification | Pass |
| NT-04 | Notifications | Claimant's inbox before any admin decision | No notification about their own claim — notifications go to the other party | Pass |

### Admin (Phase 6)

| ID | Area | Test case | Expected | Result |
|---|---|---|---|---|
| AD-01 | Admin | Promote an account with `update profiles set role = 'admin'` in the SQL Editor | The account's role becomes `admin` (the only way to create an admin) | Pass |
| AD-02 | Admin / privacy | Admin reads a claim's private verification details | Visible to the admin in the Manage Claims review section — the only screen that renders them | Pass |
| AD-03 | Admin | Admin approves the pending claim | Claim becomes `approved`, `reviewed_by` is recorded, and the item's status flips to `claimed` (publicly visible) | Pass |
| AD-04 | Admin | Admin marks the approved claim completed | Claim becomes `completed` and the item's status flips to `returned` | Pass |
| AD-05 | Admin / security | Non-admin tries to delete another user's report | Zero rows deleted; the report still exists | Pass |
| AD-06 | Admin / security | Non-admin tries to change a claim's status or another user's suspension flag | Blocked by RLS (see CL-05, DB-04) | Pass |

### Frontend quality (Phase 7 sweep)

| ID | Area | Test case | Expected | Result |
|---|---|---|---|---|
| FE-01 | Build | `npm run build` (TypeScript + Vite production build) | Builds with no type errors | Pass |
| FE-02 | Lint | `npm run lint` (oxlint) | 0 errors (18 pre-existing advisory warnings, unchanged from Phase 6) | Pass |
| FE-03 | Routing | All 21 app routes requested from the built app | Every route returns HTTP 200 (SPA); an unknown path renders the 404 "Page Not Found" page via the catch-all route | Pass |
| FE-04 | Accessibility | Form inputs checked for associated `<label>` / `aria-label` | All form controls labelled — four missing `aria-label`s found and fixed in this phase (admin report/user search boxes, two hidden file inputs) | Pass |
| FE-05 | Responsive | Layout classes reviewed on all main pages | Cards/grids adapt at `sm:`/`lg:` breakpoints, sidebars collapse on small screens, viewport meta present; no desktop-only pages (no HTML tables are used) | Pass |
| FE-06 | Hygiene | Source scanned for stale placeholder copy and leaked keys | No "coming in Phase" placeholder text is rendered anywhere (the unused Phase 1 `PlaceholderPage` component was removed); zero occurrences of the publishable key or project ref in `src/` | Pass |

### Suspension enforcement (Phase 7, migration 007 — applied live)

| ID | Area | Test case | Expected | Result |
|---|---|---|---|---|
| SU-01 | Suspension | Baseline: regular user creates a report | Report created (HTTP 201) | Pass |
| SU-02 | Suspension | Admin sets the user's `is_suspended = true` | Profile updated by admin | Pass |
| SU-03 | Suspension | Suspended user tries to create a report | Blocked by RLS (HTTP 403) | Pass |
| SU-04 | Suspension | Suspended user tries to submit a claim | Blocked by RLS (HTTP 403) | Pass |
| SU-05 | Suspension | Suspended user tries to edit their own existing report | Blocked by RLS (HTTP 403) | Pass |
| SU-06 | Suspension | Suspended user reads their own reports | Reads still work — suspension blocks creating, not viewing | Pass |
| SU-07 | Suspension | Admin unsuspends the user; user creates a report again | Report created (HTTP 201) — access fully restored | Pass |

A consolidated regression run after migration 007 (public browsing, category list, keyword search, anonymous write rejection, plus the suspension cycle above) passed **15/15 checks** against the live project.

## Known limitations

- **Migration 007 validation note:** before being applied, 007 was verified by a line-by-line manual re-read against migrations 003/004 (whose policy definitions it copies exactly), because no local PostgreSQL was available on the test machine at that point. It has since been applied to the live project and proven by the SU-01…SU-07 tests above.
- **Email confirmation is OFF** during development/testing (decision D1), so new accounts are active immediately. It is a single Supabase dashboard toggle and needs no code change to enable later.
- **Free-tier Supabase pauses on inactivity.** The project may take a short while to respond after idle periods (observed once during testing: a few minutes of timeouts, then normal service). Open the project a few minutes before a presentation.
- **Realtime** notification delivery is verified at the data layer (trigger-created rows, correct recipients) and the UI subscription is implemented (`useNotifications` hook: navbar/sidebar unread badges, live list updates); a two-browser live-push demo was not part of the automated checks.
- **SPA routing note:** because ReFind is a single-page app, unknown URLs return the app shell with HTTP 200 and the 404 page is rendered client-side by the catch-all route — standard behaviour for this architecture (and for the Phase 8 Vercel deployment, which will use the same fallback).

## Summary

All functional and security test cases executed so far pass, including the full end-to-end lifecycle — **report → claim → admin approval → item claimed → handover completed → item returned** — with notifications delivered to the right users at each step and private data (identifying details, claim proof) never exposed to the public, to other users, or to anonymous visitors.
