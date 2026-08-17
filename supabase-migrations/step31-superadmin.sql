-- 1. Add super_admin to existing app_role enum (or create app_role if missing)
do $$ begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum ('super_admin');
  else
    begin
      alter type public.app_role add value if not exists 'super_admin';
    exception when others then null;
    end;
  end if;
end $$;

-- 2. user_roles table (separate from user_profiles for security)
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  granted_by uuid references auth.users(id),
  granted_at timestamptz default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

-- 3. Security definer: is_super_admin()
create or replace function public.is_super_admin(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = 'super_admin')
$$;

create policy "users read own role" on public.user_roles
  for select to authenticated using (user_id = auth.uid() or public.is_super_admin(auth.uid()));

-- 4. firm_profiles — add status + soft delete columns
alter table public.firm_profiles
  add column if not exists status text not null default 'active' 
    check (status in ('active','suspended','deleted')),
  add column if not exists suspended_at timestamptz,
  add column if not exists suspended_reason text,
  add column if not exists deleted_at timestamptz;

-- 5. user_profiles — add disabled flag
alter table public.user_profiles
  add column if not exists disabled boolean not null default false,
  add column if not exists disabled_at timestamptz,
  add column if not exists disabled_reason text;

-- 6. Coupons table
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  discount_type text not null check (discount_type in ('percent','fixed')),
  discount_value numeric not null,
  max_redemptions int,
  redeemed_count int default 0,
  valid_from timestamptz default now(),
  valid_until timestamptz,
  plan_ids uuid[],
  active boolean default true,
  created_at timestamptz default now()
);
grant all on public.coupons to service_role;
grant select on public.coupons to authenticated;
alter table public.coupons enable row level security;
create policy "super_admin manage coupons" on public.coupons
  for all to authenticated using (public.is_super_admin(auth.uid()));

-- 7. SuperAdmin audit log
create table if not exists public.superadmin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references auth.users(id) not null,
  action text not null,
  target_type text,
  target_id text,
  metadata jsonb,
  created_at timestamptz default now()
);
grant all on public.superadmin_audit_log to service_role;
grant select on public.superadmin_audit_log to authenticated;
alter table public.superadmin_audit_log enable row level security;
create policy "super_admin read audit" on public.superadmin_audit_log
  for select to authenticated using (public.is_super_admin(auth.uid()));

notify pgrst, 'reload schema';
