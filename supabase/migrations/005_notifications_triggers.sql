-- ============================================================================
-- ReFind — Phase 2, Migration 005: Notification triggers + Realtime
-- ----------------------------------------------------------------------------
-- Notifications are created HERE, by security-definer trigger functions,
-- so a notification can never be skipped or forged by the frontend:
--   (a) claim INSERT          -> notify all admins + the item's reporter
--   (b) claim status UPDATE   -> notify the claimant; on approved /
--                                completed also notify the item's reporter
--   (c) report status UPDATE  -> notify the report owner when the change
--                                was made by someone else (admin/system)
--
-- Notification types match src/types/database.ts NotificationType:
-- claim_submitted, claim_approved, claim_rejected, report_status,
-- admin_action.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- (a) New claim -> admins (to review) + item reporter (view-only).
--     The claimant is never notified about their own submission.
-- ----------------------------------------------------------------------------
create or replace function public.notify_on_claim_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_report public.item_reports%rowtype;
begin
  select * into v_report
  from public.item_reports
  where id = new.item_report_id;

  -- Every admin gets the review task.
  insert into public.notifications
    (user_id, title, message, notification_type, related_report_id, related_claim_id)
  select
    p.id,
    'New claim submitted',
    'A new claim was submitted for the item "' || v_report.title
      || '" and is waiting for your review.',
    'claim_submitted',
    new.item_report_id,
    new.id
  from public.profiles p
  where p.role = 'admin'
    and p.id <> new.claimant_id;

  -- The item's reporter is informed (view-only — admins operate claims, D5).
  if v_report.user_id is not null and v_report.user_id <> new.claimant_id then
    insert into public.notifications
      (user_id, title, message, notification_type, related_report_id, related_claim_id)
    values (
      v_report.user_id,
      'New claim submitted',
      'A claim was submitted for your item "' || v_report.title
        || '". An admin will review it — you can view the claim and its '
        || 'status, but only an admin can approve or reject it.',
      'claim_submitted',
      new.item_report_id,
      new.id
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_notify_on_claim_created on public.claims;
create trigger trg_notify_on_claim_created
  after insert on public.claims
  for each row execute function public.notify_on_claim_created();

-- ----------------------------------------------------------------------------
-- (b) Claim status change -> claimant; approved/completed -> reporter too.
-- ----------------------------------------------------------------------------
create or replace function public.notify_on_claim_status_changed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_report public.item_reports%rowtype;
  v_type   text;
  v_title  text;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  select * into v_report
  from public.item_reports
  where id = new.item_report_id;

  v_type := case new.status
              when 'approved' then 'claim_approved'
              when 'rejected' then 'claim_rejected'
              else 'admin_action' -- completed
            end;
  v_title := case new.status
               when 'approved'  then 'Your claim was approved'
               when 'rejected'  then 'Your claim was rejected'
               else 'Your claim was completed'
             end;

  insert into public.notifications
    (user_id, title, message, notification_type, related_report_id, related_claim_id)
  values (
    new.claimant_id,
    v_title,
    'Your claim for the item "' || v_report.title
      || '" is now ' || new.status || '.',
    v_type,
    new.item_report_id,
    new.id
  );

  if new.status in ('approved', 'completed')
     and v_report.user_id is not null
     and v_report.user_id <> new.claimant_id then
    insert into public.notifications
      (user_id, title, message, notification_type, related_report_id, related_claim_id)
    values (
      v_report.user_id,
      'Claim ' || new.status,
      'The claim for your item "' || v_report.title
        || '" was ' || new.status || ' by an admin.',
      v_type,
      new.item_report_id,
      new.id
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_notify_on_claim_status_changed on public.claims;
create trigger trg_notify_on_claim_status_changed
  after update of status on public.claims
  for each row execute function public.notify_on_claim_status_changed();

-- ----------------------------------------------------------------------------
-- (c) Report status change made by someone else (admin/system) -> owner.
--     When the owner changes their own report status, auth.uid() equals
--     the owner and no self-notification is created.
-- ----------------------------------------------------------------------------
create or replace function public.notify_on_report_status_changed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status
     and (auth.uid() is null or auth.uid() <> new.user_id) then
    insert into public.notifications
      (user_id, title, message, notification_type, related_report_id, related_claim_id)
    values (
      new.user_id,
      'Your report status changed',
      'Your report "' || new.title || '" is now ' || new.status || '.',
      'report_status',
      new.id,
      null
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_notify_on_report_status_changed on public.item_reports;
create trigger trg_notify_on_report_status_changed
  after update of status on public.item_reports
  for each row execute function public.notify_on_report_status_changed();

-- ----------------------------------------------------------------------------
-- Realtime: stream notifications (new alerts without refresh) and claims
-- (status changes for the parties involved) to subscribed clients.
-- RLS still applies to every row a client receives.
-- ----------------------------------------------------------------------------
do $$
begin
  begin
    alter publication supabase_realtime add table public.notifications;
  exception
    when duplicate_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.claims;
  exception
    when duplicate_object then null;
  end;
end;
$$;
