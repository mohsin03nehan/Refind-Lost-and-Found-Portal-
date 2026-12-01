# ReFind — A Cloud-Based Lost and Found Portal

**Tagline:** "Lost Something? ReFind It!"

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
| Hosting (Phase 8) | Vercel |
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

The database is created with SQL migration files that live in `supabase/migrations/` — **these arrive in Phase 2** (schema, profiles trigger, RLS policies, storage buckets/policies, notification triggers, and the 9 seeded categories). Until then, the app runs with placeholder pages and no database tables are required.

Settled project decisions:

- **Email confirmation is OFF** during development/testing (Supabase → Authentication settings), so test accounts work instantly. It can be switched ON later from the dashboard with no code change.
- **Identifying details** are stored in a separate private table (`item_private_details`) with strict RLS — never on public pages.
- **Claims are operated by an admin only** — finders and claimants can view claim status but cannot approve/reject.

## Folder Structure

```
├── index.html
├── .env.example            # placeholder env vars only — no real keys
├── public/
├── supabase/migrations/    # Phase 2 (not yet added)
└── src/
    ├── main.tsx
    ├── App.tsx             # router + route guards
    ├── index.css           # Tailwind v4 theme (brand colors + fonts)
    ├── lib/
    │   ├── supabaseClient.ts   # single Supabase client, from env vars
    │   └── constants.ts        # 9 brief categories, status labels/colors
    ├── types/
    │   └── database.ts         # Profile, Category, ItemReport,
    │                           # ItemPrivateDetails, Claim, Notification
    ├── context/
    │   └── AuthContext.tsx     # session, profile, role, signOut
    ├── components/
    │   ├── layout/   # Navbar, Footer, PublicLayout, DashboardLayout, AdminLayout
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

## Deployment

Frontend hosting on **Vercel** is set up in **Phase 8**: import this GitHub repository in Vercel, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables there, and add the Vercel domain to the Supabase Auth redirect URLs.

## Development Roadmap / Status

| Phase | Scope | Status |
|---|---|---|
| 0 | Pre-development plan (understanding, architecture, schema, roadmap) | ✅ Done |
| 1 | Project setup — scaffold, theme, router, layouts, placeholder pages | ✅ Done |
| 2 | Supabase database — SQL migrations, RLS, storage, seed categories | ⏳ Pending |
| 3 | Authentication + user profile | ⏳ Pending |
| 4 | Item reports — report lost/found, browse, search/filter, item details | ⏳ Pending |
| 5 | Claims + notifications (Realtime) + user dashboard | ⏳ Pending |
| 6 | Admin dashboard — users, reports, claims | ⏳ Pending |
| 7 | Testing (full journey + cross-user privacy checks) and polish | ⏳ Pending |
| 8 | Vercel deployment + final documentation | ⏳ Pending |

## License

MIT — see [LICENSE](./LICENSE).
