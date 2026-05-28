-- ============================================================
-- Step 19: Push subscriptions + recurring court dates
-- Paste into Supabase SQL Editor and run.
-- ============================================================

-- 1) Push subscriptions (one row per device)
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  firm_id uuid not null,
  endpoint text not null unique,
  p256dh text,
  auth text,
  user_agent text,
  created_at timestamptz default now()
);

grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions to service_role;

alter table public.push_subscriptions enable row level security;

drop policy if exists "push: owner read" on public.push_subscriptions;
create policy "push: owner read"
  on public.push_subscriptions for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "push: owner write" on public.push_subscriptions;
create policy "push: owner write"
  on public.push_subscriptions for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "push: owner update" on public.push_subscriptions;
create policy "push: owner update"
  on public.push_subscriptions for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "push: owner delete" on public.push_subscriptions;
create policy "push: owner delete"
  on public.push_subscriptions for delete to authenticated
  using (user_id = auth.uid());

-- 2) Recurring hearings — RFC-5545 RRULE string on existing court_dates
alter table public.court_dates
  add column if not exists recurrence_rule text,
  add column if not exists recurrence_parent_id uuid references public.court_dates(id) on delete set null;

create index if not exists idx_court_dates_recurrence_parent
  on public.court_dates (recurrence_parent_id);