-- ============================================================
-- Step 37: Client-side payment submissions on public invoice
-- Run this in the Supabase SQL editor.
--
-- Flow:
--   1) Client opens /invoice/:share_token, taps "I have paid"
--   2) Client submits method + txn id + optional receipt image
--      via anonymous RPC submit_client_payment(<share_token>, ...)
--   3) Advocate sees pending submission on invoice detail page,
--      approves -> becomes a real payments row (or rejects).
-- ============================================================

-- 1) Public bucket for client-uploaded receipts (private, signed URLs).
insert into storage.buckets (id, name, public)
values ('client-payment-receipts', 'client-payment-receipts', false)
on conflict (id) do nothing;

-- Anonymous inserts are allowed only via the RPC (which uses service_role
-- semantics via SECURITY DEFINER + signed uploads). We still allow direct
-- uploads from anon so a client can PUT the file before calling the RPC.
drop policy if exists "anon_upload_receipts" on storage.objects;
create policy "anon_upload_receipts"
  on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'client-payment-receipts');

drop policy if exists "firm_read_client_receipts" on storage.objects;
create policy "firm_read_client_receipts"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'client-payment-receipts'
    and (storage.foldername(name))[1] in (
      select firm_id::text from public.user_profiles where id = auth.uid()
    )
  );

-- 2) Submission table
do $$ begin
  create type client_payment_status_t as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

create table if not exists public.client_payment_submissions (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  firm_id uuid not null references public.firm_profiles(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  method text not null check (method in ('bkash','nagad','rocket','bank_transfer','cash','card','other')),
  transaction_id text,
  sender_name text,
  sender_number text,
  paid_on date,
  note text,
  receipt_url text,
  status client_payment_status_t not null default 'pending',
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  rejection_reason text,
  resulting_payment_id uuid references public.payments(id) on delete set null,
  created_at timestamptz not null default now()
);

grant select, update on public.client_payment_submissions to authenticated;
grant all on public.client_payment_submissions to service_role;

alter table public.client_payment_submissions enable row level security;

drop policy if exists "firm_view_client_submissions" on public.client_payment_submissions;
create policy "firm_view_client_submissions"
  on public.client_payment_submissions for select to authenticated
  using (firm_id = public.get_user_firm_id());

drop policy if exists "firm_review_client_submissions" on public.client_payment_submissions;
create policy "firm_review_client_submissions"
  on public.client_payment_submissions for update to authenticated
  using (firm_id = public.get_user_firm_id())
  with check (firm_id = public.get_user_firm_id());

create index if not exists idx_client_payment_sub_invoice
  on public.client_payment_submissions(invoice_id, status, created_at desc);

-- 3) Anonymous submission RPC — verifies share_token, inserts pending row.
create or replace function public.submit_client_payment(
  p_share_token text,
  p_amount numeric,
  p_method text,
  p_transaction_id text default null,
  p_sender_name text default null,
  p_sender_number text default null,
  p_paid_on date default null,
  p_note text default null,
  p_receipt_url text default null
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inv public.invoices%rowtype;
  v_id uuid;
begin
  if coalesce(trim(p_share_token), '') = '' then
    raise exception 'Invalid share token';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Invalid amount';
  end if;
  if p_method not in ('bkash','nagad','rocket','bank_transfer','cash','card','other') then
    raise exception 'Invalid payment method';
  end if;

  select * into v_inv from public.invoices where share_token = p_share_token;
  if v_inv.id is null then
    raise exception 'Invoice not found';
  end if;

  insert into public.client_payment_submissions
    (invoice_id, firm_id, amount, method, transaction_id, sender_name,
     sender_number, paid_on, note, receipt_url)
  values
    (v_inv.id, v_inv.firm_id, p_amount, p_method,
     nullif(trim(p_transaction_id),''), nullif(trim(p_sender_name),''),
     nullif(trim(p_sender_number),''), p_paid_on,
     nullif(trim(p_note),''), nullif(trim(p_receipt_url),''))
  returning id into v_id;

  return v_id;
end;
$$;

grant execute on function public.submit_client_payment(text, numeric, text, text, text, text, date, text, text)
  to anon, authenticated;

-- 4) Approve RPC — creates a payments row and marks the submission approved.
create or replace function public.approve_client_payment(p_submission_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub public.client_payment_submissions%rowtype;
  v_firm uuid := public.get_user_firm_id();
  v_role text := public.get_user_role();
  v_pay_id uuid;
  v_method text;
begin
  if v_firm is null then raise exception 'Not authenticated'; end if;
  if v_role not in ('owner','senior_lawyer','junior_lawyer') then
    raise exception 'Not authorized';
  end if;

  select * into v_sub from public.client_payment_submissions where id = p_submission_id;
  if v_sub.id is null then raise exception 'Submission not found'; end if;
  if v_sub.firm_id <> v_firm then raise exception 'Wrong firm'; end if;
  if v_sub.status <> 'pending' then raise exception 'Already reviewed'; end if;

  v_method := case when v_sub.method in ('cash','bkash','nagad','rocket','bank_transfer','cheque','card','other')
                    then v_sub.method else 'other' end;

  insert into public.payments
    (invoice_id, firm_id, amount, payment_date, payment_method, reference_number, note, recorded_by)
  values
    (v_sub.invoice_id, v_sub.firm_id, v_sub.amount,
     coalesce(v_sub.paid_on, current_date), v_method,
     v_sub.transaction_id,
     trim(concat_ws(' | ',
       'Client submission',
       nullif(v_sub.sender_name,''),
       case when v_sub.sender_number is not null then 'From: ' || v_sub.sender_number end,
       v_sub.note)),
     auth.uid())
  returning id into v_pay_id;

  update public.client_payment_submissions
     set status = 'approved',
         reviewed_by = auth.uid(),
         reviewed_at = now(),
         resulting_payment_id = v_pay_id
   where id = p_submission_id;

  return v_pay_id;
end;
$$;

grant execute on function public.approve_client_payment(uuid) to authenticated;

-- 5) Reject RPC
create or replace function public.reject_client_payment(p_submission_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_firm uuid := public.get_user_firm_id();
  v_role text := public.get_user_role();
begin
  if v_firm is null then raise exception 'Not authenticated'; end if;
  if v_role not in ('owner','senior_lawyer','junior_lawyer') then
    raise exception 'Not authorized';
  end if;

  update public.client_payment_submissions
     set status = 'rejected',
         reviewed_by = auth.uid(),
         reviewed_at = now(),
         rejection_reason = nullif(trim(p_reason),'')
   where id = p_submission_id
     and firm_id = v_firm
     and status = 'pending';
end;
$$;

grant execute on function public.reject_client_payment(uuid, text) to authenticated;

-- 6) Signed URL helper for receipts (advocate side)
create or replace function public.sign_client_receipt(p_path text, p_expires int default 600)
returns text
language plpgsql
security definer
set search_path = public, storage
as $$
declare
  v_firm uuid := public.get_user_firm_id();
begin
  if v_firm is null then raise exception 'Not authenticated'; end if;
  if (storage.foldername(p_path))[1] <> v_firm::text then
    raise exception 'Forbidden';
  end if;
  return null; -- signing happens client-side; this fn exists for RLS check only
end;
$$;