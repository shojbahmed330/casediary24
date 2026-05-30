-- ============================================================
-- step24-plans.sql — Server-side plan catalog + price-verified
-- payment submission RPC.
--
-- Run this in the Supabase SQL Editor.
-- Safe to re-run (idempotent).
-- ============================================================

-- 1) plans catalog (single source of truth for pricing)
create table if not exists public.plans (
  key text primary key check (key in ('solo', 'team', 'enterprise')),
  name text not null,
  price_monthly_bdt numeric(12,2) not null,
  price_yearly_bdt  numeric(12,2) not null,
  max_users integer not null,
  max_cases integer not null,
  max_storage_gb integer not null,
  max_ai_messages_per_month integer not null,
  features jsonb not null default '[]'::jsonb,
  popular boolean not null default false,
  active boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- Plans are public read (so the pricing page can render without auth).
grant select on public.plans to anon, authenticated;
grant all on public.plans to service_role;

alter table public.plans enable row level security;

drop policy if exists "plans_public_read" on public.plans;
create policy "plans_public_read" on public.plans
  for select to anon, authenticated using (active = true);

-- Seed / upsert canonical plans
insert into public.plans
  (key, name, price_monthly_bdt, price_yearly_bdt, max_users, max_cases, max_storage_gb, max_ai_messages_per_month, features, popular, sort_order)
values
  ('solo',       'Solo',        999,   9990,   1,    200,    5,    100,
    '["1 user","200 cases","5 GB storage","Email support"]'::jsonb, false, 1),
  ('team',       'Team',        2999,  29990,  5,    1000,   25,   1000,
    '["5 users","1,000 cases","25 GB storage","AI included","Priority support"]'::jsonb, true, 2),
  ('enterprise', 'Enterprise',  9999,  99990,  999,  999999, 500,  100000,
    '["Unlimited users","Unlimited cases","500 GB storage","Dedicated support","Custom integrations"]'::jsonb, false, 3)
on conflict (key) do update set
  name = excluded.name,
  price_monthly_bdt = excluded.price_monthly_bdt,
  price_yearly_bdt  = excluded.price_yearly_bdt,
  max_users = excluded.max_users,
  max_cases = excluded.max_cases,
  max_storage_gb = excluded.max_storage_gb,
  max_ai_messages_per_month = excluded.max_ai_messages_per_month,
  features = excluded.features,
  popular = excluded.popular,
  sort_order = excluded.sort_order,
  updated_at = now();

-- 2) Server-side payment submission RPC.
-- Client cannot influence the amount — it is read from the plans table.
create or replace function public.submit_payment_request(
  p_plan text,
  p_cycle text,
  p_method payment_method_t,
  p_transaction_id text,
  p_sender_number text default null,
  p_crypto_wallet text default null,
  p_notes text default null
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_firm uuid;
  v_amount numeric(12,2);
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  if p_cycle not in ('monthly','yearly') then
    raise exception 'Invalid billing cycle';
  end if;

  if coalesce(trim(p_transaction_id),'') = '' then
    raise exception 'Transaction ID required';
  end if;

  select firm_id into v_firm from public.user_profiles where id = v_uid;
  if v_firm is null then
    raise exception 'No firm for user';
  end if;

  select case when p_cycle = 'yearly' then price_yearly_bdt else price_monthly_bdt end
    into v_amount
    from public.plans
    where key = p_plan and active = true;

  if v_amount is null then
    raise exception 'Plan not found or inactive';
  end if;

  insert into public.payment_transactions
    (firm_id, user_id, plan, billing_cycle, amount_bdt, method,
     sender_number, transaction_id, crypto_wallet, notes)
  values
    (v_firm, v_uid, p_plan, p_cycle, v_amount, p_method,
     nullif(trim(p_sender_number),''), trim(p_transaction_id),
     nullif(trim(p_crypto_wallet),''), nullif(trim(p_notes),''))
  returning id into v_id;

  return v_id;
end;
$$;

grant execute on function public.submit_payment_request(text, text, payment_method_t, text, text, text, text) to authenticated;

-- 3) Helper to extend a firm's trial (admin / owner use).
-- Lock this down further once a real platform_admins table exists.
create or replace function public.extend_trial(p_firm_id uuid, p_days integer default 30)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.subscriptions
    set trial_end = greatest(coalesce(trial_end, now()), now()) + (p_days || ' days')::interval,
        status = 'active'
    where firm_id = p_firm_id;
end;
$$;

revoke all on function public.extend_trial(uuid, integer) from public, anon, authenticated;
grant execute on function public.extend_trial(uuid, integer) to service_role;

-- ============================================================
-- ONE-TIME: extend your own trial for testing.
-- Replace <YOUR_FIRM_ID> with the UUID from your firm_profiles row.
--
--   update public.subscriptions
--     set trial_end = now() + interval '30 days', status = 'active'
--     where firm_id = '<YOUR_FIRM_ID>';
--
-- To find your firm id:
--   select id, name from public.firm_profiles;
-- ============================================================