-- ============================================================
-- Step 18: BD Payments (bKash/Nagad/Rocket + Crypto) + Storage
-- Run this in your Supabase SQL editor.
-- ============================================================

-- 1) Storage bucket for documents (private, signed URLs)
insert into storage.buckets (id, name, public)
values ('client-documents', 'client-documents', false)
on conflict (id) do nothing;

-- Allow authenticated users to read/write only inside their firm folder.
drop policy if exists "firm_read_own_docs" on storage.objects;
create policy "firm_read_own_docs"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'client-documents'
    and (storage.foldername(name))[1] in (
      select firm_id::text from public.user_profiles where id = auth.uid()
    )
  );

drop policy if exists "firm_write_own_docs" on storage.objects;
create policy "firm_write_own_docs"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'client-documents'
    and (storage.foldername(name))[1] in (
      select firm_id::text from public.user_profiles where id = auth.uid()
    )
  );

drop policy if exists "firm_delete_own_docs" on storage.objects;
create policy "firm_delete_own_docs"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'client-documents'
    and (storage.foldername(name))[1] in (
      select firm_id::text from public.user_profiles where id = auth.uid()
    )
  );

-- 2) Payment transactions (manual verification flow)
create type payment_method_t as enum ('bkash', 'nagad', 'rocket', 'crypto_usdt_trc20', 'crypto_btc', 'crypto_eth');
create type payment_status_t as enum ('pending', 'verified', 'rejected');

create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firm_profiles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null check (plan in ('solo', 'team', 'enterprise')),
  billing_cycle text not null default 'monthly' check (billing_cycle in ('monthly', 'yearly')),
  amount_bdt numeric(12,2) not null,
  method payment_method_t not null,
  sender_number text,             -- bkash/nagad/rocket from-number
  transaction_id text not null,   -- TrxID or crypto txn hash
  crypto_wallet text,             -- which wallet they sent to
  notes text,
  status payment_status_t not null default 'pending',
  verified_by uuid references auth.users(id),
  verified_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now()
);

grant select, insert on public.payment_transactions to authenticated;
grant all on public.payment_transactions to service_role;

alter table public.payment_transactions enable row level security;

drop policy if exists "firm_view_own_payments" on public.payment_transactions;
create policy "firm_view_own_payments" on public.payment_transactions
  for select to authenticated
  using (firm_id in (select firm_id from public.user_profiles where id = auth.uid()));

drop policy if exists "firm_insert_own_payments" on public.payment_transactions;
create policy "firm_insert_own_payments" on public.payment_transactions
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and firm_id in (select firm_id from public.user_profiles where id = auth.uid())
  );

create index if not exists idx_payments_firm_status on public.payment_transactions(firm_id, status, created_at desc);