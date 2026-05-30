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

-- 5) Replace get_firm_usage with a schema-safe version. Some older databases
--    do not have user_profiles.is_active yet; this version does not depend on it.
create or replace function public.get_firm_usage(p_firm_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  return jsonb_build_object(
    'total_users', (
      select count(*) from public.user_profiles
      where firm_id = p_firm_id
    ),
    'total_cases', (
      select count(*) from public.cases
      where firm_id = p_firm_id and coalesce(is_archived, false) = false
    ),
    'total_clients', (
      select count(*) from public.clients
      where firm_id = p_firm_id and coalesce(status, 'active') = 'active'
    ),
    'storage_used_bytes', (
      select coalesce(sum(file_size_bytes), 0) from public.client_documents
      where firm_id = p_firm_id and coalesce(is_deleted, false) = false
    ),
    'voice_notes_count', (
      select count(*) from public.voice_notes where firm_id = p_firm_id
    ),
    'ai_messages_this_month', (
      select count(*) from public.ai_conversations
      where firm_id = p_firm_id
        and date_trunc('month', created_at) = date_trunc('month', current_date)
    ),
    'trial_days_left', (
      select greatest(coalesce(ceil(extract(epoch from (trial_end - now())) / 86400)::int, 0), 0)
      from public.subscriptions
      where firm_id = p_firm_id
    )
  );
end;
$$;

grant execute on function public.get_firm_usage(uuid) to authenticated;
