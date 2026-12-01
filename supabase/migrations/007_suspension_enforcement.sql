-- ============================================================================
-- ReFind — Phase 7, Migration 007: Suspension enforcement
-- ----------------------------------------------------------------------------
-- Until now, profiles.is_suspended was only an admin-managed flag: setting
-- it changed nothing about what the account could do. This migration makes
-- suspension real at the database level (RLS), the same place every other
-- rule in this project is enforced:
--
--   * A suspended NON-ADMIN user can no longer CREATE content:
--       - post a new item report            (item_reports INSERT)
--       - edit their own reports           (item_reports UPDATE-own)
--       - attach private identifying details (item_private_details INSERT)
--       - submit a claim                   (claims INSERT)
--       - upload files (photos / avatars)  (storage.objects INSERT)
--   * Everything else is untouched: the user can still log in, read
--     everything they could read before, and all of their existing
--     reports / claims / files stay exactly as they were. Unsuspending
--     the account restores full access immediately — no data is deleted
--     or hidden by suspension.
--   * ADMINS ARE NEVER BLOCKED: the helper returns false for role
--     'admin' even if an admin row somehow carries is_suspended = true,
--     so a suspension flag can never lock the moderators out.
--
-- Implementation: one helper, public.current_user_is_blocked(), plus
-- drop-and-recreate of the five affected policies with a single extra
-- condition `and not public.current_user_is_blocked()`. Every other part
-- of each policy (name, table, command, roles, expressions) is copied
-- EXACTLY from migrations 003 / 004.
--
-- For the UPDATE policy the extra condition goes in WITH CHECK (not
-- USING): the suspended user's own rows still match the policy, but any
-- attempted write is rejected with an RLS error the app can surface,
-- instead of silently updating zero rows.
--
-- This file is idempotent (create or replace + drop policy if exists)
-- and safe to re-run.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Helper — true when the signed-in user's profile is suspended AND the
-- user is not an admin. SECURITY DEFINER (like is_admin() in 002) so it
-- can read profiles without recursive RLS evaluation inside policies.
-- Null-safe: no signed-in user or no profile row -> false (not blocked);
-- anon callers are already refused by the policies' role checks anyway.
-- ----------------------------------------------------------------------------
create or replace function public.current_user_is_blocked()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and is_suspended = true
      and role <> 'admin'
  );
$$;

-- ============================================================================
-- item_reports — INSERT (was: item_reports_insert_own in 003)
-- ============================================================================
drop policy if exists item_reports_insert_own on public.item_reports;
create policy item_reports_insert_own
  on public.item_reports
  for insert
  to authenticated
  with check (user_id = auth.uid() and not public.current_user_is_blocked());

-- ============================================================================
-- item_reports — UPDATE own (was: item_reports_update_own in 003)
-- ============================================================================
drop policy if exists item_reports_update_own on public.item_reports;
create policy item_reports_update_own
  on public.item_reports
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and not public.current_user_is_blocked());

-- ============================================================================
-- item_private_details — INSERT (was: item_private_details_insert_owner_admin
-- in 003). The block condition is ANDed with the whole original expression:
-- the helper is already false for admins, so admin inserts keep working.
-- ============================================================================
drop policy if exists item_private_details_insert_owner_admin on public.item_private_details;
create policy item_private_details_insert_owner_admin
  on public.item_private_details
  for insert
  to authenticated
  with check (
    (
      public.is_admin()
      or exists (
        select 1
        from public.item_reports r
        where r.id = item_private_details.item_report_id
          and r.user_id = auth.uid()
      )
    )
    and not public.current_user_is_blocked()
  );

-- ============================================================================
-- claims — INSERT (was: claims_insert_claimant_not_owner in 003)
-- ============================================================================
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
    and not public.current_user_is_blocked()
  );

-- ============================================================================
-- storage.objects — INSERT / upload (was: storage_insert_own_folder_refind
-- in 004). Covers both buckets (item-images + avatars): a suspended user
-- cannot upload new photos until unsuspended. Existing files are
-- unaffected (SELECT / UPDATE / DELETE policies are unchanged).
-- ============================================================================
drop policy if exists storage_insert_own_folder_refind on storage.objects;
create policy storage_insert_own_folder_refind
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id in ('item-images', 'avatars')
    and (storage.foldername(name))[1] = auth.uid()::text
    and not public.current_user_is_blocked()
  );
