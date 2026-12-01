-- ============================================================================
-- ReFind — Phase 2, Migration 002: Admin helper, auto-profile, role guard
-- ----------------------------------------------------------------------------
-- 1. public.is_admin()          — helper used by RLS policies (003) and by
--                                 the privileged-field guard below. Defined
--                                 HERE (before 003) so file order is safe.
-- 2. public.handle_new_user()   — creates a profiles row for every new
--                                 auth.users row, so a profile can never
--                                 be missing.
-- 3. protect_profile_privileged_fields — a signed-in non-admin can never
--                                 change their own (or anyone's) role or
--                                 suspension status, even with a crafted
--                                 request. Admins and trusted server-side
--                                 contexts (auth.uid() is null, e.g. the
--                                 SQL editor / service role) are allowed.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. is_admin() — true when the currently signed-in user has role 'admin'.
--    SECURITY DEFINER so it can read profiles without recursive RLS
--    evaluation when used inside policies on profiles itself.
-- ----------------------------------------------------------------------------
create or replace function public.is_admin()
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
      and role = 'admin'
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. Auto-create a profile on signup.
--    full_name comes from the signup metadata (raw_user_meta_data.full_name);
--    if it is missing/blank, fall back to the part of the email before '@'.
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(new.email, '@', 1)
    ),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 3. Role / suspension self-escalation guard.
-- ----------------------------------------------------------------------------
create or replace function public.protect_profile_privileged_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.role is distinct from old.role
      or new.is_suspended is distinct from old.is_suspended)
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Only administrators can change role or suspension status';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_privileged_fields on public.profiles;
create trigger trg_protect_profile_privileged_fields
  before update on public.profiles
  for each row execute function public.protect_profile_privileged_fields();
