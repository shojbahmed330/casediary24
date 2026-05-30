-- ============================================================
-- step31-superadmin.sql — SuperAdmin panel (Phase 1)
--   • Firm tenant management (suspend / delete / restore)
--   • User management (disable / delete / role override / 2FA reset)
--   • Subscriptions, coupons, audit log
--
-- Run this in the Supabase SQL Editor, then read the BOOTSTRAP
-- section at the bottom to grant yourself super_admin access.
-- Safe to re-run (idempotent where possible).
-- ============================================================

-- ------------------------------------------------------------
-- 1) app_role enum + user_roles table
-- ------------------------------------------------------------
do $$ begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum ('super_admin');
  else
    begin alter type public.app_role add value if not exists 'super_admin'; exception when others then null; end;
  end if;
end $$;

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  granted_by uuid references auth.users(id),
  granted_at timestamptz not null default now(),
  unique (user_id, role)
);

grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

-- ------------------------------------------------------------
-- 2) is_super_admin() — security definer to avoid RLS recursion
-- ------------------------------------------------------------
create or replace function public.is_super_admin(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = 'super_admin'
  )
$$;

grant execute on function public.is_super_admin(uuid) to authenticated;

drop policy if exists "users_read_own_role" on public.user_roles;
create policy "users_read_own_role" on public.user_roles
  for select to authenticated
  using (user_id = auth.uid() or public.is_super_admin(auth.uid()));

drop policy if exists "super_admin_manage_roles" on public.user_roles;
create policy "super_admin_manage_roles" on public.user_roles
  for all to authenticated
  using (public.is_super_admin(auth.uid()))
  with check (public.is_super_admin(auth.uid()));

-- ------------------------------------------------------------
-- 3) firm_profiles — status, suspension, soft-delete columns
-- ------------------------------------------------------------
alter table public.firm_profiles
  add column if not exists status text not null default 'active'
    check (status in ('active', 'suspended', 'deleted')),
  add column if not exists suspended_at timestamptz,
  add column if not exists suspended_reason text,
  add column if not exists deleted_at timestamptz;

-- ------------------------------------------------------------
-- 4) user_profiles — disabled flag
-- ------------------------------------------------------------
alter table public.user_profiles
  add column if not exists disabled boolean not null default false,
  add column if not exists disabled_at timestamptz,
  add column if not exists disabled_reason text;

-- ------------------------------------------------------------
-- 5) Cross-firm read policies for super_admin
--    (Add SELECT-only super_admin overrides; existing firm policies stay.)
-- ------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'firm_profiles', 'user_profiles', 'cases', 'clients',
    'subscriptions', 'payment_transactions', 'client_documents',
    'ai_conversations'
  ] loop
    if exists (select 1 from information_schema.tables
               where table_schema = 'public' and table_name = t) then
      execute format('drop policy if exists "super_admin_read_all" on public.%I', t);
      execute format(
        'create policy "super_admin_read_all" on public.%I for select to authenticated using (public.is_super_admin(auth.uid()))',
        t
      );
    end if;
  end loop;
end $$;

-- ------------------------------------------------------------
-- 6) Coupons
-- ------------------------------------------------------------
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value numeric(12,2) not null check (discount_value > 0),
  max_redemptions int,
  redeemed_count int not null default 0,
  valid_from timestamptz not null default now(),
  valid_until timestamptz,
  plan_keys text[],
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on public.coupons to authenticated;
grant all on public.coupons to service_role;
alter table public.coupons enable row level security;

drop policy if exists "super_admin_manage_coupons" on public.coupons;
create policy "super_admin_manage_coupons" on public.coupons
  for all to authenticated
  using (public.is_super_admin(auth.uid()))
  with check (public.is_super_admin(auth.uid()));

-- ------------------------------------------------------------
-- 7) SuperAdmin audit log
-- ------------------------------------------------------------
create table if not exists public.superadmin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references auth.users(id) not null,
  admin_email text,
  action text not null,
  target_type text,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_sa_audit_created on public.superadmin_audit_log(created_at desc);
grant select on public.superadmin_audit_log to authenticated;
grant all on public.superadmin_audit_log to service_role;
alter table public.superadmin_audit_log enable row level security;

drop policy if exists "super_admin_read_audit" on public.superadmin_audit_log;
create policy "super_admin_read_audit" on public.superadmin_audit_log
  for select to authenticated
  using (public.is_super_admin(auth.uid()));

-- Audit log helper (callable by super_admin only)
create or replace function public.sa_log(
  p_action text, p_target_type text default null, p_target_id text default null, p_metadata jsonb default '{}'::jsonb
) returns void
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_email text;
begin
  if not public.is_super_admin(v_uid) then raise exception 'forbidden'; end if;
  select email into v_email from auth.users where id = v_uid;
  insert into public.superadmin_audit_log (admin_user_id, admin_email, action, target_type, target_id, metadata)
  values (v_uid, v_email, p_action, p_target_type, p_target_id, coalesce(p_metadata,'{}'::jsonb));
end $$;
grant execute on function public.sa_log(text, text, text, jsonb) to authenticated;

-- ------------------------------------------------------------
-- 8) Firm RPCs
-- ------------------------------------------------------------
create or replace function public.sa_list_firms(p_search text default null, p_status text default null)
returns table (
  id uuid, name text, status text, suspended_reason text, deleted_at timestamptz, created_at timestamptz,
  user_count bigint, case_count bigint, plan text, sub_status text, trial_end timestamptz
) language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin(auth.uid()) then raise exception 'forbidden'; end if;
  return query
  select f.id, f.name, f.status, f.suspended_reason, f.deleted_at, f.created_at,
    (select count(*) from public.user_profiles up where up.firm_id = f.id),
    (select count(*) from public.cases c where c.firm_id = f.id and coalesce(c.is_archived,false)=false),
    s.plan, s.status::text, s.trial_end
  from public.firm_profiles f
  left join public.subscriptions s on s.firm_id = f.id
  where (p_search is null or f.name ilike '%'||p_search||'%')
    and (p_status is null or f.status = p_status)
  order by f.created_at desc nulls last;
end $$;
grant execute on function public.sa_list_firms(text, text) to authenticated;

create or replace function public.sa_set_firm_status(p_firm_id uuid, p_status text, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin(auth.uid()) then raise exception 'forbidden'; end if;
  if p_status not in ('active','suspended','deleted') then raise exception 'invalid status'; end if;
  update public.firm_profiles
    set status = p_status,
        suspended_at = case when p_status='suspended' then now() else null end,
        suspended_reason = case when p_status='suspended' then p_reason else null end,
        deleted_at = case when p_status='deleted' then now() else null end
    where id = p_firm_id;
  perform public.sa_log('firm.set_status', 'firm', p_firm_id::text, jsonb_build_object('status', p_status, 'reason', p_reason));
end $$;
grant execute on function public.sa_set_firm_status(uuid, text, text) to authenticated;

create or replace function public.sa_restore_firm(p_firm_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin(auth.uid()) then raise exception 'forbidden'; end if;
  update public.firm_profiles
    set status='active', deleted_at=null, suspended_at=null, suspended_reason=null
    where id = p_firm_id and deleted_at > now() - interval '30 days';
  perform public.sa_log('firm.restore', 'firm', p_firm_id::text, '{}'::jsonb);
end $$;
grant execute on function public.sa_restore_firm(uuid) to authenticated;

create or replace function public.sa_hard_delete_firm(p_firm_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin(auth.uid()) then raise exception 'forbidden'; end if;
  delete from public.firm_profiles where id = p_firm_id;
  perform public.sa_log('firm.hard_delete', 'firm', p_firm_id::text, '{}'::jsonb);
end $$;
grant execute on function public.sa_hard_delete_firm(uuid) to authenticated;

-- ------------------------------------------------------------
-- 9) User RPCs
-- ------------------------------------------------------------
create or replace function public.sa_list_users(p_search text default null, p_firm_id uuid default null)
returns table (
  id uuid, email text, full_name text, role text, firm_id uuid, firm_name text,
  disabled boolean, email_confirmed_at timestamptz, last_sign_in_at timestamptz, created_at timestamptz
) language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin(auth.uid()) then raise exception 'forbidden'; end if;
  return query
  select up.id, au.email::text, up.full_name, up.role::text, up.firm_id, f.name as firm_name,
    coalesce(up.disabled,false), au.email_confirmed_at, au.last_sign_in_at, au.created_at
  from auth.users au
  left join public.user_profiles up on up.id = au.id
  left join public.firm_profiles f on f.id = up.firm_id
  where (p_search is null or au.email ilike '%'||p_search||'%' or up.full_name ilike '%'||p_search||'%')
    and (p_firm_id is null or up.firm_id = p_firm_id)
  order by au.created_at desc nulls last
  limit 500;
end $$;
grant execute on function public.sa_list_users(text, uuid) to authenticated;

create or replace function public.sa_set_user_disabled(p_user_id uuid, p_disabled boolean, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin(auth.uid()) then raise exception 'forbidden'; end if;
  update public.user_profiles
    set disabled = p_disabled,
        disabled_at = case when p_disabled then now() else null end,
        disabled_reason = case when p_disabled then p_reason else null end
    where id = p_user_id;
  -- Also ban the auth user (sets banned_until) — only super_admin can do this via security definer.
  if p_disabled then
    update auth.users set banned_until = 'infinity'::timestamptz where id = p_user_id;
  else
    update auth.users set banned_until = null where id = p_user_id;
  end if;
  perform public.sa_log(case when p_disabled then 'user.disable' else 'user.enable' end,
    'user', p_user_id::text, jsonb_build_object('reason', p_reason));
end $$;
grant execute on function public.sa_set_user_disabled(uuid, boolean, text) to authenticated;

create or replace function public.sa_delete_user(p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin(auth.uid()) then raise exception 'forbidden'; end if;
  if p_user_id = auth.uid() then raise exception 'cannot delete yourself'; end if;
  perform public.sa_log('user.delete', 'user', p_user_id::text, '{}'::jsonb);
  delete from auth.users where id = p_user_id;
end $$;
grant execute on function public.sa_delete_user(uuid) to authenticated;

create or replace function public.sa_set_user_role(p_user_id uuid, p_role text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin(auth.uid()) then raise exception 'forbidden'; end if;
  if p_role not in ('owner','senior_lawyer','junior_lawyer','clerk','intern') then raise exception 'invalid role'; end if;
  update public.user_profiles set role = p_role where id = p_user_id;
  perform public.sa_log('user.role_override', 'user', p_user_id::text, jsonb_build_object('role', p_role));
end $$;
grant execute on function public.sa_set_user_role(uuid, text) to authenticated;

create or replace function public.sa_grant_super_admin(p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin(auth.uid()) then raise exception 'forbidden'; end if;
  insert into public.user_roles (user_id, role, granted_by) values (p_user_id, 'super_admin', auth.uid())
    on conflict (user_id, role) do nothing;
  perform public.sa_log('user.grant_super_admin', 'user', p_user_id::text, '{}'::jsonb);
end $$;
grant execute on function public.sa_grant_super_admin(uuid) to authenticated;

create or replace function public.sa_revoke_super_admin(p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin(auth.uid()) then raise exception 'forbidden'; end if;
  if p_user_id = auth.uid() then raise exception 'cannot revoke yourself'; end if;
  delete from public.user_roles where user_id = p_user_id and role = 'super_admin';
  perform public.sa_log('user.revoke_super_admin', 'user', p_user_id::text, '{}'::jsonb);
end $$;
grant execute on function public.sa_revoke_super_admin(uuid) to authenticated;

create or replace function public.sa_reset_mfa(p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin(auth.uid()) then raise exception 'forbidden'; end if;
  delete from auth.mfa_factors where user_id = p_user_id;
  perform public.sa_log('user.reset_mfa', 'user', p_user_id::text, '{}'::jsonb);
end $$;
grant execute on function public.sa_reset_mfa(uuid) to authenticated;

create or replace function public.sa_confirm_email(p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin(auth.uid()) then raise exception 'forbidden'; end if;
  update auth.users set email_confirmed_at = now() where id = p_user_id and email_confirmed_at is null;
  perform public.sa_log('user.confirm_email', 'user', p_user_id::text, '{}'::jsonb);
end $$;
grant execute on function public.sa_confirm_email(uuid) to authenticated;

-- ------------------------------------------------------------
-- 10) Subscription RPCs
-- ------------------------------------------------------------
create or replace function public.sa_assign_plan(p_firm_id uuid, p_plan text, p_months int default 1)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin(auth.uid()) then raise exception 'forbidden'; end if;
  update public.subscriptions
    set plan = p_plan,
        status = 'active',
        current_period_start = now(),
        current_period_end = now() + (p_months || ' months')::interval,
        trial_end = null
    where firm_id = p_firm_id;
  perform public.sa_log('sub.assign_plan', 'firm', p_firm_id::text, jsonb_build_object('plan', p_plan, 'months', p_months));
end $$;
grant execute on function public.sa_assign_plan(uuid, text, int) to authenticated;

create or replace function public.sa_extend_trial(p_firm_id uuid, p_days int default 14)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin(auth.uid()) then raise exception 'forbidden'; end if;
  update public.subscriptions
    set trial_end = greatest(coalesce(trial_end, now()), now()) + (p_days || ' days')::interval,
        status = 'active'
    where firm_id = p_firm_id;
  perform public.sa_log('sub.extend_trial', 'firm', p_firm_id::text, jsonb_build_object('days', p_days));
end $$;
grant execute on function public.sa_extend_trial(uuid, int) to authenticated;

create or replace function public.sa_set_payment_status(p_payment_id uuid, p_status text, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin(auth.uid()) then raise exception 'forbidden'; end if;
  if p_status not in ('pending','verified','rejected','refunded') then raise exception 'invalid status'; end if;
  update public.payment_transactions
    set status = p_status::payment_status_t,
        verified_by = auth.uid(),
        verified_at = now(),
        rejection_reason = case when p_status in ('rejected','refunded') then p_reason else null end
    where id = p_payment_id;
  perform public.sa_log('payment.set_status', 'payment', p_payment_id::text, jsonb_build_object('status', p_status, 'reason', p_reason));
exception when invalid_text_representation then
  -- payment_status_t may not include 'refunded' — fall back to rejected w/ note.
  update public.payment_transactions
    set status = 'rejected'::payment_status_t,
        verified_by = auth.uid(), verified_at = now(),
        rejection_reason = '[REFUND] ' || coalesce(p_reason,'')
    where id = p_payment_id;
  perform public.sa_log('payment.refund_flagged', 'payment', p_payment_id::text, jsonb_build_object('reason', p_reason));
end $$;
grant execute on function public.sa_set_payment_status(uuid, text, text) to authenticated;

create or replace function public.sa_revenue_analytics()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_mrr numeric := 0; v_arr numeric := 0; v_total numeric := 0;
  v_active int := 0; v_trial int := 0; v_paid_firms int := 0; v_churn numeric := 0;
begin
  if not public.is_super_admin(auth.uid()) then raise exception 'forbidden'; end if;

  select coalesce(sum(amount_bdt),0) into v_total
    from public.payment_transactions where status = 'verified';

  select coalesce(sum(amount_bdt),0) into v_mrr
    from public.payment_transactions
    where status = 'verified' and billing_cycle = 'monthly'
      and verified_at >= date_trunc('month', now());

  select coalesce(sum(amount_bdt),0) into v_arr
    from public.payment_transactions
    where status = 'verified' and verified_at >= now() - interval '12 months';

  select count(*) into v_active from public.subscriptions where status = 'active' and (trial_end is null or trial_end < now());
  select count(*) into v_trial from public.subscriptions where status = 'active' and trial_end >= now();
  select count(distinct firm_id) into v_paid_firms from public.payment_transactions where status = 'verified';

  return jsonb_build_object(
    'total_revenue_bdt', v_total, 'mrr_bdt', v_mrr, 'arr_bdt', v_arr,
    'active_paid_subs', v_active, 'active_trials', v_trial,
    'paying_firms', v_paid_firms, 'churn_rate', v_churn
  );
end $$;
grant execute on function public.sa_revenue_analytics() to authenticated;

-- ------------------------------------------------------------
-- 11) Reload PostgREST schema cache
-- ------------------------------------------------------------
notify pgrst, 'reload schema';

-- ============================================================
-- 🔑 BOOTSTRAP — Run this ONCE with YOUR email to grant yourself
-- super_admin access. Without this nobody can enter the panel.
--
--   insert into public.user_roles (user_id, role)
--   select id, 'super_admin'
--   from auth.users
--   where email = 'YOUR_EMAIL@example.com'
--   on conflict do nothing;
--
-- ============================================================