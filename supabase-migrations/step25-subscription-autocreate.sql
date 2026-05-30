-- ============================================================
-- Step 25: Auto-create subscription for every firm + backfill
-- Run this ONCE in Supabase SQL Editor.
-- ============================================================

-- 1) Trigger function: when a new firm_profiles row is inserted,
--    automatically create a 14-day trial subscription for it.
create or replace function public.create_default_subscription()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.subscriptions (
    firm_id, plan, status, trial_end,
    current_period_start, current_period_end,
    max_users, max_cases, max_storage_gb, max_ai_messages_per_month
  )
  values (
    new.id, 'trial', 'active', now() + interval '14 days',
    now(), now() + interval '14 days',
    3, 50, 1, 100
  )
  on conflict (firm_id) do nothing;
  return new;
end;
$$;

-- 2) Attach trigger to firm_profiles
drop trigger if exists trg_firm_create_subscription on public.firm_profiles;
create trigger trg_firm_create_subscription
after insert on public.firm_profiles
for each row execute function public.create_default_subscription();

-- 3) Backfill: every existing firm without a subscription row gets one.
--    Existing firms get a 30-day grace trial so nobody is locked out today.
insert into public.subscriptions (
  firm_id, plan, status, trial_end,
  current_period_start, current_period_end,
  max_users, max_cases, max_storage_gb, max_ai_messages_per_month
)
select
  f.id, 'trial', 'active', now() + interval '30 days',
  now(), now() + interval '30 days',
  3, 50, 1, 100
from public.firm_profiles f
left join public.subscriptions s on s.firm_id = f.id
where s.id is null;

-- 4) For firms that DO have a row but trial_end is in the past
--    (legacy broken state), extend it by 30 days so they aren't locked out.
update public.subscriptions
   set trial_end = now() + interval '30 days',
       status    = 'active'
 where plan = 'trial'
   and (trial_end is null or trial_end < now());
