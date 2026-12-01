-- ============================================================================
-- ReFind — Phase 2, Migration 004: Storage buckets + policies
-- ----------------------------------------------------------------------------
-- Buckets (both public-read, so item photos can be shown on public pages
-- by URL — the same model as the plan's image_url on item_reports):
--   * item-images — photos of lost/found items
--   * avatars     — profile pictures
--
-- Write rule: a signed-in user can upload / update / delete ONLY inside a
-- folder named with their own user id, i.e. paths like
--   item-images/<auth.uid()>/photo.jpg
-- Admins can manage any file in these two buckets (moderation).
-- ============================================================================

insert into storage.buckets (id, name, public)
values
  ('item-images', 'item-images', true),
  ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Public read for both buckets.
drop policy if exists storage_public_read_refind_buckets on storage.objects;
create policy storage_public_read_refind_buckets
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id in ('item-images', 'avatars'));

-- Upload only into your own user-id folder.
drop policy if exists storage_insert_own_folder_refind on storage.objects;
create policy storage_insert_own_folder_refind
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id in ('item-images', 'avatars')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Update only files in your own user-id folder.
drop policy if exists storage_update_own_folder_refind on storage.objects;
create policy storage_update_own_folder_refind
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id in ('item-images', 'avatars')
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id in ('item-images', 'avatars')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Delete only files in your own user-id folder.
drop policy if exists storage_delete_own_folder_refind on storage.objects;
create policy storage_delete_own_folder_refind
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id in ('item-images', 'avatars')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Admins can manage any file in these buckets (moderation).
drop policy if exists storage_admin_all_refind_buckets on storage.objects;
create policy storage_admin_all_refind_buckets
  on storage.objects
  for all
  to authenticated
  using (
    bucket_id in ('item-images', 'avatars')
    and public.is_admin()
  )
  with check (
    bucket_id in ('item-images', 'avatars')
    and public.is_admin()
  );
