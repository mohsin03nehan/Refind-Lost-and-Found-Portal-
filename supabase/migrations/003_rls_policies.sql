-- ============================================================================
-- ReFind — Phase 2, Migration 003: Grants + Row Level Security policies
-- ----------------------------------------------------------------------------
-- Security model (enforced HERE, in the database — never only in the UI):
--   * profiles          — readable by signed-in users (names/avatars are
--                         needed on item pages); users update only their
--                         own row; role/is_suspended changes are blocked
--                         for non-admins by the trigger in 002; delete is
--                         admin-only.
--   * categories        — public read; writes admin-only.
--   * item_reports      — public read except admin-removed reports;
--                         write only your own; admin can moderate any.
--   * item_private_details — owner of the linked report or admin ONLY.
--                         No anon access, no general authenticated access.
--   * claims            — visible to claimant, the item's reporter
--                         (view-only) and admins; a user cannot claim
--                         their own item; STATUS CHANGES ARE ADMIN ONLY
--                         (decision D5).
--   * notifications     — read/update your own only; there is NO insert
--                         policy for users: notifications are created by
--                         the security-definer triggers in 005, so the
--                         frontend can never forge one.
--
-- GRANTs are written explicitly (not left to project defaults) so this
-- schema behaves identically on any Supabase project regardless of its
-- "Data API / automatically expose tables" settings. Grants only open
-- the door to the RLS check — the policies below decide every row.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Enable RLS on every application table.
-- ----------------------------------------------------------------------------
alter table public.profiles            enable row level security;
alter table public.categories          enable row level security;
alter table public.item_reports        enable row level security;
alter table public.item_private_details enable row level security;
alter table public.claims              enable row level security;
alter table public.notifications       enable row level security;

-- ----------------------------------------------------------------------------
-- Grants.
-- ----------------------------------------------------------------------------
grant select, insert, update, delete
  on public.profiles, public.categories, public.item_reports,
     public.item_private_details, public.claims, public.notifications
  to authenticated;

grant select on public.categories, public.item_reports to anon;

grant all privileges
  on public.profiles, public.categories, public.item_reports,
     public.item_private_details, public.claims, public.notifications
  to service_role;

-- ============================================================================
-- profiles
-- ----------------------------------------------------------------------------
-- WARNING (column discipline): this SELECT policy is row-level, so it
-- returns whole rows. Public-facing queries in the frontend services
-- layer must therefore select ONLY safe columns (id, full_name,
-- avatar_url) when showing reporter info. phone and email must never be
-- selected by public-facing queries — they are for the profile owner
-- (own-row fetch) and admins only.
-- ============================================================================
drop policy if exists profiles_select_authenticated on public.profiles;
create policy profiles_select_authenticated
  on public.profiles
  for select
  to authenticated
  using (true);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin
  on public.profiles
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists profiles_delete_admin on public.profiles;
create policy profiles_delete_admin
  on public.profiles
  for delete
  to authenticated
  using (public.is_admin());

-- No INSERT policy on purpose: profile rows are created only by the
-- handle_new_user() trigger in 002 (security definer), never directly
-- by clients.

-- ============================================================================
-- categories — public read, admin-only writes.
-- ============================================================================
drop policy if exists categories_select_public on public.categories;
create policy categories_select_public
  on public.categories
  for select
  to anon, authenticated
  using (true);

drop policy if exists categories_insert_admin on public.categories;
create policy categories_insert_admin
  on public.categories
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists categories_update_admin on public.categories;
create policy categories_update_admin
  on public.categories
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists categories_delete_admin on public.categories;
create policy categories_delete_admin
  on public.categories
  for delete
  to authenticated
  using (public.is_admin());

-- ============================================================================
-- item_reports — public read (except removed), owner writes, admin all.
-- ============================================================================
drop policy if exists item_reports_select_public on public.item_reports;
create policy item_reports_select_public
  on public.item_reports
  for select
  to anon, authenticated
  using (
    status <> 'removed'
    or user_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists item_reports_insert_own on public.item_reports;
create policy item_reports_insert_own
  on public.item_reports
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists item_reports_update_own on public.item_reports;
create policy item_reports_update_own
  on public.item_reports
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists item_reports_update_admin on public.item_reports;
create policy item_reports_update_admin
  on public.item_reports
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists item_reports_delete_own on public.item_reports;
create policy item_reports_delete_own
  on public.item_reports
  for delete
  to authenticated
  using (user_id = auth.uid());

drop policy if exists item_reports_delete_admin on public.item_reports;
create policy item_reports_delete_admin
  on public.item_reports
  for delete
  to authenticated
  using (public.is_admin());

-- ============================================================================
-- item_private_details — STRICT: only the linked report's owner or an
-- admin. No anon policy exists at all, and no general authenticated one.
-- ============================================================================
drop policy if exists item_private_details_select_owner_admin on public.item_private_details;
create policy item_private_details_select_owner_admin
  on public.item_private_details
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.item_reports r
      where r.id = item_private_details.item_report_id
        and r.user_id = auth.uid()
    )
  );

drop policy if exists item_private_details_insert_owner_admin on public.item_private_details;
create policy item_private_details_insert_owner_admin
  on public.item_private_details
  for insert
  to authenticated
  with check (
    public.is_admin()
    or exists (
      select 1
      from public.item_reports r
      where r.id = item_private_details.item_report_id
        and r.user_id = auth.uid()
    )
  );

drop policy if exists item_private_details_update_owner_admin on public.item_private_details;
create policy item_private_details_update_owner_admin
  on public.item_private_details
  for update
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.item_reports r
      where r.id = item_private_details.item_report_id
        and r.user_id = auth.uid()
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1
      from public.item_reports r
      where r.id = item_private_details.item_report_id
        and r.user_id = auth.uid()
    )
  );

drop policy if exists item_private_details_delete_owner_admin on public.item_private_details;
create policy item_private_details_delete_owner_admin
  on public.item_private_details
  for delete
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.item_reports r
      where r.id = item_private_details.item_report_id
        and r.user_id = auth.uid()
    )
  );

-- ============================================================================
-- claims — claimant / item reporter (view) / admin can read.
-- Insert: you can only claim for yourself, and never your own item.
-- Update (status changes): ADMIN ONLY (decision D5). Delete: admin only.
-- ============================================================================
drop policy if exists claims_select_parties on public.claims;
create policy claims_select_parties
  on public.claims
  for select
  to authenticated
  using (
    claimant_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1
      from public.item_reports r
      where r.id = claims.item_report_id
        and r.user_id = auth.uid()
    )
  );

drop policy if exists claims_insert_claimant_not_owner on public.claims;
create policy claims_insert_claimant_not_owner
  on public.claims
  for insert
  to authenticated
  with check (
    claimant_id = auth.uid()
    and not exists (
      select 1
      from public.item_reports r
      where r.id = claims.item_report_id
        and r.user_id = auth.uid()
    )
  );

drop policy if exists claims_update_admin_only on public.claims;
create policy claims_update_admin_only
  on public.claims
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists claims_delete_admin on public.claims;
create policy claims_delete_admin
  on public.claims
  for delete
  to authenticated
  using (public.is_admin());

-- ============================================================================
-- notifications — your own rows only (read + mark read). Admins can read
-- all (support/moderation). NO insert policy: rows are created only by
-- the security-definer trigger functions in 005, and there is no delete
-- policy for regular users.
-- ============================================================================
drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own
  on public.notifications
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists notifications_select_admin on public.notifications;
create policy notifications_select_admin
  on public.notifications
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own
  on public.notifications
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
