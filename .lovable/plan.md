# SuperAdmin Panel — Phase 1 Implementation Plan

## Scope (ei message-er 3 ta section)
1. 🔐 Firm & Tenant Management — 6 features
2. 👥 User Management — 7 features
3. 💳 Subscription & Billing — 7 features

Total: ~20 features, 1 DB migration, ~25 files.

---

## Step 1 — Database Migration (tumi Supabase SQL Editor-e paste korbe)

File: `supabase-migrations/step31-superadmin.sql`

```sql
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

-- 8. Bootstrap: grant super_admin to first user (tumi nijer email diye chalabe alada)
-- INSERT INTO public.user_roles (user_id, role) 
-- SELECT id, 'super_admin' FROM auth.users WHERE email = 'YOUR_EMAIL@example.com';

notify pgrst, 'reload schema';
```

---

## Step 2 — Server Functions (`src/lib/superadmin.functions.ts`)

Sob server fn `requireSupabaseAuth` middleware diye protected, ar handler-er top-e `is_super_admin()` check. supabaseAdmin diye cross-firm operations.

**Firms:**
- `listFirms({ search, status })` — sob firm + user count + case count + storage
- `getFirmDetails({ firmId })`
- `suspendFirm({ firmId, reason })`
- `activateFirm({ firmId })`
- `softDeleteFirm({ firmId })` — sets deleted_at
- `restoreFirm({ firmId })` — within 30 days
- `createFirmManual({ name, ownerEmail, plan })`
- `impersonateFirmOwner({ firmId })` — uses admin.generateLink('magiclink'), returns URL

**Users:**
- `listUsers({ search, firmId })`
- `forcePasswordReset({ userId })` — generateLink('recovery')
- `setUserDisabled({ userId, disabled, reason })`
- `deleteUser({ userId })` — supabaseAdmin.auth.admin.deleteUser
- `overrideUserRole({ userId, role })`
- `triggerEmailVerification({ userId })`
- `reset2FA({ userId })` — admin.mfa.deleteFactor for all factors

**Subscriptions:**
- `listSubscriptions({ status })`
- `assignPlan({ firmId, planId, durationMonths })`
- `extendTrial({ firmId, days })`
- `listFailedPayments()`
- `refundPayment({ paymentId, amount })` — manual flag only (real refund needs payment provider)
- `revenueAnalytics()` — MRR, ARR, churn, LTV from subscriptions + payments tables

**Coupons:**
- `listCoupons()`, `createCoupon()`, `updateCoupon()`, `deleteCoupon()`

Each mutation writes a row to `superadmin_audit_log`.

---

## Step 3 — Auth Guard

`src/routes/_superadmin.tsx` — pathless layout route:
- `beforeLoad`: check `context.auth.isAuthenticated`, then call new server fn `checkSuperAdmin()` that returns boolean
- Redirect to `/dashboard` with toast if not super admin
- Renders `<SuperAdminLayout><Outlet /></SuperAdminLayout>`

`useSuperAdmin()` hook for component-level checks.

---

## Step 4 — Routes (under `src/routes/_superadmin/`)

```
_superadmin.tsx                    → layout + guard
_superadmin/superadmin.tsx         → /superadmin (overview dashboard)
_superadmin/superadmin.firms.tsx   → firms list + filters
_superadmin/superadmin.firms.$firmId.tsx  → firm detail + actions
_superadmin/superadmin.users.tsx   → users list cross-firm
_superadmin/superadmin.subscriptions.tsx  → subs + revenue analytics
_superadmin/superadmin.coupons.tsx → coupon CRUD
_superadmin/superadmin.audit.tsx   → audit log viewer
```

---

## Step 5 — Components (`src/components/superadmin/`)

- `SuperAdminLayout.tsx` — sidebar nav (Firms, Users, Subscriptions, Coupons, Audit) + topbar with "Exit SuperAdmin" button
- `FirmRow.tsx`, `FirmDetailSheet.tsx`, `SuspendFirmDialog.tsx`
- `UserRow.tsx`, `UserActionsMenu.tsx`, `RoleOverrideDialog.tsx`
- `SubscriptionRow.tsx`, `AssignPlanSheet.tsx`, `ExtendTrialDialog.tsx`
- `CouponForm.tsx`, `RevenueChart.tsx` (recharts MRR/ARR cards)
- `ImpersonationBanner.tsx` — sticky red banner when impersonating

---

## Step 6 — i18n

New namespace `superadmin` for all 6 languages (bn/en/hi/es/fa/de). Bn-first per project memory.

---

## Step 7 — Navigation Entry

`MoreSheet.tsx` ba sidebar-e ekta "Super Admin" entry, `useSuperAdmin()` hook diye conditional render.

---

## Notes / Caveats

1. **Real payment refunds** Lovable Cloud built-in payments na thaka porjonto manual flag only — actual money refund payment provider connect korar pore add hobe.
2. **Impersonation** magic-link based — admin link generate kore copy korbe, naki click korle nijer browser-e firm owner hisebe login hoye jabe. Audit log e entry hobe.
3. **MRR/ARR calc** subscriptions + plans table-er existing structure-er upor depend korbe; first read kore confirm korbo.
4. **Bootstrap super admin** — migration-er sesh comment-e tomar email diye INSERT chalate hobe, naile panel e dhokar way nai.

---

## Execution Order (after approval)

1. Read existing `step24-plans.sql`, `step25-subscription-autocreate.sql`, `useBilling.ts`, `usePlans.ts` schema confirm korte
2. Write migration SQL (Step 1)
3. Write all server functions (Step 2) — one file
4. Write guard + layout (Step 3, 5)
5. Write 7 routes (Step 4)
6. Add i18n strings (Step 6)
7. Add nav entry (Step 7)
8. Tomake instruct korbo: SQL paste koro + nijer email diye INSERT chalao

Confirm korle shuru korchi. Naile kon part-ta diye start korbo bolo (e.g. shudhu Firms section first), naki Phase 1 puro ekbare jabe?