-- Payment methods (super-admin managed receiving accounts)
-- Replaces hardcoded PAYMENT_CONFIG in src/components/settings/PaymentSheet.tsx

create table if not exists public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  method text not null,               -- 'bkash' | 'nagad' | 'rocket' | 'crypto_usdt_trc20' | 'crypto_btc' | 'crypto_eth'
  label text not null,                -- display name shown to payer
  account_value text not null,        -- phone number OR wallet address
  account_type text not null check (account_type in ('mobile','crypto')),
  instructions text,                  -- optional step-by-step Bangla text
  network text,                       -- crypto: 'TRC20'/'ERC20'/'BTC'; mobile: null
  is_active boolean not null default true,
  sort_order int not null default 0,
  updated_at timestamptz default now(),
  updated_by uuid references auth.users(id)
);

grant select on public.payment_methods to authenticated;
grant all on public.payment_methods to service_role;

alter table public.payment_methods enable row level security;

-- Signed-in payer sees only active methods
drop policy if exists "read active payment methods" on public.payment_methods;
create policy "read active payment methods"
  on public.payment_methods for select
  to authenticated
  using (is_active = true);

-- Super admin sees everything (including inactive rows)
drop policy if exists "super admin read all payment methods" on public.payment_methods;
create policy "super admin read all payment methods"
  on public.payment_methods for select
  to authenticated
  using (public.is_super_admin(auth.uid()));

-- Only super admin writes
drop policy if exists "super admin manage payment methods" on public.payment_methods;
create policy "super admin manage payment methods"
  on public.payment_methods for all
  to authenticated
  using (public.is_super_admin(auth.uid()))
  with check (public.is_super_admin(auth.uid()));

-- Auto-update updated_at + updated_by
create or replace function public.payment_methods_touch()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;

drop trigger if exists payment_methods_touch_trg on public.payment_methods;
create trigger payment_methods_touch_trg
  before insert or update on public.payment_methods
  for each row execute function public.payment_methods_touch();

notify pgrst, 'reload schema';

-- ============================================================
-- SEED: run this SEPARATELY in SQL editor with your REAL numbers
-- (do NOT commit real numbers to source control)
-- ============================================================
-- insert into public.payment_methods (method, label, account_value, account_type, sort_order)
-- values
--   ('bkash',  'bKash Personal',  '01XXXXXXXXX', 'mobile', 1),
--   ('nagad',  'Nagad Personal',  '01XXXXXXXXX', 'mobile', 2),
--   ('rocket', 'Rocket Personal', '01XXXXXXXXX', 'mobile', 3);