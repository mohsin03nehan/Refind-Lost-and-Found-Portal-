-- ============================================================================
-- ReFind — Phase 2, Migration 001: Core schema
-- ----------------------------------------------------------------------------
-- Creates the six application tables (profiles, categories, item_reports,
-- item_private_details, claims, notifications), the shared updated_at
-- trigger function, updated_at triggers, and all search/lookup indexes.
--
-- Run order: 001 -> 002 -> 003 -> 004 -> 005 -> 006
-- (or paste the combined ReFind-Phase2-Database.sql file once instead).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- profiles — one row per authenticated user (id mirrors auth.users).
-- Auto-created by the trigger in 002_profiles_trigger.sql.
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  full_name    text not null,
  email        text not null unique,
  phone        text,
  avatar_url   text,
  role         text not null default 'user'
               check (role in ('user', 'admin')),
  is_suspended boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- categories — reference data, seeded in 006_seed_categories.sql.
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  description text,
  created_at  timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- item_reports — public lost/found reports.
-- NOTE: sensitive identifying details are NOT stored here — they live in
-- item_private_details (decision D2) so public queries can never leak them.
-- ----------------------------------------------------------------------------
create table if not exists public.item_reports (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  title       text not null,
  description text not null,
  category_id uuid not null references public.categories (id) on delete restrict,
  report_type text not null
              check (report_type in ('lost', 'found')),
  item_date   date not null,
  location    text not null, -- text only — no GPS / maps
  image_url   text,
  status      text not null default 'active'
              check (status in ('active', 'claimed', 'resolved', 'returned', 'removed')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- item_private_details — SEPARATE private table (decision D2).
-- One row per report. RLS (003) restricts every operation to the report's
-- owner and admins. No public or general authenticated access at all.
-- ----------------------------------------------------------------------------
create table if not exists public.item_private_details (
  id                  uuid primary key default gen_random_uuid(),
  item_report_id      uuid not null unique
                      references public.item_reports (id) on delete cascade,
  identifying_details text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- claims — a user's claim on an item report.
-- Status is changed by an ADMIN ONLY (decision D5); enforced in 003.
-- "Claimant cannot claim their own item" is a cross-table rule, so it is
-- enforced in the claims INSERT policy in 003, not a CHECK here.
-- ----------------------------------------------------------------------------
create table if not exists public.claims (
  id                           uuid primary key default gen_random_uuid(),
  item_report_id               uuid not null
                               references public.item_reports (id) on delete cascade,
  claimant_id                  uuid not null
                               references public.profiles (id) on delete cascade,
  reason                       text not null,
  private_verification_details text not null, -- never public (see 003)
  status                       text not null default 'pending'
                               check (status in ('pending', 'approved', 'rejected', 'completed')),
  reviewed_by                  uuid references public.profiles (id) on delete set null,
  reviewed_at                  timestamptz,
  created_at                   timestamptz not null default now(),
  updated_at                   timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- notifications — created by DB triggers (005), never directly by users.
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.profiles (id) on delete cascade,
  title             text not null,
  message           text not null,
  notification_type text not null,
  related_report_id uuid references public.item_reports (id) on delete set null,
  related_claim_id  uuid references public.claims (id) on delete set null,
  is_read           boolean not null default false,
  created_at        timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Shared updated_at maintenance.
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_item_reports_updated_at on public.item_reports;
create trigger trg_item_reports_updated_at
  before update on public.item_reports
  for each row execute function public.set_updated_at();

drop trigger if exists trg_item_private_details_updated_at on public.item_private_details;
create trigger trg_item_private_details_updated_at
  before update on public.item_private_details
  for each row execute function public.set_updated_at();

drop trigger if exists trg_claims_updated_at on public.claims;
create trigger trg_claims_updated_at
  before update on public.claims
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Indexes for browse / search / dashboards.
-- ----------------------------------------------------------------------------
create index if not exists idx_item_reports_type_status
  on public.item_reports (report_type, status);
create index if not exists idx_item_reports_category
  on public.item_reports (category_id);
create index if not exists idx_item_reports_user
  on public.item_reports (user_id);
create index if not exists idx_item_reports_created
  on public.item_reports (created_at desc);

create index if not exists idx_claims_item
  on public.claims (item_report_id);
create index if not exists idx_claims_claimant
  on public.claims (claimant_id);
create index if not exists idx_claims_status
  on public.claims (status);

create index if not exists idx_notifications_user_read
  on public.notifications (user_id, is_read);
create index if not exists idx_notifications_created
  on public.notifications (created_at desc);

-- Claim-spam guard: at most ONE pending claim per user per item.
create unique index if not exists uq_claims_one_pending_per_user_item
  on public.claims (item_report_id, claimant_id)
  where status = 'pending';
