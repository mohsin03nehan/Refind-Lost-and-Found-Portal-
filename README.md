# ReFind — A Cloud-Based Lost and Found Portal

**Tagline:** "Lost Something? ReFind It!"

https://refind-lost-and-found-portal.vercel.app/

ReFind is a centralized online platform that helps people report lost belongings, report found items, search for missing belongings, and submit claims to recover their property — replacing physical notice boards, manual announcements, and scattered social media posts with one organized, secure, and accessible cloud-based platform.

This is an academic project for the 7th-semester Software Engineering subject **Cloud Computing** at Islamia University Bahawalpur (IUB). It demonstrates genuine cloud concepts: cloud authentication, a cloud database, cloud file storage, real-time updates, and Row Level Security — all through Supabase.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React + TypeScript + Vite |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite` plugin), Inter + Poppins fonts |
| Routing | React Router |
| Icons | Lucide React |
| Cloud backend (BaaS) | Supabase — Auth, PostgreSQL, Storage, Realtime, Row Level Security |
| Hosting | Vercel (auto-deploys on every push to `main`) |
| Version control | GitHub |

No MongoDB, no separate Node/Express backend, no paid APIs, no maps/GPS, no AI APIs.

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy the example file and fill in **your own** Supabase project values:

```bash
cp .env.example .env
```

| Variable | Where to find it |
|---|---|
| `VITE_SUPABASE_URL` | Supabase Dashboard → Project Settings → API → Project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase Dashboard → Project Settings → API → publishable (or legacy `anon`) key |

Only the publishable/anon key belongs in the frontend — it is protected by Row Level Security. **Never** put the `service_role` / secret key in the frontend, in `.env`, or in GitHub. Real `.env` files are gitignored; only `.env.example` (placeholders) is committed.

### 3. Run the app

```bash
npm run dev      # local development server
npm run build    # type-check + production build
npm run preview  # preview the production build
```

## Supabase Setup

### Database setup (Phase 2)

The full database is defined in SQL files under `supabase/migrations/`:

| File | Contents |
|---|---|
| `001_schema.sql` | The 6 tables (`profiles`, `categories`, `item_reports`, `item_private_details`, `claims`, `notifications`), `updated_at` triggers, indexes |
| `002_profiles_trigger.sql` | `is_admin()` helper, auto-profile creation on signup, role/suspension self-escalation guard |
| `003_rls_policies.sql` | Grants + Row Level Security policies for all tables |
| `004_storage.sql` | Storage buckets (`item-images`, `avatars`) + storage policies |
| `005_notifications_triggers.sql` | Notification triggers (claims + report status changes) + Realtime publication |
| `006_seed_categories.sql` | The 9 item categories |
| `007_suspension_enforcement.sql` | Phase 7: makes `is_suspended` real — suspended non-admin users can no longer create content (see the Migration 007 note below) |

**To create the database:**

1. Open your Supabase project → **SQL Editor** → **New query**.
2. Paste the combined file **`ReFind-Phase2-Database.sql`** (all six migrations in one file, in order) and click **Run** — *or* run the files in `supabase/migrations/` one by one in order `001` → `006`.
3. Then go to **Authentication → Providers → Email** and turn **OFF** "Confirm email" (decision D1: off during development/testing so test accounts work instantly; it can be turned on later with no code change).
4. Nothing else to create by hand: the storage buckets `item-images` and `avatars` are created by `004_storage.sql`, and the categories are seeded by `006_seed_categories.sql`.

> Status: the Phase 2 SQL is **written** (this repository). It becomes live as soon as it is run in the Supabase project with the steps above — running it is a one-time, one-paste step.

> **Migration 007 (Phase 7) — run this too:** after the Phase 2 setup above, run **`supabase/migrations/007_suspension_enforcement.sql`** in the SQL Editor (a single-paste copy, `ReFind-Phase7-Migration007.sql`, is kept with the project files). It makes account suspension enforceable: a suspended non-admin user can no longer post reports, edit their reports, add private details, submit claims, or upload files — while login, reading, their existing content, and all admin access stay untouched. It is idempotent and safe to re-run.

### Authentication notes (Phase 3)

- Sign up, login, logout, forgot password and reset password are real Supabase Auth flows (`src/services/authService.ts`); profile reads/writes and avatar uploads live in `src/services/profileService.ts`.
- A `profiles` row is created automatically by the database trigger on signup, using the full name sent with the signup request.
- **Email confirmation is OFF** during development/testing (Authentication → Providers → Email), so new accounts can log in immediately. It can be switched ON later from the dashboard with no code change.
- **First admin:** there is no admin signup. Register a normal account in the app, then promote it once in the Supabase SQL Editor: `update profiles set role = 'admin' where email = 'you@example.com';` — see the **Admin (Phase 6)** section below for what the admin dashboard can do.

### Items & browsing (Phase 4)

- Report Lost / Report Found forms, Browse / Lost / Found listings, search + filters, Item Details and My Reports are all real and live in `src/services/itemService.ts` with components in `src/components/items/`.
- **Every list comes from Supabase** — there are no hardcoded item arrays or sample data anywhere. Browse filters live in the URL (`?q=`, `?type=`, `?category=`, `?location=`, `?status=`, `?from=`, `?to=`, `?sort=`), so links can land pre-filtered.
- Item photos upload to the `item-images` Storage bucket inside the uploader's own folder; owners can mark their reports returned/resolved, reopen them, or delete them from **My Reports** (RLS enforces ownership in the database).
- **Private details stay private:** public queries select an explicit safe column list from `item_reports` only. `item_private_details` is written once at report creation (for the owner) and is *never* queried by any public page — browse, search, details and reporter info can never leak identifying details, phone numbers or emails.

### Claims & notifications (Phase 5)

- **Claims** (`src/services/claimService.ts`): on a found item's detail page, a signed-in non-owner can submit a claim with a reason and **private proof of ownership**. Claims are operated by an **admin only** (decision D5) — finders and claimants can view claim status in **My Claims** but there is no approve/reject control for them anywhere in the UI, and RLS refuses status changes from non-admins in the database. One pending claim per person per item is enforced by a partial unique index; claiming your own item is refused by RLS.
- **Private proof stays private:** the claim's `private_verification_details` are written once by the claim form and are *never selected back* by any Phase 5 list or page — the admin reads them in the Phase 6 review screen.
- **Notifications** (`src/services/notificationService.ts` + `src/hooks/useNotifications.ts`): notifications are created **only by the database triggers** (claim submitted → admins + item reporter; claim decided → claimant; report status changed by someone else → owner), so they can never be forged or skipped by the frontend. The Notifications page, the navbar bell and the dashboard sidebar show the live unread count, and **Supabase Realtime** delivers new notifications without a page reload.
- **User Dashboard** (`src/pages/user/Dashboard.tsx`): lost / found / active / resolved-or-returned report counts and pending / approved claim counts are all real `count` queries against Supabase — nothing is hardcoded — alongside recent reports, recent claims and recent notifications.

### Admin (Phase 6)

The admin dashboard (`/admin`, pages in `src/pages/admin/`, data in `src/services/adminService.ts`) is guarded twice: `AdminRoute` in the frontend **and** admin RLS policies in the database, so a non-admin is blocked even with a crafted API request.

**Making the first admin:** there is deliberately no admin sign-up. Register a normal account in the app first, then promote it once in the Supabase **SQL Editor**:

```sql
update profiles set role = 'admin' where email = 'you@example.com';
```

That one line is the *only* way to become an admin. It works from the SQL editor because trusted server-side contexts bypass the self-escalation guard; the same change attempted from the browser by a non-admin is refused by the guard trigger (migration 002) and RLS (migration 003). Afterwards, existing admins can promote/demote further admins from **Manage Users**.

**What an admin can do:**

- **Admin Dashboard** — live platform counts (total users, total / lost / found / active reports, pending claims, recoveries i.e. returned reports, suspended users) plus the working queues: pending claims, latest reports, newest users.
- **Manage Users** — search all users; promote to admin / demote to user; suspend / unsuspend. An admin cannot demote or suspend their own account from this screen.
- **Manage Reports** — moderate *every* report, including `removed` ones the public can no longer see: move a report to any lifecycle status (Active / Claimed / Resolved / Returned / Removed) or delete it permanently (deleting also removes its claims and private identifying details by cascade). Status changes notify the reporter automatically via the database trigger.
- **Manage Claims** — the claim desk (decision D5: **admins are the only people who can operate claims** — finders and claimants can view status but can never approve or reject). Each claim shows the item, claimant, finder, reason and — inside an expandable, clearly marked review section — the claimant's **private verification details**, which are rendered *only* on this screen. **Approve** marks the item as Claimed; **Mark completed** (after handover) marks the claim Completed and the item Returned; **Reject** leaves the item active. Claimants and finders are notified automatically on every decision.

### Testing (Phase 7)

The full test report lives in **[docs/TESTING.md](./docs/TESTING.md)**: test cases and observed results for the database/RLS rules, authentication, item reports, claims, notifications, the admin flows, and a frontend quality sweep (build, lint, all-routes check, form labels, responsive layout). Highlights: private identifying details are invisible to anonymous visitors and other users; role self-escalation, self-approval of claims, and cross-user edits/deletes are all refused by the database; and the complete lifecycle — report → claim → admin approval → item claimed → handover → item returned — was verified end-to-end on the live project, with the right notifications delivered at each step. Known limitations (including migration 007 pending live application) are listed honestly in the report.

Settled project decisions:

- **Email confirmation is OFF** during development/testing (Supabase → Authentication settings), so test accounts work instantly. It can be switched ON later from the dashboard with no code change.
- **Identifying details** are stored in a separate private table (`item_private_details`) with strict RLS — never on public pages.
- **Claims are operated by an admin only** — finders and claimants can view claim status but cannot approve/reject.

## Folder Structure

```
├── index.html
├── .env.example            # placeholder env vars only — no real keys
├── public/
├── supabase/migrations/    # Phase 2 SQL: 001 schema, 002 profile triggers,
│                           # 003 RLS policies, 004 storage, 005 notification
│                           # triggers, 006 seed categories; 007 suspension
│                           # enforcement (Phase 7)
├── docs/TESTING.md         # Phase 7 test report (cases + live results)
├── docs/ReFind-Final-Project-Report.pdf   # final project report (18 pages)
└── src/
    ├── main.tsx
    ├── App.tsx             # router + route guards
    ├── index.css           # Tailwind v4 theme (brand colors + fonts)
    ├── lib/
    │   ├── supabaseClient.ts   # single Supabase client, from env vars
    │   ├── constants.ts        # 9 brief categories, status labels/colors
    │   └── format.ts           # shared date formatting helpers
    ├── types/
    │   └── database.ts         # Profile, Category, ItemReport,
    │                           # ItemPrivateDetails, Claim, Notification
    ├── context/
    │   └── AuthContext.tsx     # session, profile, role, signOut
    ├── hooks/
    │   └── useNotifications.ts # notification list + unread count + Realtime
    ├── services/
    │   ├── authService.ts      # sign up / in / out, password reset + update
    │   ├── profileService.ts   # profile read/update, avatar upload
    │   ├── itemService.ts      # reports CRUD, browse/search, image upload
    │   ├── claimService.ts     # claim submit (admin-only decisions), my claims
    │   ├── notificationService.ts # notifications read/mark-read + Realtime sub
    │   └── adminService.ts   # admin stats, users, report moderation, claim review
    ├── components/
    │   ├── layout/   # Navbar, Footer, PublicLayout, DashboardLayout, AdminLayout
    │   ├── auth/     # AuthCard + shared form banners/fields for auth pages
    │   ├── items/    # ItemCard, ItemFilters, ImageUploader, ReportItemForm
    │   ├── claims/   # ClaimForm (private proof entry — admin decides, D5)
    │   ├── admin/    # ConfirmAction (two-step confirm for admin actions)
    │   ├── notifications/ # NotificationItem (icon per type, mark-read + open item)
    │   ├── dashboard/ # StatCard for the user dashboard counts
    │   └── ui/       # Button, Spinner, EmptyState, StatusBadge, PlaceholderPage
    ├── pages/
    │   ├── public/   # Home, BrowseItems, LostItems, FoundItems, ItemDetails
    │   ├── auth/     # Login, SignUp, ForgotPassword, ResetPassword
    │   ├── user/     # Dashboard, ReportLost, ReportFound, MyReports,
    │   │             # MyClaims, Notifications, ProfileSettings
    │   └── admin/    # AdminDashboard, ManageUsers, ManageReports, ManageClaims
    └── routes/
        ├── ProtectedRoute.tsx  # requires login
        └── AdminRoute.tsx      # requires login + admin role
```

## Design

- Primary Deep Navy `#172B4D`, Accent Teal `#14B8A6`, Background Off-White `#F8FAFC`, Highlight Amber `#F59E0B`, Text Slate `#334155`, Success Light Green `#DCFCE7`
- Inter for body text, Poppins for headings; rounded cards, subtle shadows, responsive layouts for desktop, tablet and mobile
- No fake data and no invented statistics anywhere — homepage counts and listings will always come from real database records, with honest empty states until then
- **Logo:** a location pin with a magnifying-glass lens (finding + location in one mark), in navy/teal — `public/logo.svg`, shown in the navbar, footer and dashboard sidebars; a simplified version (`public/favicon.svg`) is the browser-tab icon
- **Dark / light mode:** a sun/moon toggle in the navbar and sidebars switches the whole app between bright and dark themes; the choice is saved per device (`localStorage`) and the first visit follows the system preference
- **Browser tab title:** "Refind - Lost and Found Portal"; the hero heading ("Lost Something? ReFind It!") is centered at every screen width

## Deployment (Phase 8)

Live app: **https://refind-lost-and-found-portal.vercel.app/** (deployed 2026-12-01; verified live — homepage, SPA deep links, and the production bundle connected to the real Supabase project)

The frontend is hosted on **Vercel**, connected to this GitHub repository. The repo root contains a `vercel.json` (Vite framework, `npm run build`, output `dist`, SPA rewrite of all routes to `index.html`), so the import needs almost no manual settings.

### Deploy steps (project owner)

1. Go to [vercel.com](https://vercel.com) and choose **Continue with GitHub**.
2. **Add New… → Project** and import **`Refind-Lost-and-Found-Portal-`**.
3. Confirm the build settings (all come from `vercel.json`): Framework preset **Vite** (auto-detected), Root Directory `./` (repo root), Build Command `npm run build`, Output Directory `dist`.
4. Add the **Environment Variables** (Production):
   - `VITE_SUPABASE_URL` = your Supabase **Project URL**
   - `VITE_SUPABASE_ANON_KEY` = your Supabase **publishable key**

   Both values are in Supabase under **Project Settings → API**. ⚠️ **Use the PUBLISHABLE / anon key only — NEVER the `service_role` key.** The publishable key is safe in the frontend because Row Level Security protects every table; the `service_role` key bypasses all security and must never leave the Supabase dashboard.
5. Click **Deploy** and copy the production URL when the build finishes.

### After deploying — Supabase redirect URLs

So that password-reset and email links land on the deployed app, go to Supabase → **Authentication → URL Configuration**:

- Set **Site URL** to your Vercel production URL.
- Under **Redirect URLs**, add `https://<your-vercel-domain>/**`.
- Keep the existing `localhost` entries — they are still used for local development.

### Post-deploy checklist

- [ ] Open the live URL — homepage loads with real data
- [ ] Sign up a test account on the live site
- [ ] Report a lost or found item
- [ ] Submit a claim from a second account
- [ ] Approve the claim as admin and confirm the item status + notifications update

> **Auto-deploy:** every push to `main` on GitHub automatically triggers a new Vercel deployment — no manual redeploy needed.

## Development Roadmap / Status

| Phase | Scope | Status |
|---|---|---|
| 0 | Pre-development plan (understanding, architecture, schema, roadmap) | ✅ Done |
| 1 | Project setup — scaffold, theme, router, layouts, placeholder pages | ✅ Done |
| 2 | Supabase database — SQL migrations, RLS, storage, seed categories | ✅ Done — SQL run in the Supabase project (see Database setup above) |
| 3 | Authentication + user profile — real sign up / login / logout / forgot + reset password, profile settings with avatar upload | ✅ Done |
| 4 | Item reports — report lost/found, browse, search/filter, item details | ✅ Done |
| 5 | Claims + notifications (Realtime) + user dashboard | ✅ Done |
| 6 | Admin dashboard — users, reports, claims | ✅ Done |
| 7 | Testing (full journey + cross-user privacy checks) and polish | ✅ Done — quality sweep, test report (docs/TESTING.md), migration 007 applied live; consolidated regression 15/15 passed incl. the suspension cycle |
| 8 | Vercel deployment + final documentation | ✅ Done — live at https://refind-lost-and-found-portal.vercel.app/ (auto-deploys on every push to main) |
| — | Design update (post-deployment polish) | ✅ Done (2026-12-02) — ReFind logo + favicon, dark/light mode toggle, centered hero, browser tab title "Refind - Lost and Found Portal", footer text cleanup |

## Project Report

The **Final Project Report** (18 pages, PDF) is included in this repository: [docs/ReFind-Final-Project-Report.pdf](./docs/ReFind-Final-Project-Report.pdf) — introduction, requirements, system & database design, implementation, cloud concepts applied, testing results and deployment. Detailed test cases live in [docs/TESTING.md](./docs/TESTING.md).

## License

MIT — see [LICENSE](./LICENSE).
