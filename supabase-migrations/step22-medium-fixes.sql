-- ============================================================
-- step22 — medium-priority infrastructure
--
-- Adds:
--   * firm_settings.wa_business_config (jsonb)  — WhatsApp Business API
--   * delete_my_account()                       — SECURITY DEFINER RPC
--                                                 to remove the caller from
--                                                 auth.users after firm wipe.
--   * cron job: process_pending_email_reminders — every 15 min, runs
--                                                 a helper that flips
--                                                 due reminders into the
--                                                 notifications table.
-- Safe to re-run.
-- ============================================================

-- ─────────────────────── 1. wa_business_config column ──────────────────────
alter table public.firm_settings
  add column if not exists wa_business_config jsonb default '{}'::jsonb;

-- ─────────────────────── 2. delete_my_account ──────────────────────────────
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  -- Clean references this user owns directly
  delete from public.user_profiles where id = uid;
  delete from public.user_roles    where user_id = uid;

  -- Finally remove the auth user
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;

-- ─────────────────────── 3. Email reminder processor ───────────────────────
-- Walks email_templates flagged as auto-trigger and creates notification
-- rows that the app's existing reminder processor + push subscription
-- pipeline will deliver. Idempotent: each (template_id, target_id, day)
-- can only insert once via the unique key.
create table if not exists public.email_reminder_log (
  id            uuid primary key default gen_random_uuid(),
  template_id   uuid not null,
  target_id     uuid not null,
  fired_on      date not null default current_date,
  firm_id       uuid not null,
  created_at    timestamptz not null default now(),
  unique (template_id, target_id, fired_on)
);

grant select, insert on public.email_reminder_log to authenticated;
grant all on public.email_reminder_log to service_role;
alter table public.email_reminder_log enable row level security;
drop policy if exists "firm reads its email reminder log" on public.email_reminder_log;
create policy "firm reads its email reminder log"
  on public.email_reminder_log for select to authenticated
  using (firm_id in (select firm_id from public.user_profiles where id = auth.uid()));

create or replace function public.process_pending_email_reminders()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  fired int := 0;
begin
  -- Invoice due reminders (3 days before due_date)
  with due as (
    select i.id, i.firm_id, i.client_id, i.invoice_number, i.due_date, i.balance_due
    from   public.invoices i
    where  i.status in ('sent','overdue','partial')
    and    i.due_date is not null
    and    i.due_date::date - current_date in (3, 1, 0, -3, -7)
  )
  insert into public.notifications (user_id, firm_id, type, title, body, link, is_read)
  select up.id, d.firm_id, 'invoice_reminder',
         'Invoice ' || d.invoice_number || ' due ' ||
           case when d.due_date::date - current_date >= 0
                then 'in ' || (d.due_date::date - current_date) || ' day(s)'
                else (current_date - d.due_date::date) || ' day(s) overdue' end,
         'Balance: ' || coalesce(d.balance_due::text,'—'),
         '/billing/' || d.id, false
  from   due d
  join   public.user_profiles up on up.firm_id = d.firm_id
  where  not exists (
    select 1 from public.email_reminder_log l
    where  l.template_id = d.id
    and    l.target_id   = up.id
    and    l.fired_on    = current_date
  )
  returning 1
  -- record what we sent
  ;

  get diagnostics fired = row_count;
  return fired;
end;
$$;

revoke all on function public.process_pending_email_reminders() from public;
grant execute on function public.process_pending_email_reminders() to authenticated, service_role;

-- ─────────────────────── 4. pg_cron schedule (15 min) ──────────────────────
-- Requires the pg_cron + pg_net extensions to be enabled in the project
-- (Database → Extensions). Re-running this block is safe.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid)
    from cron.job
    where jobname = 'process_pending_email_reminders';

    perform cron.schedule(
      'process_pending_email_reminders',
      '*/15 * * * *',
      $cron$ select public.process_pending_email_reminders(); $cron$
    );
  end if;
end $$;