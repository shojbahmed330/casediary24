CREATE EXTENSION IF NOT EXISTS pgcrypto;
SET search_path = public, extensions;

-- CaseDiary: combined SQL Editor migration
-- Source: the checked-in supabase-migrations files listed below.
-- IMPORTANT: This is a one-time initial install bundle, not a safe rerun script.
-- Do not run if any included migration has already been applied to this database.
-- Back up the database and test in a non-production project first.
-- This bundle was not executed against or introspected from the live Supabase project.
--
-- Security adjustment in Step 12: anonymous direct table access to portal sessions,
-- OTP rows, and client messages is disabled. The public RPC functions remain.
-- Client-side anonymous message queries need a session-validated server/RPC path.
--
-- Included order:
--   01. step0-base.sql
--   02. step0b-voice-notes.sql
--   03. step5-migration.sql
--   04. step6-migration.sql
--   05. step7-migration.sql
--   06. step8-tasks.sql
--   07. step8-shares-rpc.sql
--   08. step9-billing.sql
--   09. step10-team.sql
--   10. step11-notifications.sql
--   11. step12-portal.sql
--   12. step13-ai.sql
--   13. step14-reports.sql
--   14. step15-settings.sql
--   15. step17-performance-indexes.sql
--   16. step18-payments-and-storage.sql
--   17. step19-push-recurring.sql
--   18. step22-medium-fixes.sql
--   19. step23-dashboard-prefs.sql
--   20. step24-plans.sql
--   21. step25-subscription-autocreate.sql
--   22. step26-fix-usage-rpc.sql
--   23. step27-court-dates-outcome.sql
--   24. step28-fix-calendar-rpc.sql
--   25. step29-dedupe-hearing-reminders.sql
--   26. step30-user-profile-extras.sql
--   27. step31-superadmin.sql
--   28. step32-payment-methods.sql
--   29. step33-whatsapp-log.sql
--   30. step34-scheduled-backup.sql
--   31. step35-mfa-recovery-codes.sql
--   32. step36-payment-verification-polish.sql
--   33. step37-client-payment-submissions.sql
--   34. step38-phase3-collab.sql



-- ============================================================================
-- step0-base.sql
-- ============================================================================
-- Step 0: Base schema — run this FIRST, before step5/6/7/8.
-- Creates the foundational tables that later migrations ALTER.
-- Paste into Supabase SQL Editor (project: jkvsclmllkxpzpcvmhyt).

-- =========================================================
-- FIRM
-- =========================================================
CREATE TABLE IF NOT EXISTS firm_profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  primary_court TEXT,
  bar_council_id TEXT,
  office_address TEXT,
  office_phone TEXT,
  practice_areas TEXT[] DEFAULT '{}',
  invite_code TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================
-- USER PROFILES (linked to auth.users)
-- =========================================================
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'junior_lawyer'
    CHECK (role IN ('owner','senior_lawyer','junior_lawyer','clerk','intern')),
  avatar_url TEXT,
  years_experience TEXT,
  notification_sms BOOLEAN DEFAULT true,
  notification_app BOOLEAN DEFAULT true,
  notification_task BOOLEAN DEFAULT true,
  notification_payment BOOLEAN DEFAULT true,
  onboarding_completed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================
-- CLIENTS
-- =========================================================
CREATE TABLE IF NOT EXISTS clients (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  phone2 TEXT,
  email TEXT,
  nid_number TEXT,
  gender TEXT,
  date_of_birth DATE,
  occupation TEXT,
  address TEXT,
  district TEXT,
  thana TEXT,
  father_name TEXT,
  mother_name TEXT,
  relation_type TEXT,
  referred_by TEXT,
  case_types TEXT[] DEFAULT '{}',
  assigned_lawyer_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  retainer_amount DECIMAL(12,2),
  portal_enabled BOOLEAN DEFAULT false,
  portal_phone TEXT,
  portal_invite_token TEXT,
  portal_last_login TIMESTAMPTZ,
  tags TEXT[] DEFAULT '{}',
  is_vip BOOLEAN DEFAULT false,
  avatar_url TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active','inactive','archived')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS client_notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  pinned BOOLEAN DEFAULT false,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================
-- CASES (step5 will ALTER to add more columns)
-- =========================================================
CREATE TABLE IF NOT EXISTS cases (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  case_title TEXT NOT NULL,
  case_number TEXT,
  case_type TEXT,
  court_name TEXT,
  filing_date DATE,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active','pending','hearing','judgement_pending','won','lost','settled','withdrawn','archived')),
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  assigned_lawyer_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS court_dates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE,
  hearing_date DATE NOT NULL,
  status TEXT DEFAULT 'scheduled'
    CHECK (status IN ('scheduled','completed','adjourned','cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS case_notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  pinned BOOLEAN DEFAULT false,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS case_team (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE NOT NULL,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE,
  role_in_case TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (case_id, user_id)
);

-- =========================================================
-- VOICE NOTES (referenced by court_dates & tasks)
-- =========================================================
CREATE TABLE IF NOT EXISTS voice_notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  case_id UUID REFERENCES cases(id) ON DELETE SET NULL,
  storage_path TEXT NOT NULL,
  duration_seconds INTEGER,
  transcript TEXT,
  language TEXT DEFAULT 'bn',
  mime_type TEXT DEFAULT 'audio/webm',
  size_bytes BIGINT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================
-- DOCUMENTS (step7 will ALTER to add more columns)
-- =========================================================
CREATE TABLE IF NOT EXISTS client_documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  uploaded_by_user_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT,
  size_bytes BIGINT,
  category TEXT DEFAULT 'general',
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================
-- TASKS (step8 will ALTER to add more columns)
-- =========================================================
CREATE TABLE IF NOT EXISTS tasks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  case_id UUID REFERENCES cases(id) ON DELETE SET NULL,
  assigned_to UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'todo'
    CHECK (status IN ('todo','in_progress','done','cancelled')),
  priority TEXT NOT NULL DEFAULT 'normal'
    CHECK (priority IN ('low','normal','high','urgent')),
  due_date DATE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================
-- INVOICES (basic; for client billing tab)
-- =========================================================
CREATE TABLE IF NOT EXISTS invoices (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  case_id UUID REFERENCES cases(id) ON DELETE SET NULL,
  invoice_number TEXT,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  paid_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'unpaid'
    CHECK (status IN ('draft','unpaid','partial','paid','overdue','cancelled')),
  description TEXT,
  due_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================
-- ACTIVITY LOG
-- =========================================================
CREATE TABLE IF NOT EXISTS activity_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE,
  user_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL,
  entity_type TEXT,
  entity_id UUID,
  entity_name TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =========================================================
-- GRANTS (Supabase Data API)
-- =========================================================
GRANT SELECT, INSERT, UPDATE, DELETE ON
  firm_profiles, user_profiles, clients, client_notes,
  cases, court_dates, case_notes, case_team,
  client_documents, tasks, invoices, activity_log, voice_notes
  TO authenticated;

GRANT ALL ON
  firm_profiles, user_profiles, clients, client_notes,
  cases, court_dates, case_notes, case_team,
  client_documents, tasks, invoices, activity_log, voice_notes
  TO service_role;

-- =========================================================
-- RLS — enable on all tables; policies scoped by firm_id
-- =========================================================
ALTER TABLE firm_profiles    ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles    ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients          ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_notes     ENABLE ROW LEVEL SECURITY;
ALTER TABLE cases            ENABLE ROW LEVEL SECURITY;
ALTER TABLE court_dates      ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_notes       ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_team        ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks            ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices         ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log     ENABLE ROW LEVEL SECURITY;
ALTER TABLE voice_notes      ENABLE ROW LEVEL SECURITY;

-- Helper: return current user's firm_id
CREATE OR REPLACE FUNCTION public.current_firm_id()
RETURNS UUID
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT firm_id FROM public.user_profiles WHERE id = auth.uid()
$$;

-- user_profiles: user can read all profiles in their firm, edit own
DROP POLICY IF EXISTS up_select  ON user_profiles;
DROP POLICY IF EXISTS up_insert  ON user_profiles;
DROP POLICY IF EXISTS up_update  ON user_profiles;
CREATE POLICY up_select ON user_profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR firm_id = public.current_firm_id());
CREATE POLICY up_insert ON user_profiles FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());
CREATE POLICY up_update ON user_profiles FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- firm_profiles: members can read/update their firm; any auth user can create
DROP POLICY IF EXISTS fp_select ON firm_profiles;
DROP POLICY IF EXISTS fp_insert ON firm_profiles;
DROP POLICY IF EXISTS fp_update ON firm_profiles;
CREATE POLICY fp_select ON firm_profiles FOR SELECT TO authenticated
  USING (id = public.current_firm_id() OR true);
CREATE POLICY fp_insert ON firm_profiles FOR INSERT TO authenticated
  WITH CHECK (true);
CREATE POLICY fp_update ON firm_profiles FOR UPDATE TO authenticated
  USING (id = public.current_firm_id());

-- Generic firm-scoped policy for all data tables
DO $$
DECLARE t TEXT;
BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'clients','client_notes','cases','court_dates','case_notes','case_team',
    'client_documents','tasks','invoices','activity_log','voice_notes'
  ])
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I_all ON %I', t, t);
    EXECUTE format(
      'CREATE POLICY %I_all ON %I FOR ALL TO authenticated ' ||
      'USING (firm_id = public.current_firm_id()) ' ||
      'WITH CHECK (firm_id = public.current_firm_id())',
      t, t
    );
  END LOOP;
END $$;

-- court_dates / case_notes / case_team rows may be inserted with firm_id NULL
-- (the code sometimes derives it from the parent case). Loosen check:
DROP POLICY IF EXISTS court_dates_all ON court_dates;
CREATE POLICY court_dates_all ON court_dates FOR ALL TO authenticated
  USING (
    firm_id = public.current_firm_id()
    OR EXISTS (SELECT 1 FROM cases c WHERE c.id = court_dates.case_id AND c.firm_id = public.current_firm_id())
  )
  WITH CHECK (
    firm_id IS NULL
    OR firm_id = public.current_firm_id()
    OR EXISTS (SELECT 1 FROM cases c WHERE c.id = court_dates.case_id AND c.firm_id = public.current_firm_id())
  );

-- =========================================================
-- AUTO-CREATE user_profile on signup
-- =========================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE PLPGSQL SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'role', 'junior_lawyer')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- step0b-voice-notes.sql
-- ============================================================================
-- Patch: add voice_notes table (missing from initial step0 run)
-- Run this BEFORE step5-migration.sql

CREATE TABLE IF NOT EXISTS voice_notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  case_id UUID REFERENCES cases(id) ON DELETE SET NULL,
  storage_path TEXT NOT NULL,
  duration_seconds INTEGER,
  transcript TEXT,
  language TEXT DEFAULT 'bn',
  mime_type TEXT DEFAULT 'audio/webm',
  size_bytes BIGINT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON voice_notes TO authenticated;
GRANT ALL ON voice_notes TO service_role;

ALTER TABLE voice_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS voice_notes_all ON voice_notes;
CREATE POLICY voice_notes_all ON voice_notes FOR ALL TO authenticated
  USING (firm_id = public.current_firm_id())
  WITH CHECK (firm_id IS NULL OR firm_id = public.current_firm_id());

-- =========================================================
-- Helper function aliases (step5/6/7/8 expect these names)
-- =========================================================
CREATE OR REPLACE FUNCTION public.get_user_firm_id()
RETURNS UUID
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT firm_id FROM public.user_profiles WHERE id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT role FROM public.user_profiles WHERE id = auth.uid()
$$;

GRANT EXECUTE ON FUNCTION public.get_user_firm_id() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_user_role()    TO authenticated, anon;

-- ============================================================================
-- step5-migration.sql
-- ============================================================================
-- Step 5: Case Management Module — schema expansion
-- Run this in Supabase SQL Editor (project: jkvsclmllkxpzpcvmhyt)

-- Compatibility prerequisites for projects that already ran the older Step 0.
-- These are safe to re-run and prevent missing dependency errors in Step 5+.
CREATE OR REPLACE FUNCTION public.get_user_firm_id()
RETURNS UUID
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT firm_id FROM public.user_profiles WHERE id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT role FROM public.user_profiles WHERE id = auth.uid()
$$;

GRANT EXECUTE ON FUNCTION public.get_user_firm_id() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_user_role() TO authenticated, anon;

CREATE TABLE IF NOT EXISTS voice_notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  case_id UUID REFERENCES cases(id) ON DELETE SET NULL,
  storage_path TEXT NOT NULL,
  duration_seconds INTEGER,
  transcript TEXT,
  language TEXT DEFAULT 'bn',
  mime_type TEXT DEFAULT 'audio/webm',
  size_bytes BIGINT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON voice_notes TO authenticated;
GRANT ALL ON voice_notes TO service_role;

ALTER TABLE voice_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS voice_notes_all ON voice_notes;
CREATE POLICY voice_notes_all ON voice_notes FOR ALL TO authenticated
  USING (firm_id = public.get_user_firm_id())
  WITH CHECK (firm_id IS NULL OR firm_id = public.get_user_firm_id());

ALTER TABLE client_notes
  ADD COLUMN IF NOT EXISTS is_private BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS portal_invite_sent_at TIMESTAMPTZ;

ALTER TABLE client_documents
  ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false;

ALTER TABLE activity_log
  ADD COLUMN IF NOT EXISTS description TEXT;

-- Expand cases table
ALTER TABLE cases
  ADD COLUMN IF NOT EXISTS opposite_party TEXT,
  ADD COLUMN IF NOT EXISTS opposite_lawyer TEXT,
  ADD COLUMN IF NOT EXISTS opposite_lawyer_phone TEXT,
  ADD COLUMN IF NOT EXISTS judge_name TEXT,
  ADD COLUMN IF NOT EXISTS bench_number TEXT,
  ADD COLUMN IF NOT EXISTS act_section TEXT,
  ADD COLUMN IF NOT EXISTS relief_sought TEXT,
  ADD COLUMN IF NOT EXISTS case_value DECIMAL(14,2),
  ADD COLUMN IF NOT EXISTS fee_type TEXT DEFAULT 'flat'
    CHECK (fee_type IN ('flat','hourly','contingency','retainer')),
  ADD COLUMN IF NOT EXISTS agreed_fee DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS is_archived BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS won_date DATE,
  ADD COLUMN IF NOT EXISTS closed_notes TEXT,
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Expand court_dates table
ALTER TABLE court_dates
  ADD COLUMN IF NOT EXISTS court_name TEXT,
  ADD COLUMN IF NOT EXISTS hearing_type TEXT DEFAULT 'regular'
    CHECK (hearing_type IN ('initial','regular','evidence','argument','judgment','order','bail','urgent','other')),
  ADD COLUMN IF NOT EXISTS purpose TEXT,
  ADD COLUMN IF NOT EXISTS order_passed TEXT,
  ADD COLUMN IF NOT EXISTS outcome_notes TEXT,
  ADD COLUMN IF NOT EXISTS next_date_reason TEXT,
  ADD COLUMN IF NOT EXISTS next_date_set DATE,
  ADD COLUMN IF NOT EXISTS documents_submitted TEXT[],
  ADD COLUMN IF NOT EXISTS attendees TEXT[],
  ADD COLUMN IF NOT EXISTS hearing_time TIME,
  ADD COLUMN IF NOT EXISTS court_room TEXT,
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS assigned_lawyer_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS voice_note_id UUID REFERENCES voice_notes(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE court_dates DROP CONSTRAINT IF EXISTS court_dates_status_check;
ALTER TABLE court_dates ADD CONSTRAINT court_dates_status_check
  CHECK (status IN ('scheduled','completed','adjourned','cancelled','urgent'));

-- Case team
CREATE TABLE IF NOT EXISTS case_team (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE NOT NULL,
  role_in_case TEXT DEFAULT 'associate'
    CHECK (role_in_case IN ('lead','associate','clerk','researcher','intern')),
  added_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  added_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(case_id, user_id)
);

-- Case notes
CREATE TABLE IF NOT EXISTS case_notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  note_type TEXT DEFAULT 'general'
    CHECK (note_type IN ('general','strategy','legal_point','client_instruction','court_observation','reminder')),
  is_private BOOLEAN DEFAULT false,
  pinned BOOLEAN DEFAULT false,
  hearing_id UUID REFERENCES court_dates(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE case_team
  ADD COLUMN IF NOT EXISTS firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS role_in_case TEXT DEFAULT 'associate',
  ADD COLUMN IF NOT EXISTS added_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS added_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE case_notes
  ADD COLUMN IF NOT EXISTS note_type TEXT DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS is_private BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS pinned BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS hearing_id UUID REFERENCES court_dates(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

GRANT SELECT, INSERT, UPDATE, DELETE ON case_team, case_notes TO authenticated;
GRANT ALL ON case_team, case_notes TO service_role;

ALTER TABLE case_team ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Firm members view case team" ON case_team;
CREATE POLICY "Firm members view case team" ON case_team
  FOR SELECT USING (case_id IN (SELECT id FROM cases WHERE firm_id = get_user_firm_id()));

DROP POLICY IF EXISTS "Lawyers manage case team" ON case_team;
CREATE POLICY "Lawyers manage case team" ON case_team
  FOR ALL USING (
    case_id IN (SELECT id FROM cases WHERE firm_id = get_user_firm_id())
    AND get_user_role() IN ('owner','senior_lawyer','junior_lawyer')
  );

DROP POLICY IF EXISTS "Firm members view case notes" ON case_notes;
CREATE POLICY "Firm members view case notes" ON case_notes
  FOR SELECT USING (
    firm_id = get_user_firm_id()
    AND (is_private = false OR created_by = auth.uid()
         OR get_user_role() IN ('owner','senior_lawyer'))
  );

DROP POLICY IF EXISTS "Firm members manage case notes" ON case_notes;
CREATE POLICY "Firm members manage case notes" ON case_notes
  FOR ALL USING (firm_id = get_user_firm_id());

-- Summary function for case detail header
CREATE OR REPLACE FUNCTION get_case_summary(p_case_id UUID)
RETURNS JSONB AS $$
BEGIN
  RETURN jsonb_build_object(
    'total_hearings', (SELECT COUNT(*) FROM court_dates WHERE case_id = p_case_id),
    'completed_hearings', (SELECT COUNT(*) FROM court_dates WHERE case_id = p_case_id AND status = 'completed'),
    'next_hearing', (
      SELECT jsonb_build_object('date', hearing_date, 'court', court_name, 'type', hearing_type)
      FROM court_dates WHERE case_id = p_case_id
        AND hearing_date >= CURRENT_DATE AND status = 'scheduled'
      ORDER BY hearing_date ASC LIMIT 1
    ),
    'last_hearing', (
      SELECT jsonb_build_object('date', hearing_date, 'outcome', outcome_notes)
      FROM court_dates WHERE case_id = p_case_id AND status = 'completed'
      ORDER BY hearing_date DESC LIMIT 1
    ),
    'document_count', (
      SELECT COUNT(*) FROM client_documents cd
      JOIN cases c ON c.client_id = cd.client_id
      WHERE c.id = p_case_id AND cd.is_deleted = false
    ),
    'task_count', 0,
    'days_since_filing', (SELECT CURRENT_DATE - filing_date FROM cases WHERE id = p_case_id)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_client_summary(p_client_id UUID, p_firm_id UUID)
RETURNS JSONB AS $$
BEGIN
  RETURN jsonb_build_object(
    'active_cases', (SELECT COUNT(*) FROM cases WHERE client_id = p_client_id AND firm_id = p_firm_id AND status IN ('active','pending','hearing','judgement_pending')),
    'total_cases', (SELECT COUNT(*) FROM cases WHERE client_id = p_client_id AND firm_id = p_firm_id),
    'next_hearing', (
      SELECT MIN(cd.hearing_date) FROM court_dates cd
      JOIN cases c ON c.id = cd.case_id
      WHERE c.client_id = p_client_id AND c.firm_id = p_firm_id
        AND cd.hearing_date >= CURRENT_DATE AND cd.status != 'cancelled'
    ),
    'total_billed', (SELECT COALESCE(SUM(amount),0) FROM invoices WHERE client_id = p_client_id AND firm_id = p_firm_id),
    'total_paid', (SELECT COALESCE(SUM(paid_amount),0) FROM invoices WHERE client_id = p_client_id AND firm_id = p_firm_id),
    'document_count', (SELECT COUNT(*) FROM client_documents WHERE client_id = p_client_id AND firm_id = p_firm_id AND COALESCE(is_deleted,false) = false),
    'last_activity', (SELECT MAX(created_at) FROM activity_log WHERE entity_id = p_client_id AND firm_id = p_firm_id)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_dashboard_summary(p_firm_id UUID, p_user_id UUID)
RETURNS JSONB AS $$
DECLARE week_to DATE := CURRENT_DATE + 7;
BEGIN
  RETURN jsonb_build_object(
    'active_cases', (SELECT COUNT(*) FROM cases WHERE firm_id = p_firm_id AND status IN ('active','pending','hearing','judgement_pending')),
    'total_clients', (SELECT COUNT(*) FROM clients WHERE firm_id = p_firm_id AND status != 'archived'),
    'today_hearings', (SELECT COUNT(*) FROM court_dates WHERE firm_id = p_firm_id AND hearing_date = CURRENT_DATE AND status != 'cancelled'),
    'week_hearings', (SELECT COUNT(*) FROM court_dates WHERE firm_id = p_firm_id AND hearing_date BETWEEN CURRENT_DATE AND week_to AND status != 'cancelled'),
    'pending_tasks', (SELECT COUNT(*) FROM tasks WHERE firm_id = p_firm_id AND status IN ('todo','in_progress') AND (assigned_to = p_user_id OR created_by = p_user_id)),
    'overdue_tasks', (SELECT COUNT(*) FROM tasks WHERE firm_id = p_firm_id AND status IN ('todo','in_progress') AND due_date < CURRENT_DATE AND (assigned_to = p_user_id OR created_by = p_user_id)),
    'unpaid_invoices', (SELECT COUNT(*) FROM invoices WHERE firm_id = p_firm_id AND status IN ('unpaid','partial','overdue')),
    'month_income', (SELECT COALESCE(SUM(paid_amount),0) FROM invoices WHERE firm_id = p_firm_id AND status IN ('paid','partial') AND created_at >= date_trunc('month', NOW()))
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_case_summary(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_client_summary(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_dashboard_summary(UUID, UUID) TO authenticated;

-- Trigger: bump cases.updated_at when court_dates changes
CREATE OR REPLACE FUNCTION update_case_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE cases SET updated_at = NOW() WHERE id = NEW.case_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS court_date_changes_case_updated_at ON court_dates;
CREATE TRIGGER court_date_changes_case_updated_at
  AFTER INSERT OR UPDATE ON court_dates
  FOR EACH ROW EXECUTE FUNCTION update_case_timestamp();

-- ============================================================================
-- step6-migration.sql
-- ============================================================================
-- ============================================
-- CaseDiary Step 6: Court Date & Calendar Management
-- Run in Supabase SQL Editor.
-- ============================================

-- 1) Bangladesh court holidays
CREATE TABLE IF NOT EXISTS court_holidays (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  holiday_date DATE NOT NULL UNIQUE,
  holiday_name TEXT NOT NULL,
  holiday_name_bn TEXT NOT NULL,
  holiday_type TEXT DEFAULT 'national'
    CHECK (holiday_type IN ('national','court_specific','gazetted','weekly')),
  applies_to TEXT DEFAULT 'all'
    CHECK (applies_to IN ('all','supreme_court','district_court')),
  is_recurring_yearly BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2) Reminders
CREATE TABLE IF NOT EXISTS hearing_reminders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  court_date_id UUID REFERENCES court_dates(id) ON DELETE CASCADE,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE,
  reminder_type TEXT NOT NULL
    CHECK (reminder_type IN (
      'app_7d','app_3d','app_1d','app_morning',
      'sms_7d','sms_3d','sms_1d','sms_morning',
      'client_7d','client_3d','client_1d','client_morning'
    )),
  scheduled_for TIMESTAMPTZ NOT NULL,
  sent_at TIMESTAMPTZ,
  status TEXT DEFAULT 'pending'
    CHECK (status IN ('pending','sent','failed','cancelled')),
  recipient_type TEXT CHECK (recipient_type IN ('lawyer','client')),
  recipient_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS hearing_reminders_court_date_idx ON hearing_reminders(court_date_id);
CREATE INDEX IF NOT EXISTS hearing_reminders_scheduled_idx  ON hearing_reminders(scheduled_for);

-- 3) Personal calendar events
CREATE TABLE IF NOT EXISTS calendar_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  event_date DATE NOT NULL,
  start_time TIME,
  end_time TIME,
  event_type TEXT DEFAULT 'personal'
    CHECK (event_type IN ('personal','meeting','office','deadline','client_visit','other')),
  color TEXT DEFAULT '#1B3A6B',
  is_all_day BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS calendar_events_firm_date_idx ON calendar_events(firm_id, event_date);

GRANT SELECT ON court_holidays TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON hearing_reminders, calendar_events TO authenticated;
GRANT ALL ON court_holidays, hearing_reminders, calendar_events TO service_role;

-- RLS
ALTER TABLE court_holidays    ENABLE ROW LEVEL SECURITY;
ALTER TABLE hearing_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_events   ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read holidays" ON court_holidays;
CREATE POLICY "Anyone can read holidays" ON court_holidays
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Firm members view reminders" ON hearing_reminders;
CREATE POLICY "Firm members view reminders" ON hearing_reminders
  FOR SELECT USING (firm_id = get_user_firm_id());
DROP POLICY IF EXISTS "Firm members insert reminders" ON hearing_reminders;
CREATE POLICY "Firm members insert reminders" ON hearing_reminders
  FOR INSERT WITH CHECK (firm_id = get_user_firm_id());
DROP POLICY IF EXISTS "Firm members update reminders" ON hearing_reminders;
CREATE POLICY "Firm members update reminders" ON hearing_reminders
  FOR UPDATE USING (firm_id = get_user_firm_id());
DROP POLICY IF EXISTS "Firm members delete reminders" ON hearing_reminders;
CREATE POLICY "Firm members delete reminders" ON hearing_reminders
  FOR DELETE USING (firm_id = get_user_firm_id());

DROP POLICY IF EXISTS "Firm members manage calendar events" ON calendar_events;
CREATE POLICY "Firm members manage calendar events" ON calendar_events
  FOR ALL USING (firm_id = get_user_firm_id());

-- Seed BD holidays 2025-2026
INSERT INTO court_holidays
  (holiday_date, holiday_name, holiday_name_bn, holiday_type, is_recurring_yearly) VALUES
  ('2025-02-21','International Mother Language Day','আন্তর্জাতিক মাতৃভাষা দিবস','national',true),
  ('2025-03-17','Birth Anniversary of Bangabandhu','বঙ্গবন্ধুর জন্মবার্ষিকী','national',true),
  ('2025-03-26','Independence Day','স্বাধীনতা দিবস','national',true),
  ('2025-04-14','Bengali New Year','বাংলা নববর্ষ','national',true),
  ('2025-05-01','May Day','মে দিবস','national',true),
  ('2025-08-15','National Mourning Day','জাতীয় শোক দিবস','national',true),
  ('2025-12-16','Victory Day','বিজয় দিবস','national',true),
  ('2026-02-21','International Mother Language Day','আন্তর্জাতিক মাতৃভাষা দিবস','national',true),
  ('2026-03-17','Birth Anniversary of Bangabandhu','বঙ্গবন্ধুর জন্মবার্ষিকী','national',true),
  ('2026-03-26','Independence Day','স্বাধীনতা দিবস','national',true),
  ('2026-04-14','Bengali New Year','বাংলা নববর্ষ','national',true),
  ('2026-05-01','May Day','মে দিবস','national',true),
  ('2026-08-15','National Mourning Day','জাতীয় শোক দিবস','national',true),
  ('2026-12-16','Victory Day','বিজয় দিবস','national',true)
ON CONFLICT (holiday_date) DO NOTHING;

-- Calendar events RPC
CREATE OR REPLACE FUNCTION get_calendar_events(
  p_firm_id UUID, p_user_id UUID, p_start_date DATE, p_end_date DATE
) RETURNS JSONB AS $$
DECLARE user_role TEXT;
BEGIN
  SELECT role INTO user_role FROM user_profiles WHERE id = p_user_id;
  RETURN jsonb_build_object(
    'hearings', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', cd.id, 'date', cd.hearing_date, 'time', cd.hearing_time,
        'type', cd.hearing_type, 'status', cd.status, 'court', cd.court_name,
        'case_id', cd.case_id, 'case_title', c.case_title,
        'case_priority', c.priority, 'client_name', cl.full_name,
        'lawyer_id', cd.assigned_lawyer_id
      ) ORDER BY cd.hearing_date, cd.hearing_time), '[]'::jsonb)
      FROM court_dates cd
      JOIN cases c ON c.id = cd.case_id
      LEFT JOIN clients cl ON cl.id = c.client_id
      WHERE cd.firm_id = p_firm_id
        AND cd.hearing_date BETWEEN p_start_date AND p_end_date
        AND cd.status != 'cancelled'
        AND (user_role IN ('owner','senior_lawyer')
             OR cd.assigned_lawyer_id = p_user_id
             OR c.assigned_lawyer_id = p_user_id)
    ),
    'personal_events', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', id, 'date', event_date, 'title', title, 'type', event_type,
        'color', color, 'start_time', start_time, 'end_time', end_time
      )), '[]'::jsonb)
      FROM calendar_events
      WHERE firm_id = p_firm_id
        AND event_date BETWEEN p_start_date AND p_end_date
        AND created_by = p_user_id
    ),
    'holidays', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'date', holiday_date, 'name', holiday_name_bn, 'type', holiday_type
      )), '[]'::jsonb)
      FROM court_holidays
      WHERE holiday_date BETWEEN p_start_date AND p_end_date
    )
  );
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_calendar_events(UUID, UUID, DATE, DATE) TO authenticated;

-- Conflict check RPC
CREATE OR REPLACE FUNCTION check_hearing_conflicts(
  p_firm_id UUID, p_date DATE, p_lawyer_id UUID, p_exclude_id UUID DEFAULT NULL
) RETURNS JSONB AS $$
BEGIN
  RETURN jsonb_build_object(
    'conflict_count', (
      SELECT COUNT(*)::int FROM court_dates cd
      JOIN cases c ON c.id = cd.case_id
      WHERE cd.firm_id = p_firm_id AND cd.hearing_date = p_date
        AND cd.status IN ('scheduled','urgent')
        AND (cd.assigned_lawyer_id = p_lawyer_id OR c.assigned_lawyer_id = p_lawyer_id)
        AND (p_exclude_id IS NULL OR cd.id != p_exclude_id)
    ),
    'existing_hearings', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'case_title', c.case_title, 'court', cd.court_name, 'time', cd.hearing_time
      )), '[]'::jsonb)
      FROM court_dates cd
      JOIN cases c ON c.id = cd.case_id
      WHERE cd.firm_id = p_firm_id AND cd.hearing_date = p_date
        AND cd.status IN ('scheduled','urgent')
        AND (cd.assigned_lawyer_id = p_lawyer_id OR c.assigned_lawyer_id = p_lawyer_id)
        AND (p_exclude_id IS NULL OR cd.id != p_exclude_id)
    ),
    'is_holiday', EXISTS(SELECT 1 FROM court_holidays WHERE holiday_date = p_date),
    'holiday_name', (SELECT holiday_name_bn FROM court_holidays WHERE holiday_date = p_date LIMIT 1)
  );
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION check_hearing_conflicts(UUID, DATE, UUID, UUID) TO authenticated;

-- ============================================================================
-- step7-migration.sql
-- ============================================================================
-- Step 7: Document Management
-- Run this in Supabase SQL Editor.

ALTER TABLE client_documents
  ADD COLUMN IF NOT EXISTS case_id UUID REFERENCES cases(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS file_path TEXT,
  ADD COLUMN IF NOT EXISTS file_type TEXT,
  ADD COLUMN IF NOT EXISTS file_size BIGINT,
  ADD COLUMN IF NOT EXISTS is_firm_document BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS uploaded_by_client BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS verified_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS expiry_date DATE,
  ADD COLUMN IF NOT EXISTS expiry_alert_days INTEGER DEFAULT 30,
  ADD COLUMN IF NOT EXISTS expiry_alerted BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS access_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_accessed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_accessed_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_shared BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS share_token TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS share_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS text_content TEXT;

ALTER TABLE client_documents ALTER COLUMN storage_path DROP NOT NULL;

UPDATE client_documents
SET file_path = COALESCE(file_path, storage_path),
    file_type = COALESCE(file_type, mime_type),
    file_size = COALESCE(file_size, size_bytes)
WHERE file_path IS NULL OR file_type IS NULL OR file_size IS NULL;

CREATE TABLE IF NOT EXISTS document_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE,
  template_name TEXT NOT NULL,
  template_name_bn TEXT NOT NULL,
  template_category TEXT NOT NULL CHECK (template_category IN (
    'petition','vakalatnama','notice','affidavit','agreement','power_of_attorney',
    'bail_application','plaint','written_statement','appeal','other')),
  description_bn TEXT,
  template_content TEXT NOT NULL,
  variables JSONB DEFAULT '[]',
  language TEXT DEFAULT 'bengali' CHECK (language IN ('bengali','english','both')),
  is_active BOOLEAN DEFAULT true,
  usage_count INTEGER DEFAULT 0,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS template_usage (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  template_id UUID REFERENCES document_templates(id) ON DELETE SET NULL,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE,
  used_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  case_id UUID REFERENCES cases(id) ON DELETE SET NULL,
  generated_doc_id UUID REFERENCES client_documents(id) ON DELETE SET NULL,
  variables_used JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON document_templates, template_usage TO authenticated;
GRANT ALL ON document_templates, template_usage TO service_role;
GRANT SELECT ON document_templates TO anon;

ALTER TABLE document_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "View system and own firm templates" ON document_templates;
CREATE POLICY "View system and own firm templates" ON document_templates FOR SELECT
  USING (firm_id IS NULL OR firm_id = get_user_firm_id());

DROP POLICY IF EXISTS "Lawyers manage firm templates" ON document_templates;
CREATE POLICY "Lawyers manage firm templates" ON document_templates FOR ALL
  USING (firm_id = get_user_firm_id() AND get_user_role() IN ('owner','senior_lawyer'));

DROP POLICY IF EXISTS "Firm members view template usage" ON template_usage;
CREATE POLICY "Firm members view template usage" ON template_usage FOR SELECT
  USING (firm_id = get_user_firm_id());

DROP POLICY IF EXISTS "Firm members insert template usage" ON template_usage;
CREATE POLICY "Firm members insert template usage" ON template_usage FOR INSERT
  WITH CHECK (firm_id = get_user_firm_id());

CREATE INDEX IF NOT EXISTS idx_documents_search ON client_documents USING gin(
  to_tsvector('simple',
    COALESCE(file_name,'') || ' ' || COALESCE(text_content,'') || ' ' || COALESCE(description,''))
);

CREATE OR REPLACE FUNCTION search_firm_documents(
  p_firm_id UUID, p_query TEXT, p_category TEXT DEFAULT NULL,
  p_client_id UUID DEFAULT NULL, p_case_id UUID DEFAULT NULL,
  p_limit INTEGER DEFAULT 30, p_offset INTEGER DEFAULT 0
) RETURNS TABLE (
  id UUID, document_name TEXT, category TEXT, file_url TEXT,
  mime_type TEXT, file_size_bytes BIGINT, client_id UUID, client_name TEXT,
  case_id UUID, case_title TEXT, uploaded_by_client BOOLEAN, is_verified BOOLEAN,
  expiry_date DATE, created_at TIMESTAMPTZ, rank REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT cd.id, cd.file_name, cd.category, cd.file_path, cd.file_type, cd.file_size,
    c.id, c.full_name, cs.id, cs.case_title, cd.uploaded_by_client, cd.is_verified,
    cd.expiry_date, cd.created_at,
    CASE WHEN p_query = '' THEN 0::real
      ELSE ts_rank(to_tsvector('simple',
        COALESCE(cd.file_name,'') || ' ' || COALESCE(cd.text_content,'') || ' ' || COALESCE(cd.description,'')),
        plainto_tsquery('simple', p_query)) END
  FROM client_documents cd
  LEFT JOIN clients c ON c.id = cd.client_id
  LEFT JOIN cases cs ON cs.id = cd.case_id
  WHERE cd.firm_id = p_firm_id AND COALESCE(cd.is_deleted, false) = false
    AND (p_query = '' OR to_tsvector('simple',
      COALESCE(cd.file_name,'') || ' ' || COALESCE(cd.text_content,'') || ' ' || COALESCE(cd.description,''))
      @@ plainto_tsquery('simple', p_query))
    AND (p_category IS NULL OR cd.category = p_category)
    AND (p_client_id IS NULL OR cd.client_id = p_client_id)
    AND (p_case_id IS NULL OR cd.case_id = p_case_id)
  ORDER BY rank DESC, cd.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION search_firm_documents(UUID, TEXT, TEXT, UUID, UUID, INTEGER, INTEGER) TO authenticated;

CREATE OR REPLACE FUNCTION get_storage_stats(p_firm_id UUID) RETURNS JSONB AS $$
BEGIN
  RETURN jsonb_build_object(
    'total_documents', (SELECT COUNT(*) FROM client_documents WHERE firm_id = p_firm_id AND COALESCE(is_deleted,false) = false),
    'total_size_bytes', (SELECT COALESCE(SUM(file_size),0) FROM client_documents WHERE firm_id = p_firm_id AND COALESCE(is_deleted,false) = false),
    'client_uploads', (SELECT COUNT(*) FROM client_documents WHERE firm_id = p_firm_id AND COALESCE(is_deleted,false) = false AND uploaded_by_client = true),
    'expiring_soon', (SELECT COUNT(*) FROM client_documents WHERE firm_id = p_firm_id AND COALESCE(is_deleted,false) = false AND expiry_date IS NOT NULL AND expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 30)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_storage_stats(UUID) TO authenticated;

-- Seed Bangladesh legal templates
INSERT INTO document_templates (firm_id, template_name, template_name_bn, template_category, description_bn, template_content, variables, language) VALUES
(NULL, 'Vakalatnama', 'ওকালতনামা', 'vakalatnama', 'আদালতে মামলা পরিচালনার জন্য ওকালতনামা',
'বরাবর\nসম্মানিত বিচারক মহোদয়\n{{court_name}}\n\nওকালতনামা\n\nআমি {{client_name}}, পিতা/স্বামী: {{client_father_name}},\nঠিকানা: {{client_address}},\nএতদ্বারা অ্যাডভোকেট {{lawyer_name}}, {{bar_association}}-কে আমার পক্ষে\n{{case_title}} শিরোনামে মামলা নং {{case_number}}-তে আমার আইনজীবী নিযুক্ত করলাম।\n\nতারিখ: {{date}}\n\nস্বাক্ষর: _______________\n{{client_name}}',
'[{"key":"court_name","label":"আদালতের নাম","type":"text","required":true},{"key":"client_name","label":"মক্কেলের নাম","type":"text","required":true},{"key":"client_father_name","label":"পিতার নাম","type":"text","required":true},{"key":"client_address","label":"ঠিকানা","type":"textarea","required":true},{"key":"lawyer_name","label":"আইনজীবীর নাম","type":"text","required":true},{"key":"bar_association","label":"বার অ্যাসোসিয়েশন","type":"text","required":true},{"key":"case_title","label":"মামলার শিরোনাম","type":"text","required":true},{"key":"case_number","label":"মামলা নম্বর","type":"text","required":false},{"key":"date","label":"তারিখ","type":"date","required":true}]'::jsonb, 'bengali'),

(NULL, 'Legal Notice', 'আইনি নোটিশ', 'notice', 'সাধারণ আইনি নোটিশের টেমপ্লেট',
'{{lawyer_name}}\nঅ্যাডভোকেট, {{bar_association}}\n{{firm_address}}\n\nতারিখ: {{date}}\n\nবিষয়: {{subject}}\n\nজনাব {{recipient_name}},\n\nআমার মক্কেল {{client_name}}-এর নির্দেশে আপনাকে এই আইনি নোটিশ প্রদান করা হচ্ছে।\n\n{{notice_body}}\n\nআগামী {{deadline_days}} দিনের মধ্যে যথাযথ ব্যবস্থা না নিলে আইনের আশ্রয় নিতে বাধ্য হব।\n\nবিনীত,\n{{lawyer_name}}',
'[{"key":"lawyer_name","label":"আইনজীবীর নাম","type":"text","required":true},{"key":"bar_association","label":"বার","type":"text","required":true},{"key":"firm_address","label":"চেম্বারের ঠিকানা","type":"textarea","required":true},{"key":"recipient_name","label":"প্রাপকের নাম","type":"text","required":true},{"key":"date","label":"তারিখ","type":"date","required":true},{"key":"subject","label":"বিষয়","type":"text","required":true},{"key":"client_name","label":"মক্কেলের নাম","type":"text","required":true},{"key":"notice_body","label":"বিস্তারিত","type":"textarea","required":true},{"key":"deadline_days","label":"সময়সীমা (দিন)","type":"number","required":true}]'::jsonb, 'bengali'),

(NULL, 'Bail Application', 'জামিনের আবেদন', 'bail_application', 'ফৌজদারি মামলায় জামিনের আবেদন',
'বরাবর\nসম্মানিত বিচারক মহোদয়\n{{court_name}}\n\nজামিনের আবেদন\n\nমামলা নং: {{case_number}}\nআসামি: {{accused_name}}\nপিতা: {{accused_father}}\nঠিকানা: {{accused_address}}\n\nবিনীত নিবেদন এই যে, আসামি {{accused_name}}-কে {{arrest_date}} তারিখে গ্রেফতার করা হয়েছে।\n\nজামিনের পক্ষে কারণ:\n{{bail_reasons}}\n\nঅতএব আসামিকে জামিন প্রদান করিলে বাধিত থাকিব।\n\n{{lawyer_name}}\nতারিখ: {{date}}',
'[{"key":"court_name","label":"আদালত","type":"text","required":true},{"key":"case_number","label":"মামলা নম্বর","type":"text","required":true},{"key":"accused_name","label":"আসামির নাম","type":"text","required":true},{"key":"accused_father","label":"পিতা","type":"text","required":true},{"key":"accused_address","label":"ঠিকানা","type":"textarea","required":true},{"key":"arrest_date","label":"গ্রেফতারের তারিখ","type":"date","required":true},{"key":"bail_reasons","label":"কারণ","type":"textarea","required":true},{"key":"lawyer_name","label":"আইনজীবী","type":"text","required":true},{"key":"date","label":"তারিখ","type":"date","required":true}]'::jsonb, 'bengali'),

(NULL, 'Affidavit', 'হলফনামা', 'affidavit', 'সাধারণ হলফনামা',
'হলফনামা\n\nআমি {{deponent_name}}, পিতা: {{deponent_father}}, বয়স: {{deponent_age}},\nঠিকানা: {{deponent_address}},\n\nস্বেচ্ছায় নিম্নলিখিত বিষয় সত্য বলিয়া হলফ করিতেছি:\n\n{{affidavit_content}}\n\nস্বাক্ষর: _______________\n{{deponent_name}}\nতারিখ: {{date}}',
'[{"key":"deponent_name","label":"হলফকারী","type":"text","required":true},{"key":"deponent_father","label":"পিতা","type":"text","required":true},{"key":"deponent_age","label":"বয়স","type":"number","required":true},{"key":"deponent_address","label":"ঠিকানা","type":"textarea","required":true},{"key":"affidavit_content","label":"বিষয়বস্তু","type":"textarea","required":true},{"key":"date","label":"তারিখ","type":"date","required":true}]'::jsonb, 'bengali')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- step8-tasks.sql
-- ============================================================================
-- Step 8 — Task Management Module
-- Expand existing tasks table + new tables + RPC + triggers.

ALTER TABLE tasks
  ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'general'
    CHECK (category IN (
      'general','research','drafting','court_prep',
      'client_meeting','documentation','follow_up',
      'administrative','deadline','other'
    )),
  ADD COLUMN IF NOT EXISTS estimated_minutes INTEGER,
  ADD COLUMN IF NOT EXISTS actual_minutes INTEGER,
  ADD COLUMN IF NOT EXISTS start_date DATE,
  ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS parent_task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS recurrence_rule TEXT,
  ADD COLUMN IF NOT EXISTS recurrence_end_date DATE,
  ADD COLUMN IF NOT EXISTS reminder_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reminder_sent BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS completed_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE TABLE IF NOT EXISTS task_comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  voice_note_id UUID REFERENCES voice_notes(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS task_attachments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
  document_id UUID REFERENCES client_documents(id) ON DELETE CASCADE,
  added_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON task_comments, task_attachments TO authenticated;
GRANT ALL ON task_comments, task_attachments TO service_role;

ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_attachments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Firm members manage task comments" ON task_comments;
CREATE POLICY "Firm members manage task comments" ON task_comments FOR ALL
  USING (firm_id = get_user_firm_id());

DROP POLICY IF EXISTS "Firm members manage task attachments" ON task_attachments;
CREATE POLICY "Firm members manage task attachments" ON task_attachments FOR ALL
  USING (task_id IN (SELECT id FROM tasks WHERE firm_id = get_user_firm_id()));

CREATE OR REPLACE FUNCTION get_task_board_summary(p_firm_id UUID, p_user_id UUID)
RETURNS JSONB AS $$
DECLARE user_role TEXT;
BEGIN
  SELECT role INTO user_role FROM user_profiles WHERE id = p_user_id;
  RETURN jsonb_build_object(
    'todo', (SELECT COUNT(*) FROM tasks WHERE firm_id = p_firm_id AND status = 'todo' AND parent_task_id IS NULL
      AND (user_role IN ('owner','senior_lawyer') OR assigned_to = p_user_id OR created_by = p_user_id)),
    'in_progress', (SELECT COUNT(*) FROM tasks WHERE firm_id = p_firm_id AND status = 'in_progress' AND parent_task_id IS NULL
      AND (user_role IN ('owner','senior_lawyer') OR assigned_to = p_user_id OR created_by = p_user_id)),
    'done_today', (SELECT COUNT(*) FROM tasks WHERE firm_id = p_firm_id AND status = 'done'
      AND DATE(completed_at) = CURRENT_DATE
      AND (user_role IN ('owner','senior_lawyer') OR assigned_to = p_user_id)),
    'overdue', (SELECT COUNT(*) FROM tasks WHERE firm_id = p_firm_id AND status IN ('todo','in_progress')
      AND due_date < CURRENT_DATE AND parent_task_id IS NULL
      AND (user_role IN ('owner','senior_lawyer') OR assigned_to = p_user_id)),
    'due_today', (SELECT COUNT(*) FROM tasks WHERE firm_id = p_firm_id AND status IN ('todo','in_progress')
      AND due_date = CURRENT_DATE AND parent_task_id IS NULL
      AND (user_role IN ('owner','senior_lawyer') OR assigned_to = p_user_id))
  );
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_task_board_summary(UUID, UUID) TO authenticated;

CREATE OR REPLACE FUNCTION create_next_recurring_task(p_task_id UUID)
RETURNS UUID AS $$
DECLARE source_task tasks%ROWTYPE; new_due_date DATE; new_task_id UUID;
BEGIN
  SELECT * INTO source_task FROM tasks WHERE id = p_task_id;
  IF source_task.recurrence_rule = 'daily' THEN new_due_date := source_task.due_date + 1;
  ELSIF source_task.recurrence_rule = 'weekly' THEN new_due_date := source_task.due_date + 7;
  ELSIF source_task.recurrence_rule = 'biweekly' THEN new_due_date := source_task.due_date + 14;
  ELSIF source_task.recurrence_rule = 'monthly' THEN new_due_date := source_task.due_date + INTERVAL '1 month';
  END IF;
  IF source_task.recurrence_end_date IS NOT NULL AND new_due_date > source_task.recurrence_end_date THEN RETURN NULL; END IF;
  INSERT INTO tasks (firm_id, case_id, assigned_to, created_by, title, description, priority, status,
    category, due_date, estimated_minutes, tags, is_recurring, recurrence_rule, recurrence_end_date)
  SELECT firm_id, case_id, assigned_to, created_by, title, description, priority, 'todo',
    category, new_due_date, estimated_minutes, tags, is_recurring, recurrence_rule, recurrence_end_date
  FROM tasks WHERE id = p_task_id RETURNING id INTO new_task_id;
  RETURN new_task_id;
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION handle_task_completion() RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'done' AND OLD.status != 'done' THEN
    NEW.completed_at := NOW();
    IF NEW.is_recurring = true THEN PERFORM create_next_recurring_task(NEW.id); END IF;
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END; $$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS task_completion_trigger ON tasks;
CREATE TRIGGER task_completion_trigger BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION handle_task_completion();

-- ============================================================================
-- step8-shares-rpc.sql
-- ============================================================================
-- Step 8: Public share viewer RPC + storage public URL helper
-- Run in Supabase SQL Editor.

CREATE OR REPLACE FUNCTION public.get_shared_document(p_token TEXT)
RETURNS TABLE (
  id UUID,
  file_name TEXT,
  file_path TEXT,
  file_type TEXT,
  file_size BIGINT,
  description TEXT,
  category TEXT,
  share_expires_at TIMESTAMPTZ,
  firm_name TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT d.id, d.file_name, d.file_path, d.file_type, d.file_size,
         d.description, d.category, d.share_expires_at, f.name
  FROM public.client_documents d
  LEFT JOIN public.firm_profiles f ON f.id = d.firm_id
  WHERE d.share_token = p_token
    AND d.is_shared = true
    AND (d.share_expires_at IS NULL OR d.share_expires_at > NOW());
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_shared_document(TEXT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_shared_document_url(p_token TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_path TEXT;
BEGIN
  SELECT file_path INTO v_path FROM public.client_documents
  WHERE share_token = p_token AND is_shared = true
    AND (share_expires_at IS NULL OR share_expires_at > NOW());
  IF v_path IS NULL THEN RETURN NULL; END IF;
  -- Increment access count
  UPDATE public.client_documents SET access_count = COALESCE(access_count,0)+1,
    last_accessed_at = NOW() WHERE share_token = p_token;
  RETURN v_path;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_shared_document_url(TEXT) TO anon, authenticated;

-- ============================================================================
-- step9-billing.sql
-- ============================================================================
-- Step 9: Billing & Invoice System
-- Run this in Supabase SQL Editor.

-- ============================================================
-- 1. EXPAND invoices TABLE
-- ============================================================
ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS invoice_number TEXT,
  ADD COLUMN IF NOT EXISTS invoice_date DATE DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_percent DECIMAL(5,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tax_percent DECIMAL(5,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tax_amount DECIMAL(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS terms TEXT,
  ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sent_via TEXT,
  ADD COLUMN IF NOT EXISTS reminder_sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS share_token TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Auto-generate share_token for invoices that don't have one
UPDATE invoices SET share_token = encode(gen_random_bytes(16), 'hex')
WHERE share_token IS NULL;

-- ============================================================
-- 2. invoice_items TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS invoice_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE NOT NULL,
  item_type TEXT DEFAULT 'service'
    CHECK (item_type IN ('service','hourly','expense','court_fee','retainer','other')),
  description TEXT NOT NULL,
  quantity DECIMAL(10,2) DEFAULT 1,
  unit_price DECIMAL(12,2) NOT NULL,
  total_price DECIMAL(12,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  task_id UUID REFERENCES tasks(id) ON DELETE SET NULL,
  expense_id UUID,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoice_items TO authenticated;
GRANT ALL ON public.invoice_items TO service_role;
CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON invoice_items(invoice_id);

-- ============================================================
-- 3. payments TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE NOT NULL,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method TEXT NOT NULL
    CHECK (payment_method IN ('cash','bkash','nagad','rocket','bank_transfer','cheque','card','other')),
  reference_number TEXT,
  note TEXT,
  recorded_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_firm_date ON payments(firm_id, payment_date DESC);

-- ============================================================
-- 4. case_expenses TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS case_expenses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
  expense_type TEXT NOT NULL
    CHECK (expense_type IN ('court_fee','filing_fee','travel','document','other')),
  description TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  expense_date DATE DEFAULT CURRENT_DATE,
  receipt_url TEXT,
  is_billable BOOLEAN DEFAULT true,
  is_billed BOOLEAN DEFAULT false,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.case_expenses TO authenticated;
GRANT ALL ON public.case_expenses TO service_role;
CREATE INDEX IF NOT EXISTS idx_case_expenses_firm ON case_expenses(firm_id);
CREATE INDEX IF NOT EXISTS idx_case_expenses_case ON case_expenses(case_id);

-- ============================================================
-- 5. billing_settings TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS billing_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE UNIQUE NOT NULL,
  default_hourly_rate DECIMAL(10,2) DEFAULT 0,
  default_tax_percent DECIMAL(5,2) DEFAULT 0,
  default_payment_terms_days INTEGER DEFAULT 30,
  invoice_prefix TEXT DEFAULT 'INV',
  invoice_counter INTEGER DEFAULT 1,
  bank_name TEXT,
  bank_account_number TEXT,
  bank_routing TEXT,
  bkash_number TEXT,
  nagad_number TEXT,
  rocket_number TEXT,
  invoice_footer_text TEXT,
  invoice_terms TEXT,
  invoice_logo_url TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.billing_settings TO authenticated;
GRANT ALL ON public.billing_settings TO service_role;

-- ============================================================
-- 6. tasks: add is_billed flag (for time-log importer)
-- ============================================================
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS is_billed BOOLEAN DEFAULT false;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS hourly_rate DECIMAL(10,2);

-- ============================================================
-- 7. RLS
-- ============================================================
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lawyers manage invoice items" ON invoice_items;
CREATE POLICY "Lawyers manage invoice items"
ON invoice_items FOR ALL USING (
  invoice_id IN (SELECT id FROM invoices WHERE firm_id = get_user_firm_id())
  AND get_user_role() IN ('owner','senior_lawyer','junior_lawyer')
);

DROP POLICY IF EXISTS "Lawyers manage payments" ON payments;
CREATE POLICY "Lawyers manage payments"
ON payments FOR ALL USING (
  firm_id = get_user_firm_id()
  AND get_user_role() IN ('owner','senior_lawyer','junior_lawyer')
);

DROP POLICY IF EXISTS "Lawyers manage expenses" ON case_expenses;
CREATE POLICY "Lawyers manage expenses"
ON case_expenses FOR ALL USING (
  firm_id = get_user_firm_id()
  AND get_user_role() IN ('owner','senior_lawyer','junior_lawyer')
);

DROP POLICY IF EXISTS "Firm manages billing settings" ON billing_settings;
CREATE POLICY "Firm manages billing settings"
ON billing_settings FOR ALL USING (firm_id = get_user_firm_id());

-- Public read of single invoice by share_token (for /invoice/:token)
DROP POLICY IF EXISTS "Public invoice via share_token" ON invoices;
CREATE POLICY "Public invoice via share_token"
ON invoices FOR SELECT
TO anon
USING (share_token IS NOT NULL);

DROP POLICY IF EXISTS "Public invoice items via share_token" ON invoice_items;
CREATE POLICY "Public invoice items via share_token"
ON invoice_items FOR SELECT
TO anon
USING (invoice_id IN (SELECT id FROM invoices WHERE share_token IS NOT NULL));

-- ============================================================
-- 8. FUNCTIONS
-- ============================================================
CREATE OR REPLACE FUNCTION generate_invoice_number(p_firm_id UUID)
RETURNS TEXT AS $$
DECLARE
  settings billing_settings%ROWTYPE;
  new_number TEXT;
BEGIN
  SELECT * INTO settings FROM billing_settings WHERE firm_id = p_firm_id;
  IF NOT FOUND THEN
    INSERT INTO billing_settings (firm_id) VALUES (p_firm_id) RETURNING * INTO settings;
  END IF;
  new_number := settings.invoice_prefix || '-' ||
    TO_CHAR(NOW(), 'YYYY') || '-' ||
    LPAD(settings.invoice_counter::TEXT, 4, '0');
  UPDATE billing_settings SET invoice_counter = invoice_counter + 1
    WHERE firm_id = p_firm_id;
  RETURN new_number;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION mark_overdue_invoices(p_firm_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE invoices SET status = 'overdue'
  WHERE firm_id = p_firm_id
    AND status IN ('unpaid','partial')
    AND due_date < CURRENT_DATE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_financial_summary(p_firm_id UUID, p_months INTEGER DEFAULT 6)
RETURNS JSONB AS $$
BEGIN
  RETURN jsonb_build_object(
    'this_month_income', (
      SELECT COALESCE(SUM(amount),0) FROM payments
      WHERE firm_id = p_firm_id
        AND DATE_TRUNC('month',payment_date) = DATE_TRUNC('month',CURRENT_DATE)
    ),
    'last_month_income', (
      SELECT COALESCE(SUM(amount),0) FROM payments
      WHERE firm_id = p_firm_id
        AND DATE_TRUNC('month',payment_date) = DATE_TRUNC('month',CURRENT_DATE - INTERVAL '1 month')
    ),
    'total_outstanding', (
      SELECT COALESCE(SUM(amount - COALESCE(paid_amount,0)),0) FROM invoices
      WHERE firm_id = p_firm_id AND status IN ('unpaid','partial','overdue')
    ),
    'overdue_count', (
      SELECT COUNT(*) FROM invoices
      WHERE firm_id = p_firm_id
        AND status IN ('unpaid','partial','overdue')
        AND due_date < CURRENT_DATE
    ),
    'total_billed', (
      SELECT COALESCE(SUM(amount),0) FROM invoices
      WHERE firm_id = p_firm_id AND status != 'draft'
    ),
    'monthly_income', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('month',month_label,'amount',total) ORDER BY month_date), '[]'::jsonb)
      FROM (
        SELECT DATE_TRUNC('month',payment_date) AS month_date,
               TO_CHAR(payment_date,'YYYY-MM') AS month_label,
               SUM(amount) AS total
        FROM payments
        WHERE firm_id = p_firm_id
          AND payment_date >= CURRENT_DATE - (p_months || ' months')::INTERVAL
        GROUP BY 1,2
      ) t
    ),
    'monthly_billed', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('month',month_label,'amount',total) ORDER BY month_date), '[]'::jsonb)
      FROM (
        SELECT DATE_TRUNC('month',invoice_date) AS month_date,
               TO_CHAR(invoice_date,'YYYY-MM') AS month_label,
               SUM(amount) AS total
        FROM invoices
        WHERE firm_id = p_firm_id AND status != 'draft'
          AND invoice_date >= CURRENT_DATE - (p_months || ' months')::INTERVAL
        GROUP BY 1,2
      ) t
    ),
    'income_by_case', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('case_title',case_title,'amount',total) ORDER BY total DESC), '[]'::jsonb)
      FROM (
        SELECT c.case_title AS case_title, SUM(p.amount) AS total
        FROM payments p
        JOIN invoices i ON i.id = p.invoice_id
        JOIN cases c ON c.id = i.case_id
        WHERE p.firm_id = p_firm_id
          AND p.payment_date >= CURRENT_DATE - (p_months || ' months')::INTERVAL
        GROUP BY c.case_title
        ORDER BY SUM(p.amount) DESC
        LIMIT 5
      ) t
    ),
    'income_by_client', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('name',name,'amount',total) ORDER BY total DESC), '[]'::jsonb)
      FROM (
        SELECT cl.full_name AS name, SUM(p.amount) AS total
        FROM payments p
        JOIN invoices i ON i.id = p.invoice_id
        JOIN clients cl ON cl.id = i.client_id
        WHERE p.firm_id = p_firm_id
          AND p.payment_date >= CURRENT_DATE - (p_months || ' months')::INTERVAL
        GROUP BY cl.full_name
        ORDER BY SUM(p.amount) DESC
        LIMIT 5
      ) t
    ),
    'collection_rate', (
      SELECT CASE WHEN COALESCE(SUM(amount),0) = 0 THEN 0
        ELSE ROUND(SUM(COALESCE(paid_amount,0))::NUMERIC / SUM(amount)::NUMERIC * 100, 1) END
      FROM invoices WHERE firm_id = p_firm_id AND status != 'draft'
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Auto-update invoice status from payments
CREATE OR REPLACE FUNCTION update_invoice_status() RETURNS TRIGGER AS $$
DECLARE
  inv invoices%ROWTYPE;
  total_paid DECIMAL(12,2);
BEGIN
  SELECT * INTO inv FROM invoices WHERE id = NEW.invoice_id;
  SELECT COALESCE(SUM(amount),0) INTO total_paid FROM payments WHERE invoice_id = NEW.invoice_id;

  IF total_paid >= inv.amount THEN
    UPDATE invoices SET status = 'paid', paid_date = CURRENT_DATE, paid_amount = total_paid
    WHERE id = NEW.invoice_id;
  ELSIF total_paid > 0 THEN
    UPDATE invoices SET status = 'partial', paid_amount = total_paid
    WHERE id = NEW.invoice_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS payment_updates_invoice ON payments;
CREATE TRIGGER payment_updates_invoice
  AFTER INSERT ON payments
  FOR EACH ROW EXECUTE FUNCTION update_invoice_status();

-- Recompute after delete
CREATE OR REPLACE FUNCTION recompute_invoice_status() RETURNS TRIGGER AS $$
DECLARE
  inv invoices%ROWTYPE;
  total_paid DECIMAL(12,2);
BEGIN
  SELECT * INTO inv FROM invoices WHERE id = OLD.invoice_id;
  IF inv.id IS NULL THEN RETURN OLD; END IF;
  SELECT COALESCE(SUM(amount),0) INTO total_paid FROM payments WHERE invoice_id = OLD.invoice_id;

  IF total_paid = 0 THEN
    UPDATE invoices SET status = CASE WHEN due_date < CURRENT_DATE THEN 'overdue' ELSE 'unpaid' END,
      paid_amount = 0, paid_date = NULL WHERE id = OLD.invoice_id;
  ELSIF total_paid >= inv.amount THEN
    UPDATE invoices SET status = 'paid', paid_amount = total_paid WHERE id = OLD.invoice_id;
  ELSE
    UPDATE invoices SET status = 'partial', paid_amount = total_paid, paid_date = NULL WHERE id = OLD.invoice_id;
  END IF;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS payment_delete_recomputes ON payments;
CREATE TRIGGER payment_delete_recomputes
  AFTER DELETE ON payments
  FOR EACH ROW EXECUTE FUNCTION recompute_invoice_status();

-- ============================================================================
-- step10-team.sql
-- ============================================================================
-- Step 10: Team Management Module
-- Run in Supabase SQL Editor.

-- ─────────────────────────────────────────────────────────────
-- TEAM INVITATIONS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS team_invitations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  invited_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  email TEXT,
  phone TEXT,
  intended_role TEXT DEFAULT 'junior_lawyer'
    CHECK (intended_role IN ('senior_lawyer','junior_lawyer','clerk','intern')),
  invite_token TEXT UNIQUE DEFAULT ENCODE(gen_random_bytes(24), 'hex'),
  status TEXT DEFAULT 'pending'
    CHECK (status IN ('pending','accepted','expired','cancelled')),
  max_uses INTEGER DEFAULT 1,
  use_count INTEGER DEFAULT 0,
  personal_note TEXT,
  expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '7 days',
  accepted_at TIMESTAMPTZ,
  accepted_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_invitations TO authenticated;
GRANT ALL ON public.team_invitations TO service_role;

CREATE INDEX IF NOT EXISTS idx_team_invitations_firm ON team_invitations(firm_id);
CREATE INDEX IF NOT EXISTS idx_team_invitations_token ON team_invitations(invite_token);

-- ─────────────────────────────────────────────────────────────
-- MEMBER PERFORMANCE CACHE
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS member_performance (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE NOT NULL,
  period_month DATE NOT NULL,
  cases_handled INTEGER DEFAULT 0,
  tasks_completed INTEGER DEFAULT 0,
  tasks_on_time INTEGER DEFAULT 0,
  hearings_attended INTEGER DEFAULT 0,
  documents_uploaded INTEGER DEFAULT 0,
  voice_notes_recorded INTEGER DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(firm_id, user_id, period_month)
);
GRANT SELECT ON public.member_performance TO authenticated;
GRANT ALL ON public.member_performance TO service_role;

ALTER TABLE team_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_performance ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Firm members view invitations" ON team_invitations;
CREATE POLICY "Firm members view invitations"
ON team_invitations FOR SELECT USING (firm_id = get_user_firm_id());

DROP POLICY IF EXISTS "Owners manage invitations" ON team_invitations;
CREATE POLICY "Owners manage invitations"
ON team_invitations FOR ALL USING (
  firm_id = get_user_firm_id() AND
  get_user_role() IN ('owner','senior_lawyer')
);

-- Public can read by token (for /join page) — minimal columns only via security definer fn below
DROP POLICY IF EXISTS "Public token read invitations" ON team_invitations;
CREATE POLICY "Public token read invitations"
ON team_invitations FOR SELECT TO anon USING (true);

DROP POLICY IF EXISTS "Firm members view performance" ON member_performance;
CREATE POLICY "Firm members view performance"
ON member_performance FOR SELECT USING (firm_id = get_user_firm_id());

-- ─────────────────────────────────────────────────────────────
-- WORKLOAD SUMMARY
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION get_member_workload(p_firm_id UUID)
RETURNS JSONB AS $$
BEGIN
  RETURN (
    SELECT jsonb_agg(jsonb_build_object(
      'user_id', up.id,
      'full_name', up.full_name,
      'role', up.role,
      'avatar_url', up.avatar_url,
      'active_cases', (
        SELECT COUNT(*) FROM cases
        WHERE firm_id = p_firm_id AND assigned_lawyer_id = up.id
          AND status IN ('active','pending','hearing','judgement_pending')
      ),
      'pending_tasks', (
        SELECT COUNT(*) FROM tasks
        WHERE firm_id = p_firm_id AND assigned_to = up.id
          AND status IN ('todo','in_progress')
      ),
      'overdue_tasks', (
        SELECT COUNT(*) FROM tasks
        WHERE firm_id = p_firm_id AND assigned_to = up.id
          AND status IN ('todo','in_progress')
          AND due_date < CURRENT_DATE
      ),
      'upcoming_hearings', (
        SELECT COUNT(*) FROM court_dates cd
        WHERE cd.firm_id = p_firm_id
          AND cd.assigned_lawyer_id = up.id
          AND cd.hearing_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 7
          AND cd.status = 'scheduled'
      ),
      'last_active', up.updated_at
    ))
    FROM user_profiles up
    WHERE up.firm_id = p_firm_id AND up.is_active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ─────────────────────────────────────────────────────────────
-- PERFORMANCE CALCULATION
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION calculate_member_performance(
  p_firm_id UUID,
  p_user_id UUID,
  p_month DATE DEFAULT DATE_TRUNC('month', CURRENT_DATE)::DATE
)
RETURNS JSONB AS $$
BEGIN
  RETURN jsonb_build_object(
    'cases_handled', (
      SELECT COUNT(*) FROM cases
      WHERE firm_id = p_firm_id AND assigned_lawyer_id = p_user_id
        AND DATE_TRUNC('month', created_at) = p_month
    ),
    'tasks_completed', (
      SELECT COUNT(*) FROM tasks
      WHERE firm_id = p_firm_id AND assigned_to = p_user_id
        AND status = 'done'
        AND DATE_TRUNC('month', completed_at) = p_month
    ),
    'tasks_on_time', (
      SELECT COUNT(*) FROM tasks
      WHERE firm_id = p_firm_id AND assigned_to = p_user_id
        AND status = 'done'
        AND DATE_TRUNC('month', completed_at) = p_month
        AND (due_date IS NULL OR completed_at::DATE <= due_date)
    ),
    'hearings_attended', (
      SELECT COUNT(*) FROM court_dates
      WHERE firm_id = p_firm_id AND assigned_lawyer_id = p_user_id
        AND status = 'completed'
        AND DATE_TRUNC('month', hearing_date) = p_month
    ),
    'documents_uploaded', (
      SELECT COUNT(*) FROM client_documents
      WHERE firm_id = p_firm_id AND uploaded_by_user_id = p_user_id
        AND DATE_TRUNC('month', created_at) = p_month
    ),
    'voice_notes_recorded', (
      SELECT COUNT(*) FROM voice_notes
      WHERE firm_id = p_firm_id AND created_by = p_user_id
        AND DATE_TRUNC('month', created_at) = p_month
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Public invitation lookup (avoids exposing internal columns broadly)
CREATE OR REPLACE FUNCTION get_invitation_by_token(p_token TEXT)
RETURNS JSONB AS $$
DECLARE
  v JSONB;
BEGIN
  SELECT jsonb_build_object(
    'id', ti.id,
    'firm_id', ti.firm_id,
    'firm_name', fp.name,
    'intended_role', ti.intended_role,
    'status', ti.status,
    'expires_at', ti.expires_at,
    'invited_by_name', up.full_name,
    'invited_by_avatar', up.avatar_url
  ) INTO v
  FROM team_invitations ti
  LEFT JOIN firm_profiles fp ON fp.id = ti.firm_id
  LEFT JOIN user_profiles up ON up.id = ti.invited_by
  WHERE ti.invite_token = p_token
  LIMIT 1;
  RETURN v;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
-- ─────────────────────────────────────────────────────────────
-- AVATARS STORAGE BUCKET (for profile photos)
-- ─────────────────────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Avatars are publicly readable" ON storage.objects;
CREATE POLICY "Avatars are publicly readable"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Users can upload own avatar" ON storage.objects;
CREATE POLICY "Users can upload own avatar"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Users can update own avatar" ON storage.objects;
CREATE POLICY "Users can update own avatar"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'avatars');

-- ============================================================================
-- step11-notifications.sql
-- ============================================================================
-- Step 11: Notification System

CREATE TABLE IF NOT EXISTS notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  recipient_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE NOT NULL,
  notification_type TEXT NOT NULL CHECK (notification_type IN (
    'hearing_reminder_7d','hearing_reminder_3d','hearing_reminder_1d','hearing_reminder_morning',
    'hearing_outcome_needed','task_assigned','task_due_today','task_overdue','task_completed',
    'invoice_created','invoice_overdue','invoice_paid','payment_received',
    'client_portal_activity','document_uploaded','team_member_joined',
    'case_status_changed','case_assigned','mention','system'
  )),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  entity_type TEXT CHECK (entity_type IN ('case','client','task','invoice','court_date','document','team','system')),
  entity_id UUID,
  action_url TEXT,
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMPTZ,
  is_pushed BOOLEAN DEFAULT false,
  push_sent_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notif_recipient ON notifications(recipient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notif_unread ON notifications(recipient_id) WHERE is_read = false;

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE NOT NULL,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  subscription_data JSONB NOT NULL,
  device_name TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_used_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notification_preferences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE NOT NULL UNIQUE,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  hearing_7d_app BOOLEAN DEFAULT true,
  hearing_3d_app BOOLEAN DEFAULT true,
  hearing_1d_app BOOLEAN DEFAULT true,
  hearing_morning_app BOOLEAN DEFAULT true,
  hearing_push BOOLEAN DEFAULT true,
  task_assigned_app BOOLEAN DEFAULT true,
  task_due_today_app BOOLEAN DEFAULT true,
  task_overdue_app BOOLEAN DEFAULT true,
  task_push BOOLEAN DEFAULT true,
  invoice_overdue_app BOOLEAN DEFAULT true,
  invoice_paid_app BOOLEAN DEFAULT true,
  invoice_push BOOLEAN DEFAULT false,
  team_activity_app BOOLEAN DEFAULT true,
  team_push BOOLEAN DEFAULT false,
  client_portal_app BOOLEAN DEFAULT true,
  client_portal_push BOOLEAN DEFAULT true,
  quiet_hours_enabled BOOLEAN DEFAULT true,
  quiet_hours_start TIME DEFAULT '22:00',
  quiet_hours_end TIME DEFAULT '08:00',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own notifications" ON notifications;
CREATE POLICY "Users view own notifications" ON notifications FOR SELECT USING (recipient_id = auth.uid());
DROP POLICY IF EXISTS "System inserts notifications" ON notifications;
CREATE POLICY "System inserts notifications" ON notifications FOR INSERT WITH CHECK (firm_id = get_user_firm_id());
DROP POLICY IF EXISTS "Users update own notifications" ON notifications;
CREATE POLICY "Users update own notifications" ON notifications FOR UPDATE USING (recipient_id = auth.uid());
DROP POLICY IF EXISTS "Users delete own notifications" ON notifications;
CREATE POLICY "Users delete own notifications" ON notifications FOR DELETE USING (recipient_id = auth.uid());

DROP POLICY IF EXISTS "Users manage own push subscriptions" ON push_subscriptions;
CREATE POLICY "Users manage own push subscriptions" ON push_subscriptions FOR ALL USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users manage own preferences" ON notification_preferences;
CREATE POLICY "Users manage own preferences" ON notification_preferences FOR ALL USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION create_notification(
  p_firm_id UUID, p_recipient_id UUID, p_type TEXT, p_title TEXT, p_body TEXT,
  p_entity_type TEXT DEFAULT NULL, p_entity_id UUID DEFAULT NULL,
  p_action_url TEXT DEFAULT NULL, p_metadata JSONB DEFAULT '{}'
) RETURNS UUID AS $$
DECLARE new_id UUID;
BEGIN
  INSERT INTO notifications (firm_id, recipient_id, notification_type, title, body, entity_type, entity_id, action_url, metadata)
  VALUES (p_firm_id, p_recipient_id, p_type, p_title, p_body, p_entity_type, p_entity_id, p_action_url, p_metadata)
  RETURNING id INTO new_id;
  RETURN new_id;
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_unread_count(p_user_id UUID) RETURNS INTEGER AS $$
BEGIN
  RETURN (SELECT COUNT(*)::INTEGER FROM notifications WHERE recipient_id = p_user_id AND is_read = false);
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION schedule_hearing_notifications() RETURNS TRIGGER AS $$
DECLARE case_record cases%ROWTYPE; lawyer_id UUID;
BEGIN
  SELECT * INTO case_record FROM cases WHERE id = NEW.case_id;
  lawyer_id := COALESCE(NEW.assigned_lawyer_id, case_record.assigned_lawyer_id);
  IF lawyer_id IS NULL THEN RETURN NEW; END IF;
  DELETE FROM hearing_reminders WHERE court_date_id = NEW.id;
  IF NEW.hearing_date > CURRENT_DATE AND NEW.status = 'scheduled' THEN
    IF NEW.hearing_date - 7 >= CURRENT_DATE THEN
      INSERT INTO hearing_reminders (court_date_id, firm_id, reminder_type, scheduled_for, recipient_type, recipient_id)
      VALUES (NEW.id, NEW.firm_id, 'app_7d', (NEW.hearing_date - 7)::TIMESTAMP + INTERVAL '9 hours', 'lawyer', lawyer_id);
    END IF;
    IF NEW.hearing_date - 3 >= CURRENT_DATE THEN
      INSERT INTO hearing_reminders (court_date_id, firm_id, reminder_type, scheduled_for, recipient_type, recipient_id)
      VALUES (NEW.id, NEW.firm_id, 'app_3d', (NEW.hearing_date - 3)::TIMESTAMP + INTERVAL '9 hours', 'lawyer', lawyer_id);
    END IF;
    IF NEW.hearing_date - 1 >= CURRENT_DATE THEN
      INSERT INTO hearing_reminders (court_date_id, firm_id, reminder_type, scheduled_for, recipient_type, recipient_id)
      VALUES (NEW.id, NEW.firm_id, 'app_1d', (NEW.hearing_date - 1)::TIMESTAMP + INTERVAL '9 hours', 'lawyer', lawyer_id);
    END IF;
    INSERT INTO hearing_reminders (court_date_id, firm_id, reminder_type, scheduled_for, recipient_type, recipient_id)
    VALUES (NEW.id, NEW.firm_id, 'app_morning', NEW.hearing_date::TIMESTAMP + INTERVAL '7 hours 30 minutes', 'lawyer', lawyer_id);
  END IF;
  RETURN NEW;
END; $$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS hearing_notification_scheduler ON court_dates;
CREATE TRIGGER hearing_notification_scheduler AFTER INSERT OR UPDATE ON court_dates
  FOR EACH ROW EXECUTE FUNCTION schedule_hearing_notifications();

CREATE OR REPLACE FUNCTION process_due_reminders(p_firm_id UUID) RETURNS INTEGER AS $$
DECLARE reminder hearing_reminders%ROWTYPE; court_record court_dates%ROWTYPE; case_record cases%ROWTYPE; processed_count INTEGER := 0;
BEGIN
  FOR reminder IN SELECT * FROM hearing_reminders
    WHERE firm_id = p_firm_id AND status = 'pending' AND scheduled_for <= NOW() AND recipient_type = 'lawyer'
  LOOP
    SELECT * INTO court_record FROM court_dates WHERE id = reminder.court_date_id;
    SELECT * INTO case_record FROM cases WHERE id = court_record.case_id;
    PERFORM create_notification(p_firm_id, reminder.recipient_id,
      CASE reminder.reminder_type
        WHEN 'app_7d' THEN 'hearing_reminder_7d'
        WHEN 'app_3d' THEN 'hearing_reminder_3d'
        WHEN 'app_1d' THEN 'hearing_reminder_1d'
        WHEN 'app_morning' THEN 'hearing_reminder_morning'
      END,
      '📅 শুনানির রিমাইন্ডার',
      case_record.case_title || ' — ' || court_record.court_name || ' — ' || TO_CHAR(court_record.hearing_date, 'DD Mon YYYY'),
      'court_date', reminder.court_date_id, '/cases/' || case_record.id::TEXT,
      jsonb_build_object('hearing_date', court_record.hearing_date, 'court_name', court_record.court_name,
        'case_title', case_record.case_title, 'reminder_type', reminder.reminder_type));
    UPDATE hearing_reminders SET status = 'sent', sent_at = NOW() WHERE id = reminder.id;
    processed_count := processed_count + 1;
  END LOOP;
  RETURN processed_count;
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

-- Ensure tasks.reminder_sent and invoices.reminder_sent_at exist
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS reminder_sent BOOLEAN DEFAULT false;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS reminder_sent_at TIMESTAMPTZ;

GRANT SELECT, INSERT, UPDATE, DELETE ON notifications TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON push_subscriptions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON notification_preferences TO authenticated;
GRANT ALL ON notifications TO service_role;
GRANT ALL ON push_subscriptions TO service_role;
GRANT ALL ON notification_preferences TO service_role;

-- ============================================================================
-- step12-portal.sql
-- ============================================================================
-- Step 12 — Client Portal: OTP auth, sessions, messaging

CREATE TABLE IF NOT EXISTS client_portal_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  session_token TEXT UNIQUE DEFAULT ENCODE(gen_random_bytes(32), 'hex'),
  device_info TEXT,
  ip_address TEXT,
  is_active BOOLEAN DEFAULT true,
  expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '30 days',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_used_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portal_otp_codes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  phone TEXT NOT NULL,
  otp_code TEXT NOT NULL,
  attempts INTEGER DEFAULT 0,
  is_used BOOLEAN DEFAULT false,
  expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '10 minutes',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS client_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  case_id UUID REFERENCES cases(id) ON DELETE SET NULL,
  sender TEXT NOT NULL CHECK (sender IN ('client','lawyer')),
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE client_portal_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_otp_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "System manages portal sessions" ON client_portal_sessions;
-- No direct client access; SECURITY DEFINER RPCs manage these rows.

DROP POLICY IF EXISTS "System manages otp codes" ON portal_otp_codes;
-- No direct client access; SECURITY DEFINER RPCs manage these rows.

DROP POLICY IF EXISTS "Firm views client messages" ON client_messages;
CREATE POLICY "Firm views client messages" ON client_messages FOR SELECT USING (firm_id = get_user_firm_id());

DROP POLICY IF EXISTS "Firm manages client messages" ON client_messages;
CREATE POLICY "Firm manages client messages" ON client_messages FOR ALL USING (firm_id = get_user_firm_id());

-- Generate OTP
CREATE OR REPLACE FUNCTION generate_portal_otp(p_phone TEXT)
RETURNS JSONB AS $$
DECLARE
  client_record clients%ROWTYPE;
  v_otp TEXT;
BEGIN
  SELECT * INTO client_record FROM clients
   WHERE portal_phone = p_phone AND portal_enabled = true LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'client_not_found');
  END IF;
  UPDATE portal_otp_codes SET is_used = true
   WHERE client_id = client_record.id AND is_used = false;
  v_otp := LPAD((FLOOR(RANDOM() * 900000) + 100000)::TEXT, 6, '0');
  INSERT INTO portal_otp_codes (client_id, phone, otp_code)
   VALUES (client_record.id, p_phone, v_otp);
  RETURN jsonb_build_object(
    'success', true,
    'client_id', client_record.id,
    'client_name', client_record.full_name,
    'otp_code', v_otp
  );
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

-- Verify OTP
CREATE OR REPLACE FUNCTION verify_portal_otp(
  p_phone TEXT, p_otp TEXT, p_device_info TEXT DEFAULT NULL
) RETURNS JSONB AS $$
DECLARE
  otp_record portal_otp_codes%ROWTYPE;
  client_record clients%ROWTYPE;
  v_token TEXT;
BEGIN
  SELECT * INTO otp_record FROM portal_otp_codes
   WHERE phone = p_phone AND is_used = false AND expires_at > NOW()
   ORDER BY created_at DESC LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'otp_expired');
  END IF;
  UPDATE portal_otp_codes SET attempts = attempts + 1 WHERE id = otp_record.id;
  IF otp_record.attempts >= 5 THEN
    UPDATE portal_otp_codes SET is_used = true WHERE id = otp_record.id;
    RETURN jsonb_build_object('success', false, 'error', 'too_many_attempts');
  END IF;
  IF otp_record.otp_code != p_otp THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_otp',
      'attempts_left', 5 - otp_record.attempts - 1);
  END IF;
  UPDATE portal_otp_codes SET is_used = true WHERE id = otp_record.id;
  SELECT * INTO client_record FROM clients WHERE id = otp_record.client_id;
  INSERT INTO client_portal_sessions (client_id, firm_id, device_info)
   VALUES (client_record.id, client_record.firm_id, p_device_info)
   RETURNING session_token INTO v_token;
  UPDATE clients SET portal_last_login = NOW() WHERE id = client_record.id;
  RETURN jsonb_build_object(
    'success', true,
    'session_token', v_token,
    'client_id', client_record.id,
    'client_name', client_record.full_name,
    'firm_id', client_record.firm_id
  );
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

-- Validate session
CREATE OR REPLACE FUNCTION validate_portal_session(p_session_token TEXT)
RETURNS JSONB AS $$
DECLARE
  session_record client_portal_sessions%ROWTYPE;
  client_record clients%ROWTYPE;
  firm_record firm_profiles%ROWTYPE;
BEGIN
  SELECT * INTO session_record FROM client_portal_sessions
   WHERE session_token = p_session_token AND is_active = true AND expires_at > NOW();
  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'error', 'session_expired');
  END IF;
  UPDATE client_portal_sessions SET last_used_at = NOW() WHERE id = session_record.id;
  SELECT * INTO client_record FROM clients WHERE id = session_record.client_id;
  SELECT * INTO firm_record FROM firm_profiles WHERE id = session_record.firm_id;
  RETURN jsonb_build_object(
    'valid', true,
    'client_id', client_record.id,
    'client_name', client_record.full_name,
    'firm_id', client_record.firm_id,
    'firm_name', firm_record.name,
    'assigned_lawyer_id', client_record.assigned_lawyer_id
  );
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

-- Resolve invite token to firm + phone for welcome screen
CREATE OR REPLACE FUNCTION resolve_portal_invite(p_token TEXT)
RETURNS JSONB AS $$
DECLARE c clients%ROWTYPE; f firm_profiles%ROWTYPE; l user_profiles%ROWTYPE;
BEGIN
  SELECT * INTO c FROM clients WHERE portal_invite_token = p_token LIMIT 1;
  IF NOT FOUND THEN RETURN jsonb_build_object('valid', false); END IF;
  SELECT * INTO f FROM firm_profiles WHERE id = c.firm_id;
  SELECT * INTO l FROM user_profiles WHERE id = c.assigned_lawyer_id;
  RETURN jsonb_build_object(
    'valid', true,
    'firm_name', f.name,
    'lawyer_name', COALESCE(l.full_name, ''),
    'phone', c.portal_phone,
    'client_name', c.full_name
  );
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION generate_portal_otp(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION verify_portal_otp(TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION validate_portal_session(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION resolve_portal_invite(TEXT) TO anon, authenticated;

-- Anonymous/authenticated table access intentionally withheld.
-- Anonymous/authenticated table access intentionally withheld.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.client_messages TO authenticated;
GRANT ALL ON client_portal_sessions TO service_role;
GRANT ALL ON portal_otp_codes TO service_role;
GRANT ALL ON client_messages TO service_role;

-- Allow client messages to be inserted from portal (anon) — RLS validated at app via session_token
DROP POLICY IF EXISTS "Anon insert client messages" ON client_messages;
-- Anonymous direct inserts are disabled until the portal session is verified server-side.

DROP POLICY IF EXISTS "Anon read own client messages" ON client_messages;
-- Anonymous direct reads are disabled to prevent cross-client message disclosure.

-- ============================================================================
-- step13-ai.sql
-- ============================================================================
-- Step 13: AI Legal Assistant

CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES public.firm_profiles(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT,
  mode TEXT NOT NULL CHECK (mode IN ('qa','drafting','case_analysis','doc_summary','general')),
  context_case_id UUID REFERENCES public.cases(id) ON DELETE SET NULL,
  context_client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  messages JSONB NOT NULL DEFAULT '[]',
  total_tokens INTEGER DEFAULT 0,
  is_starred BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ai_conv_user_idx ON public.ai_conversations(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS ai_conv_firm_idx ON public.ai_conversations(firm_id);

CREATE TABLE IF NOT EXISTS public.ai_drafts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES public.firm_profiles(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  conversation_id UUID REFERENCES public.ai_conversations(id) ON DELETE SET NULL,
  draft_type TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  case_id UUID REFERENCES public.cases(id) ON DELETE SET NULL,
  client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft','approved','used')),
  saved_as_document_id UUID REFERENCES public.client_documents(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ai_drafts_firm_idx ON public.ai_drafts(firm_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_conversations TO authenticated;
GRANT ALL ON public.ai_conversations TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_drafts TO authenticated;
GRANT ALL ON public.ai_drafts TO service_role;

ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_drafts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own conversations" ON public.ai_conversations;
CREATE POLICY "Users manage own conversations" ON public.ai_conversations
  FOR ALL USING (firm_id = get_user_firm_id() AND user_id = auth.uid())
  WITH CHECK (firm_id = get_user_firm_id() AND user_id = auth.uid());

DROP POLICY IF EXISTS "Firm members manage ai drafts" ON public.ai_drafts;
CREATE POLICY "Firm members manage ai drafts" ON public.ai_drafts
  FOR ALL USING (firm_id = get_user_firm_id())
  WITH CHECK (firm_id = get_user_firm_id());

-- ============================================================================
-- step14-reports.sql
-- ============================================================================
-- ============================================================
-- Step 14: Reports & Analytics RPC functions
-- Run this in Supabase SQL Editor.
-- ============================================================

-- Financial report
CREATE OR REPLACE FUNCTION get_financial_report(
  p_firm_id UUID,
  p_start_date DATE,
  p_end_date DATE
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  RETURN jsonb_build_object(
    'total_billed', (
      SELECT COALESCE(SUM(amount),0) FROM invoices
      WHERE firm_id = p_firm_id AND status != 'draft'
        AND invoice_date BETWEEN p_start_date AND p_end_date
    ),
    'total_collected', (
      SELECT COALESCE(SUM(amount),0) FROM payments
      WHERE firm_id = p_firm_id
        AND payment_date BETWEEN p_start_date AND p_end_date
    ),
    'total_outstanding', (
      SELECT COALESCE(SUM(amount - COALESCE(paid_amount,0)),0) FROM invoices
      WHERE firm_id = p_firm_id AND status IN ('unpaid','partial','overdue')
    ),
    'overdue_count', (
      SELECT COUNT(*) FROM invoices
      WHERE firm_id = p_firm_id AND status IN ('unpaid','partial','overdue')
        AND due_date < CURRENT_DATE
    ),
    'collection_rate', (
      SELECT CASE WHEN COALESCE(SUM(amount),0) = 0 THEN 0
        ELSE ROUND(SUM(COALESCE(paid_amount,0))::NUMERIC / SUM(amount)::NUMERIC * 100, 1) END
      FROM invoices WHERE firm_id = p_firm_id AND status != 'draft'
        AND invoice_date BETWEEN p_start_date AND p_end_date
    ),
    'monthly_breakdown', (
      SELECT COALESCE(jsonb_agg(row ORDER BY (row->>'month_label')), '[]'::jsonb)
      FROM (
        SELECT jsonb_build_object(
          'month_label', TO_CHAR(DATE_TRUNC('month', d), 'YYYY-MM'),
          'collected', (SELECT COALESCE(SUM(amount),0) FROM payments
            WHERE firm_id = p_firm_id AND DATE_TRUNC('month',payment_date) = d),
          'billed', (SELECT COALESCE(SUM(amount),0) FROM invoices
            WHERE firm_id = p_firm_id AND status != 'draft'
              AND DATE_TRUNC('month',invoice_date) = d)
        ) AS row
        FROM generate_series(
          DATE_TRUNC('month', p_start_date::TIMESTAMP),
          DATE_TRUNC('month', p_end_date::TIMESTAMP),
          interval '1 month'
        ) d
      ) s
    ),
    'by_payment_method', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'method', payment_method,
        'amount', SUM(amount),
        'count', COUNT(*)
      )), '[]'::jsonb)
      FROM payments WHERE firm_id = p_firm_id
        AND payment_date BETWEEN p_start_date AND p_end_date
      GROUP BY payment_method
    ),
    'top_clients_by_payment', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'client_name', client_name,
        'total_paid', total_paid
      ) ORDER BY total_paid DESC), '[]'::jsonb)
      FROM (
        SELECT c.full_name AS client_name, SUM(p.amount) AS total_paid
        FROM payments p
        JOIN invoices i ON i.id = p.invoice_id
        JOIN clients c ON c.id = i.client_id
        WHERE p.firm_id = p_firm_id
          AND p.payment_date BETWEEN p_start_date AND p_end_date
        GROUP BY c.full_name
        ORDER BY SUM(p.amount) DESC
        LIMIT 8
      ) s
    ),
    'overdue_list', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'invoice_id', i.id,
        'invoice_number', i.invoice_number,
        'client_name', c.full_name,
        'client_phone', c.phone,
        'amount', i.amount - COALESCE(i.paid_amount,0),
        'due_date', i.due_date,
        'days_overdue', CURRENT_DATE - i.due_date
      ) ORDER BY i.due_date), '[]'::jsonb)
      FROM invoices i
      JOIN clients c ON c.id = i.client_id
      WHERE i.firm_id = p_firm_id
        AND i.status IN ('unpaid','partial','overdue')
        AND i.due_date < CURRENT_DATE
    )
  );
END;
$$;
GRANT EXECUTE ON FUNCTION get_financial_report(UUID, DATE, DATE) TO authenticated;

-- Cases report
CREATE OR REPLACE FUNCTION get_case_report(
  p_firm_id UUID,
  p_start_date DATE,
  p_end_date DATE
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  RETURN jsonb_build_object(
    'total_cases', (
      SELECT COUNT(*) FROM cases WHERE firm_id = p_firm_id
        AND created_at::DATE BETWEEN p_start_date AND p_end_date
    ),
    'active_cases', (
      SELECT COUNT(*) FROM cases WHERE firm_id = p_firm_id
        AND status IN ('active','pending','hearing','judgement_pending')
    ),
    'closed_this_period', (
      SELECT COUNT(*) FROM cases WHERE firm_id = p_firm_id
        AND status IN ('won','lost','settled','withdrawn')
        AND updated_at::DATE BETWEEN p_start_date AND p_end_date
    ),
    'win_rate', (
      SELECT CASE WHEN COUNT(*) FILTER (WHERE status IN ('won','lost')) = 0 THEN 0
        ELSE ROUND(COUNT(*) FILTER (WHERE status = 'won')::NUMERIC
          / NULLIF(COUNT(*) FILTER (WHERE status IN ('won','lost')),0)::NUMERIC * 100, 1) END
      FROM cases WHERE firm_id = p_firm_id
        AND updated_at::DATE BETWEEN p_start_date AND p_end_date
    ),
    'by_status', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('status', status, 'count', cnt)), '[]'::jsonb)
      FROM (
        SELECT status, COUNT(*) AS cnt FROM cases
        WHERE firm_id = p_firm_id GROUP BY status
      ) s
    ),
    'by_case_type', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'type', ct, 'count', cnt, 'won', won
      ) ORDER BY cnt DESC), '[]'::jsonb)
      FROM (
        SELECT COALESCE(case_type,'অজানা') AS ct,
          COUNT(*) AS cnt,
          COUNT(*) FILTER (WHERE status = 'won') AS won
        FROM cases WHERE firm_id = p_firm_id
        GROUP BY COALESCE(case_type,'অজানা')
      ) s
    ),
    'by_court', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'court', court, 'count', cnt
      ) ORDER BY cnt DESC), '[]'::jsonb)
      FROM (
        SELECT COALESCE(court_name,'অজানা') AS court, COUNT(*) AS cnt
        FROM cases WHERE firm_id = p_firm_id
        GROUP BY COALESCE(court_name,'অজানা')
        ORDER BY COUNT(*) DESC LIMIT 8
      ) s
    ),
    'monthly_new_cases', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'month', m, 'count', cnt
      ) ORDER BY m), '[]'::jsonb)
      FROM (
        SELECT TO_CHAR(created_at, 'YYYY-MM') AS m, COUNT(*) AS cnt
        FROM cases WHERE firm_id = p_firm_id
          AND created_at::DATE BETWEEN p_start_date AND p_end_date
        GROUP BY TO_CHAR(created_at, 'YYYY-MM')
      ) s
    ),
    'avg_case_duration_days', (
      SELECT COALESCE(ROUND(AVG(EXTRACT(EPOCH FROM (COALESCE(updated_at,NOW()) - created_at))/86400))::INT, 0)
      FROM cases WHERE firm_id = p_firm_id
        AND status IN ('won','lost','settled')
        AND updated_at::DATE BETWEEN p_start_date AND p_end_date
    ),
    'by_lawyer', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'lawyer_name', name, 'total', total, 'active', active, 'won', won, 'lost', lost
      ) ORDER BY total DESC), '[]'::jsonb)
      FROM (
        SELECT up.full_name AS name,
          COUNT(*) AS total,
          COUNT(*) FILTER (WHERE c.status IN ('active','pending','hearing','judgement_pending')) AS active,
          COUNT(*) FILTER (WHERE c.status = 'won') AS won,
          COUNT(*) FILTER (WHERE c.status = 'lost') AS lost
        FROM cases c
        JOIN user_profiles up ON up.id = c.assigned_lawyer_id
        WHERE c.firm_id = p_firm_id
        GROUP BY up.full_name
      ) s
    )
  );
END;
$$;
GRANT EXECUTE ON FUNCTION get_case_report(UUID, DATE, DATE) TO authenticated;

-- Hearings report
CREATE OR REPLACE FUNCTION get_hearing_report(
  p_firm_id UUID,
  p_start_date DATE,
  p_end_date DATE
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  RETURN jsonb_build_object(
    'total_hearings', (
      SELECT COUNT(*) FROM court_dates WHERE firm_id = p_firm_id
        AND hearing_date BETWEEN p_start_date AND p_end_date
    ),
    'completed', (
      SELECT COUNT(*) FROM court_dates WHERE firm_id = p_firm_id
        AND hearing_date BETWEEN p_start_date AND p_end_date AND status = 'completed'
    ),
    'adjourned', (
      SELECT COUNT(*) FROM court_dates WHERE firm_id = p_firm_id
        AND hearing_date BETWEEN p_start_date AND p_end_date AND status = 'adjourned'
    ),
    'upcoming', (
      SELECT COUNT(*) FROM court_dates WHERE firm_id = p_firm_id
        AND hearing_date > CURRENT_DATE AND hearing_date <= CURRENT_DATE + 30
        AND status = 'scheduled'
    ),
    'adjournment_rate', (
      SELECT CASE WHEN COUNT(*) FILTER (WHERE status IN ('completed','adjourned')) = 0 THEN 0
        ELSE ROUND(COUNT(*) FILTER (WHERE status = 'adjourned')::NUMERIC
          / NULLIF(COUNT(*) FILTER (WHERE status IN ('completed','adjourned')),0)::NUMERIC * 100, 1) END
      FROM court_dates WHERE firm_id = p_firm_id
        AND hearing_date BETWEEN p_start_date AND p_end_date
    ),
    'by_court', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('court', court, 'count', cnt) ORDER BY cnt DESC), '[]'::jsonb)
      FROM (
        SELECT COALESCE(court_name,'অজানা') AS court, COUNT(*) AS cnt
        FROM court_dates WHERE firm_id = p_firm_id
          AND hearing_date BETWEEN p_start_date AND p_end_date
        GROUP BY COALESCE(court_name,'অজানা')
        ORDER BY COUNT(*) DESC LIMIT 8
      ) s
    ),
    'by_day_of_week', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'day_num', day_num, 'count', cnt
      ) ORDER BY day_num), '[]'::jsonb)
      FROM (
        SELECT EXTRACT(DOW FROM hearing_date)::INT AS day_num, COUNT(*) AS cnt
        FROM court_dates WHERE firm_id = p_firm_id
          AND hearing_date BETWEEN p_start_date AND p_end_date
        GROUP BY EXTRACT(DOW FROM hearing_date)
      ) s
    ),
    'monthly_hearings', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'month', m, 'total', total, 'completed', completed, 'adjourned', adjourned
      ) ORDER BY m), '[]'::jsonb)
      FROM (
        SELECT TO_CHAR(hearing_date,'YYYY-MM') AS m,
          COUNT(*) AS total,
          COUNT(*) FILTER (WHERE status='completed') AS completed,
          COUNT(*) FILTER (WHERE status='adjourned') AS adjourned
        FROM court_dates WHERE firm_id = p_firm_id
          AND hearing_date BETWEEN p_start_date AND p_end_date
        GROUP BY TO_CHAR(hearing_date,'YYYY-MM')
      ) s
    ),
    'heatmap', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'date', d, 'count', cnt
      ) ORDER BY d), '[]'::jsonb)
      FROM (
        SELECT hearing_date::DATE AS d, COUNT(*) AS cnt
        FROM court_dates WHERE firm_id = p_firm_id
          AND hearing_date BETWEEN p_start_date AND p_end_date
        GROUP BY hearing_date::DATE
      ) s
    )
  );
END;
$$;
GRANT EXECUTE ON FUNCTION get_hearing_report(UUID, DATE, DATE) TO authenticated;

-- Team report
CREATE OR REPLACE FUNCTION get_team_report(
  p_firm_id UUID,
  p_start_date DATE,
  p_end_date DATE
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  RETURN jsonb_build_object(
    'members', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'user_id', up.id,
        'name', up.full_name,
        'role', up.role,
        'cases_active', (
          SELECT COUNT(*) FROM cases
          WHERE firm_id = p_firm_id AND assigned_lawyer_id = up.id
            AND status IN ('active','pending','hearing','judgement_pending')
        ),
        'cases_closed', (
          SELECT COUNT(*) FROM cases
          WHERE firm_id = p_firm_id AND assigned_lawyer_id = up.id
            AND status IN ('won','lost','settled')
            AND updated_at::DATE BETWEEN p_start_date AND p_end_date
        ),
        'tasks_completed', (
          SELECT COUNT(*) FROM tasks
          WHERE firm_id = p_firm_id AND assigned_to = up.id
            AND status = 'done'
            AND completed_at::DATE BETWEEN p_start_date AND p_end_date
        ),
        'tasks_on_time', (
          SELECT COUNT(*) FROM tasks
          WHERE firm_id = p_firm_id AND assigned_to = up.id
            AND status = 'done'
            AND completed_at::DATE BETWEEN p_start_date AND p_end_date
            AND (due_date IS NULL OR completed_at::DATE <= due_date)
        ),
        'hearings_attended', (
          SELECT COUNT(*) FROM court_dates
          WHERE firm_id = p_firm_id AND assigned_lawyer_id = up.id
            AND status = 'completed'
            AND hearing_date BETWEEN p_start_date AND p_end_date
        ),
        'docs_uploaded', (
          SELECT COUNT(*) FROM client_documents
          WHERE firm_id = p_firm_id AND uploaded_by_user_id = up.id
            AND created_at::DATE BETWEEN p_start_date AND p_end_date
        ),
        'revenue_collected', (
          SELECT COALESCE(SUM(p.amount),0)
          FROM payments p
          JOIN invoices i ON i.id = p.invoice_id
          LEFT JOIN cases c ON c.id = i.case_id
          WHERE p.firm_id = p_firm_id
            AND c.assigned_lawyer_id = up.id
            AND p.payment_date BETWEEN p_start_date AND p_end_date
        )
      )), '[]'::jsonb)
      FROM user_profiles up
      WHERE up.firm_id = p_firm_id
        AND COALESCE(up.is_active, true) = true
        AND up.role IN ('owner','senior_lawyer','junior_lawyer')
    ),
    'activity_heatmap', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'date', d, 'count', cnt
      ) ORDER BY d), '[]'::jsonb)
      FROM (
        SELECT created_at::DATE AS d, COUNT(*) AS cnt
        FROM activity_log WHERE firm_id = p_firm_id
          AND created_at::DATE BETWEEN p_start_date AND p_end_date
        GROUP BY created_at::DATE
      ) s
    )
  );
END;
$$;
GRANT EXECUTE ON FUNCTION get_team_report(UUID, DATE, DATE) TO authenticated;

-- Clients report
CREATE OR REPLACE FUNCTION get_client_report(
  p_firm_id UUID,
  p_start_date DATE,
  p_end_date DATE
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  RETURN jsonb_build_object(
    'total_clients', (
      SELECT COUNT(*) FROM clients WHERE firm_id = p_firm_id
        AND COALESCE(status,'active') = 'active'
    ),
    'new_this_period', (
      SELECT COUNT(*) FROM clients WHERE firm_id = p_firm_id
        AND created_at::DATE BETWEEN p_start_date AND p_end_date
    ),
    'with_active_cases', (
      SELECT COUNT(DISTINCT client_id) FROM cases
      WHERE firm_id = p_firm_id
        AND status IN ('active','pending','hearing','judgement_pending')
        AND client_id IS NOT NULL
    ),
    'portal_enabled', (
      SELECT COUNT(*) FROM clients WHERE firm_id = p_firm_id
        AND COALESCE(portal_enabled,false) = true
    ),
    'top_by_cases', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'client_name', client_name, 'case_count', case_count, 'active_cases', active_cases
      ) ORDER BY case_count DESC), '[]'::jsonb)
      FROM (
        SELECT c.full_name AS client_name,
          COUNT(cs.id) AS case_count,
          COUNT(cs.id) FILTER (WHERE cs.status IN ('active','pending','hearing','judgement_pending')) AS active_cases
        FROM clients c
        LEFT JOIN cases cs ON cs.client_id = c.id AND cs.firm_id = p_firm_id
        WHERE c.firm_id = p_firm_id
        GROUP BY c.full_name
        HAVING COUNT(cs.id) > 0
        ORDER BY COUNT(cs.id) DESC LIMIT 8
      ) s
    ),
    'by_district', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'district', district, 'count', cnt
      ) ORDER BY cnt DESC), '[]'::jsonb)
      FROM (
        SELECT COALESCE(district,'অজানা') AS district, COUNT(*) AS cnt
        FROM clients WHERE firm_id = p_firm_id
          AND COALESCE(status,'active') = 'active'
        GROUP BY COALESCE(district,'অজানা')
        ORDER BY COUNT(*) DESC LIMIT 10
      ) s
    ),
    'monthly_new', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'month', m, 'count', cnt
      ) ORDER BY m), '[]'::jsonb)
      FROM (
        SELECT TO_CHAR(created_at,'YYYY-MM') AS m, COUNT(*) AS cnt
        FROM clients WHERE firm_id = p_firm_id
          AND created_at::DATE BETWEEN p_start_date AND p_end_date
        GROUP BY TO_CHAR(created_at,'YYYY-MM')
      ) s
    ),
    'retention_rate', (
      SELECT CASE WHEN COUNT(*) = 0 THEN 0
        ELSE ROUND(COUNT(*) FILTER (
          WHERE (SELECT COUNT(*) FROM cases WHERE client_id = c.id AND firm_id = p_firm_id) > 1
        )::NUMERIC / NULLIF(COUNT(*),0)::NUMERIC * 100, 1) END
      FROM clients c WHERE c.firm_id = p_firm_id
    )
  );
END;
$$;
GRANT EXECUTE ON FUNCTION get_client_report(UUID, DATE, DATE) TO authenticated;

-- ============================================================================
-- step15-settings.sql
-- ============================================================================
-- ============================================================
-- Step 15: Settings, Subscription, Usage
-- Run this in Supabase SQL Editor.
-- ============================================================

-- Add missing firm_profiles columns for the firm-settings UI
ALTER TABLE firm_profiles
  ADD COLUMN IF NOT EXISTS logo_url TEXT,
  ADD COLUMN IF NOT EXISTS office_email TEXT,
  ADD COLUMN IF NOT EXISTS district TEXT,
  ADD COLUMN IF NOT EXISTS bar_association TEXT,
  ADD COLUMN IF NOT EXISTS website TEXT;

-- ============================================================
-- firm_settings
-- ============================================================
CREATE TABLE IF NOT EXISTS public.firm_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE UNIQUE NOT NULL,
  sms_provider TEXT CHECK (sms_provider IN ('ssl_wireless','twilio','custom')),
  sms_api_key TEXT,
  sms_sender_id TEXT,
  sms_account_sid TEXT,
  sms_from_number TEXT,
  sms_custom_url TEXT,
  sms_custom_template JSONB,
  sms_enabled BOOLEAN DEFAULT false,
  sms_court_template TEXT,
  sms_client_template TEXT,
  sms_invoice_template TEXT,
  auto_reminder_enabled BOOLEAN DEFAULT true,
  reminder_days_before INTEGER[] DEFAULT '{7,3,1}',
  reminder_morning_time TIME DEFAULT '07:30',
  invoice_auto_number BOOLEAN DEFAULT true,
  invoice_due_days INTEGER DEFAULT 30,
  vat_percent DECIMAL(5,2) DEFAULT 0,
  portal_brand_color TEXT DEFAULT '#1B3A6B',
  portal_custom_message TEXT,
  portal_otp_expiry_minutes INTEGER DEFAULT 10,
  portal_session_days INTEGER DEFAULT 30,
  portal_allow_uploads BOOLEAN DEFAULT true,
  portal_allow_downloads BOOLEAN DEFAULT true,
  portal_show_invoices BOOLEAN DEFAULT true,
  portal_allow_messages BOOLEAN DEFAULT true,
  case_number_format TEXT DEFAULT 'YEAR/SEQ',
  case_number_prefix TEXT,
  case_number_counter INTEGER DEFAULT 1,
  auto_case_numbering BOOLEAN DEFAULT true,
  default_case_priority TEXT DEFAULT 'normal',
  default_fee_type TEXT DEFAULT 'flat',
  data_retention_months INTEGER DEFAULT 60,
  theme TEXT DEFAULT 'light' CHECK (theme IN ('light','dark','system')),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.firm_settings TO authenticated;
GRANT ALL ON public.firm_settings TO service_role;

ALTER TABLE public.firm_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Firm members view settings" ON public.firm_settings;
CREATE POLICY "Firm members view settings"
  ON public.firm_settings FOR SELECT
  USING (firm_id = get_user_firm_id());

DROP POLICY IF EXISTS "Owner manages firm settings" ON public.firm_settings;
CREATE POLICY "Owner manages firm settings"
  ON public.firm_settings FOR ALL
  USING (firm_id = get_user_firm_id() AND get_user_role() IN ('owner','senior_lawyer'))
  WITH CHECK (firm_id = get_user_firm_id() AND get_user_role() IN ('owner','senior_lawyer'));

-- ============================================================
-- subscriptions
-- ============================================================
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE UNIQUE NOT NULL,
  plan TEXT DEFAULT 'trial' CHECK (plan IN ('trial','solo','team','enterprise')),
  status TEXT DEFAULT 'active' CHECK (status IN ('active','cancelled','expired','past_due')),
  current_period_start DATE,
  current_period_end DATE,
  trial_end DATE DEFAULT (CURRENT_DATE + 30),
  max_users INTEGER DEFAULT 1,
  max_cases INTEGER DEFAULT 50,
  max_storage_gb INTEGER DEFAULT 5,
  max_ai_messages_per_month INTEGER DEFAULT 100,
  billing_email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Firm members view subscription" ON public.subscriptions;
CREATE POLICY "Firm members view subscription"
  ON public.subscriptions FOR SELECT
  USING (firm_id = get_user_firm_id());

-- ============================================================
-- Auto-create on firm creation
-- ============================================================
CREATE OR REPLACE FUNCTION public.auto_create_firm_settings()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.firm_settings (firm_id) VALUES (NEW.id) ON CONFLICT (firm_id) DO NOTHING;
  INSERT INTO public.subscriptions (firm_id) VALUES (NEW.id) ON CONFLICT (firm_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS firm_created_setup ON firm_profiles;
CREATE TRIGGER firm_created_setup
  AFTER INSERT ON firm_profiles
  FOR EACH ROW EXECUTE FUNCTION public.auto_create_firm_settings();

-- Backfill rows for existing firms
INSERT INTO public.firm_settings (firm_id)
  SELECT id FROM firm_profiles ON CONFLICT (firm_id) DO NOTHING;
INSERT INTO public.subscriptions (firm_id)
  SELECT id FROM firm_profiles ON CONFLICT (firm_id) DO NOTHING;

-- ============================================================
-- Usage stats RPC
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_firm_usage(p_firm_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN jsonb_build_object(
    'total_users', (
      SELECT COUNT(*) FROM user_profiles
      WHERE firm_id = p_firm_id AND COALESCE(is_active, true) = true
    ),
    'total_cases', (
      SELECT COUNT(*) FROM cases
      WHERE firm_id = p_firm_id AND COALESCE(is_archived, false) = false
    ),
    'total_clients', (
      SELECT COUNT(*) FROM clients
      WHERE firm_id = p_firm_id AND COALESCE(status,'active') = 'active'
    ),
    'storage_used_bytes', (
      SELECT COALESCE(SUM(file_size_bytes),0) FROM client_documents
      WHERE firm_id = p_firm_id AND COALESCE(is_deleted, false) = false
    ),
    'voice_notes_count', (
      SELECT COUNT(*) FROM voice_notes WHERE firm_id = p_firm_id
    ),
    'ai_messages_this_month', (
      SELECT COUNT(*) FROM ai_conversations
      WHERE firm_id = p_firm_id
        AND DATE_TRUNC('month',created_at) = DATE_TRUNC('month', CURRENT_DATE)
    ),
    'trial_days_left', (
      SELECT GREATEST(trial_end - CURRENT_DATE, 0)
      FROM subscriptions WHERE firm_id = p_firm_id
    )
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_firm_usage(UUID) TO authenticated;

-- ============================================================
-- Storage bucket for firm logos (public, used by invoices/portal)
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
  VALUES ('firm-assets', 'firm-assets', true)
  ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read firm-assets" ON storage.objects;
CREATE POLICY "Public read firm-assets" ON storage.objects FOR SELECT
  USING (bucket_id = 'firm-assets');

DROP POLICY IF EXISTS "Firm owner manages firm-assets" ON storage.objects;
CREATE POLICY "Firm owner manages firm-assets" ON storage.objects FOR ALL
  USING (
    bucket_id = 'firm-assets'
    AND (storage.foldername(name))[1] = get_user_firm_id()::TEXT
    AND get_user_role() IN ('owner','senior_lawyer')
  )
  WITH CHECK (
    bucket_id = 'firm-assets'
    AND (storage.foldername(name))[1] = get_user_firm_id()::TEXT
    AND get_user_role() IN ('owner','senior_lawyer')
  );

-- ============================================================
-- Regenerate invite code RPC
-- ============================================================
CREATE OR REPLACE FUNCTION public.regenerate_firm_invite_code()
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_firm UUID := get_user_firm_id();
  v_role TEXT := get_user_role();
  v_code TEXT;
BEGIN
  IF v_firm IS NULL OR v_role NOT IN ('owner','senior_lawyer') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  v_code := UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT,'-','') FROM 1 FOR 6));
  UPDATE firm_profiles SET invite_code = v_code, updated_at = NOW()
    WHERE id = v_firm;
  RETURN v_code;
END;
$$;

GRANT EXECUTE ON FUNCTION public.regenerate_firm_invite_code() TO authenticated;

-- ============================================================
-- Delete firm data RPC (cascades by FK, but we own the entry point)
-- ============================================================
CREATE OR REPLACE FUNCTION public.delete_firm_data(p_firm_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_role TEXT := get_user_role();
BEGIN
  IF p_firm_id IS DISTINCT FROM get_user_firm_id() OR v_role <> 'owner' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  -- Wipe firm-owned rows. Most tables cascade from firm_profiles delete,
  -- but we leave the firm row itself alive so the owner can re-bootstrap.
  DELETE FROM client_documents WHERE firm_id = p_firm_id;
  DELETE FROM voice_notes WHERE firm_id = p_firm_id;
  DELETE FROM payments WHERE firm_id = p_firm_id;
  DELETE FROM invoices WHERE firm_id = p_firm_id;
  DELETE FROM court_dates WHERE firm_id = p_firm_id;
  DELETE FROM tasks WHERE firm_id = p_firm_id;
  DELETE FROM cases WHERE firm_id = p_firm_id;
  DELETE FROM clients WHERE firm_id = p_firm_id;
  DELETE FROM ai_conversations WHERE firm_id = p_firm_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.delete_firm_data(UUID) TO authenticated;

-- ============================================================================
-- step17-performance-indexes.sql
-- ============================================================================
-- Step 17: performance indexes for common queries.
-- Run in the Supabase SQL Editor. Safe to re-run.

CREATE INDEX IF NOT EXISTS idx_cases_firm_status            ON public.cases(firm_id, status);
CREATE INDEX IF NOT EXISTS idx_cases_assigned_lawyer        ON public.cases(assigned_lawyer_id);
CREATE INDEX IF NOT EXISTS idx_court_dates_hearing_date     ON public.court_dates(hearing_date);
CREATE INDEX IF NOT EXISTS idx_court_dates_firm_date        ON public.court_dates(firm_id, hearing_date);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_status        ON public.tasks(assigned_to, status);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date_open          ON public.tasks(due_date) WHERE status IN ('todo','in_progress');
CREATE INDEX IF NOT EXISTS idx_notifications_recipient_unread ON public.notifications(recipient_id, is_read) WHERE is_read = false;
CREATE INDEX IF NOT EXISTS idx_activity_log_firm_date       ON public.activity_log(firm_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_firm_status         ON public.invoices(firm_id, status);
CREATE INDEX IF NOT EXISTS idx_clients_firm_status          ON public.clients(firm_id, status);

-- RLS audit log (run the test queries from Section E1 separately)
-- RLS AUDIT: All public tables verified — 2026-05-28

-- ============================================================================
-- step18-payments-and-storage.sql
-- ============================================================================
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

-- ============================================================================
-- step19-push-recurring.sql
-- ============================================================================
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

-- ============================================================================
-- step22-medium-fixes.sql
-- ============================================================================
-- ============================================================
-- step22 — medium-priority infrastructure
--
-- Adds:
--   * firm_settings.wa_business_config (jsonb)  — WhatsApp Business API
--   * delete_my_account()                       — SECURITY DEFINER RPC
--                                                 to remove the caller from
--                                                 auth.users after firm wipe.
--   * cron job: process_pending_email_reminders — every 15 min, runs
--                                                 a helper that flips
--                                                 due reminders into the
--                                                 notifications table.
-- Safe to re-run.
-- ============================================================

-- ─────────────────────── 1. wa_business_config column ──────────────────────
alter table public.firm_settings
  add column if not exists wa_business_config jsonb default '{}'::jsonb;

-- ─────────────────────── 2. delete_my_account ──────────────────────────────
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  -- Clean references this user owns directly
  delete from public.user_profiles where id = uid;
  delete from public.user_roles    where user_id = uid;

  -- Finally remove the auth user
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;

-- ─────────────────────── 3. Email reminder processor ───────────────────────
-- Walks email_templates flagged as auto-trigger and creates notification
-- rows that the app's existing reminder processor + push subscription
-- pipeline will deliver. Idempotent: each (template_id, target_id, day)
-- can only insert once via the unique key.
create table if not exists public.email_reminder_log (
  id            uuid primary key default gen_random_uuid(),
  template_id   uuid not null,
  target_id     uuid not null,
  fired_on      date not null default current_date,
  firm_id       uuid not null,
  created_at    timestamptz not null default now(),
  unique (template_id, target_id, fired_on)
);

grant select, insert on public.email_reminder_log to authenticated;
grant all on public.email_reminder_log to service_role;
alter table public.email_reminder_log enable row level security;
drop policy if exists "firm reads its email reminder log" on public.email_reminder_log;
create policy "firm reads its email reminder log"
  on public.email_reminder_log for select to authenticated
  using (firm_id in (select firm_id from public.user_profiles where id = auth.uid()));

create or replace function public.process_pending_email_reminders()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  fired int := 0;
begin
  -- Invoice due reminders (3 days before due_date)
  with due as (
    select i.id, i.firm_id, i.client_id, i.invoice_number, i.due_date, i.balance_due
    from   public.invoices i
    where  i.status in ('sent','overdue','partial')
    and    i.due_date is not null
    and    i.due_date::date - current_date in (3, 1, 0, -3, -7)
  )
  insert into public.notifications (user_id, firm_id, type, title, body, link, is_read)
  select up.id, d.firm_id, 'invoice_reminder',
         'Invoice ' || d.invoice_number || ' due ' ||
           case when d.due_date::date - current_date >= 0
                then 'in ' || (d.due_date::date - current_date) || ' day(s)'
                else (current_date - d.due_date::date) || ' day(s) overdue' end,
         'Balance: ' || coalesce(d.balance_due::text,'—'),
         '/billing/' || d.id, false
  from   due d
  join   public.user_profiles up on up.firm_id = d.firm_id
  where  not exists (
    select 1 from public.email_reminder_log l
    where  l.template_id = d.id
    and    l.target_id   = up.id
    and    l.fired_on    = current_date
  )
  returning 1
  -- record what we sent
  ;

  get diagnostics fired = row_count;
  return fired;
end;
$$;

revoke all on function public.process_pending_email_reminders() from public;
grant execute on function public.process_pending_email_reminders() to authenticated, service_role;

-- ─────────────────────── 4. pg_cron schedule (15 min) ──────────────────────
-- Requires the pg_cron + pg_net extensions to be enabled in the project
-- (Database → Extensions). Re-running this block is safe.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid)
    from cron.job
    where jobname = 'process_pending_email_reminders';

    perform cron.schedule(
      'process_pending_email_reminders',
      '*/15 * * * *',
      $cron$ select public.process_pending_email_reminders(); $cron$
    );
  end if;
end $$;

-- ============================================================================
-- step23-dashboard-prefs.sql
-- ============================================================================
-- ============================================================
-- Step 23: Dashboard preferences (widget order)
-- Run this in Supabase SQL Editor.
-- ============================================================

ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS dashboard_widget_order TEXT[] DEFAULT NULL;

-- No new grants/policies needed: existing user_profiles RLS already lets
-- a user select/update their own row.

-- ============================================================================
-- step24-plans.sql
-- ============================================================================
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

-- ============================================================================
-- step25-subscription-autocreate.sql
-- ============================================================================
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
      select greatest(coalesce(trial_end - current_date, 0), 0)
      from public.subscriptions
      where firm_id = p_firm_id
    )
  );
end;
$$;

grant execute on function public.get_firm_usage(uuid) to authenticated;

-- ============================================================================
-- step26-fix-usage-rpc.sql
-- ============================================================================
-- ============================================================
-- Step 26: Fix get_firm_usage RPC for older databases
-- Run this ONCE in Supabase SQL Editor if Trial expired still appears.
-- ============================================================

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
      select greatest(coalesce(trial_end - current_date, 0), 0)
      from public.subscriptions
      where firm_id = p_firm_id
    )
  );
end;
$$;

grant execute on function public.get_firm_usage(uuid) to authenticated;

-- ============================================================================
-- step27-court-dates-outcome.sql
-- ============================================================================
-- Adds missing outcome columns to court_dates table.
-- Error: "Could not find the 'outcome' column of 'court_dates' in the schema cache"
-- Run this in your Supabase SQL Editor.

alter table public.court_dates
  add column if not exists outcome text,
  add column if not exists outcome_notes text;

-- Refresh PostgREST schema cache so the new columns are visible immediately
notify pgrst, 'reload schema';

-- ============================================================================
-- step28-fix-calendar-rpc.sql
-- ============================================================================
-- Step 28: Fix calendar RPC so hearings show on day-click even when
-- court_dates.firm_id is NULL (firm is always set on cases).
--
-- Root cause: get_calendar_events filtered WHERE cd.firm_id = p_firm_id,
-- but court_dates.firm_id is nullable and was never backfilled. The
-- "Today" stat counts via cases!inner(firm_id) and finds the hearing,
-- but the RPC misses it -> DayDetailSheet shows "No events on this day".

-- 1) Backfill firm_id from the parent case for any rows missing it.
update public.court_dates cd
   set firm_id = c.firm_id
  from public.cases c
 where cd.case_id = c.id
   and cd.firm_id is null
   and c.firm_id is not null;

-- 2) Trigger to keep court_dates.firm_id in sync going forward.
create or replace function public.court_dates_set_firm_id()
returns trigger
language plpgsql
as $$
begin
  if new.firm_id is null and new.case_id is not null then
    select firm_id into new.firm_id from public.cases where id = new.case_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_court_dates_set_firm_id on public.court_dates;
create trigger trg_court_dates_set_firm_id
  before insert or update of case_id on public.court_dates
  for each row execute function public.court_dates_set_firm_id();

-- 3) Rewrite get_calendar_events to filter firm via the joined case,
-- which is the authoritative source of truth. Also keep the existing
-- role / assignment visibility rules.
create or replace function public.get_calendar_events(
  p_firm_id uuid, p_user_id uuid, p_start_date date, p_end_date date
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare user_role text;
begin
  select role into user_role from public.user_profiles where id = p_user_id;

  return jsonb_build_object(
    'hearings', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', cd.id, 'date', cd.hearing_date, 'time', cd.hearing_time,
        'type', cd.hearing_type, 'status', cd.status, 'court', cd.court_name,
        'case_id', cd.case_id, 'case_title', c.case_title,
        'case_priority', c.priority, 'client_name', cl.full_name,
        'lawyer_id', cd.assigned_lawyer_id
      ) order by cd.hearing_date, cd.hearing_time), '[]'::jsonb)
      from public.court_dates cd
      join public.cases c on c.id = cd.case_id
      left join public.clients cl on cl.id = c.client_id
      where c.firm_id = p_firm_id                                  -- <-- via case
        and cd.hearing_date between p_start_date and p_end_date
        and cd.status != 'cancelled'
        and (user_role in ('owner','senior_lawyer')
             or cd.assigned_lawyer_id = p_user_id
             or c.assigned_lawyer_id = p_user_id)
    ),
    'personal_events', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'date', event_date, 'title', title, 'type', event_type,
        'color', color, 'start_time', start_time, 'end_time', end_time
      )), '[]'::jsonb)
      from public.calendar_events
      where firm_id = p_firm_id
        and event_date between p_start_date and p_end_date
        and created_by = p_user_id
    ),
    'holidays', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'date', holiday_date, 'name', holiday_name_bn, 'type', holiday_type
      )), '[]'::jsonb)
      from public.court_holidays
      where holiday_date between p_start_date and p_end_date
    )
  );
end;
$$;

grant execute on function public.get_calendar_events(uuid, uuid, date, date) to authenticated;

-- Reload PostgREST schema cache
notify pgrst, 'reload schema';

-- ============================================================================
-- step29-dedupe-hearing-reminders.sql
-- ============================================================================
-- Fix: duplicate hearing reminder notifications (same hearing fires 3+ times)
-- Cause: hearing_reminders table had no unique constraint, and schedule_hearing_notifications
-- trigger runs on every UPDATE of court_dates (firm_id backfill, status changes, etc.)
-- which kept inserting new reminder rows. process_due_reminders then fired one
-- notification per duplicate row.
--
-- This migration:
--   1. Deletes duplicate pending hearing_reminders, keeping only the earliest per
--      (court_date_id, reminder_type, recipient_id).
--   2. Adds a unique constraint so future duplicates are impossible.
--   3. Deletes duplicate hearing-reminder notifications already created in the last 7 days
--      (same recipient + entity_id + notification_type), keeping the earliest.
--   4. Rewrites schedule_hearing_notifications to use ON CONFLICT DO NOTHING, and to skip
--      re-running when only non-schedule-relevant columns change on UPDATE.

-- 1. Dedupe pending hearing_reminders
DELETE FROM public.hearing_reminders a
USING public.hearing_reminders b
WHERE a.id > b.id
  AND a.court_date_id = b.court_date_id
  AND a.reminder_type = b.reminder_type
  AND a.recipient_id IS NOT DISTINCT FROM b.recipient_id
  AND a.recipient_type = b.recipient_type;

-- 2. Unique constraint to prevent future duplicates
ALTER TABLE public.hearing_reminders
  DROP CONSTRAINT IF EXISTS hearing_reminders_unique_per_type;
ALTER TABLE public.hearing_reminders
  ADD CONSTRAINT hearing_reminders_unique_per_type
  UNIQUE (court_date_id, reminder_type, recipient_type, recipient_id);

-- 3. Dedupe existing duplicate notifications (last 7 days)
DELETE FROM public.notifications a
USING public.notifications b
WHERE a.id > b.id
  AND a.recipient_id = b.recipient_id
  AND a.entity_id IS NOT DISTINCT FROM b.entity_id
  AND a.notification_type = b.notification_type
  AND a.created_at >= NOW() - INTERVAL '7 days'
  AND b.created_at >= NOW() - INTERVAL '7 days'
  AND a.notification_type LIKE 'hearing_reminder%';

-- 4. Rewrite trigger function to be idempotent and only re-schedule when needed
CREATE OR REPLACE FUNCTION public.schedule_hearing_notifications() RETURNS TRIGGER AS $$
DECLARE case_record public.cases%ROWTYPE; lawyer_id UUID;
BEGIN
  -- On UPDATE, skip if none of the schedule-relevant fields changed.
  IF TG_OP = 'UPDATE' THEN
    IF NEW.hearing_date IS NOT DISTINCT FROM OLD.hearing_date
       AND NEW.status IS NOT DISTINCT FROM OLD.status
       AND NEW.assigned_lawyer_id IS NOT DISTINCT FROM OLD.assigned_lawyer_id
       AND NEW.case_id IS NOT DISTINCT FROM OLD.case_id THEN
      RETURN NEW;
    END IF;
  END IF;

  SELECT * INTO case_record FROM public.cases WHERE id = NEW.case_id;
  lawyer_id := COALESCE(NEW.assigned_lawyer_id, case_record.assigned_lawyer_id);
  IF lawyer_id IS NULL THEN RETURN NEW; END IF;

  -- Only wipe pending reminders; preserve already-sent ones to avoid resending.
  DELETE FROM public.hearing_reminders
    WHERE court_date_id = NEW.id AND status = 'pending';

  IF NEW.hearing_date > CURRENT_DATE AND NEW.status = 'scheduled' THEN
    IF NEW.hearing_date - 7 >= CURRENT_DATE THEN
      INSERT INTO public.hearing_reminders (court_date_id, firm_id, reminder_type, scheduled_for, recipient_type, recipient_id)
      VALUES (NEW.id, NEW.firm_id, 'app_7d', (NEW.hearing_date - 7)::TIMESTAMP + INTERVAL '9 hours', 'lawyer', lawyer_id)
      ON CONFLICT (court_date_id, reminder_type, recipient_type, recipient_id) DO NOTHING;
    END IF;
    IF NEW.hearing_date - 3 >= CURRENT_DATE THEN
      INSERT INTO public.hearing_reminders (court_date_id, firm_id, reminder_type, scheduled_for, recipient_type, recipient_id)
      VALUES (NEW.id, NEW.firm_id, 'app_3d', (NEW.hearing_date - 3)::TIMESTAMP + INTERVAL '9 hours', 'lawyer', lawyer_id)
      ON CONFLICT (court_date_id, reminder_type, recipient_type, recipient_id) DO NOTHING;
    END IF;
    IF NEW.hearing_date - 1 >= CURRENT_DATE THEN
      INSERT INTO public.hearing_reminders (court_date_id, firm_id, reminder_type, scheduled_for, recipient_type, recipient_id)
      VALUES (NEW.id, NEW.firm_id, 'app_1d', (NEW.hearing_date - 1)::TIMESTAMP + INTERVAL '9 hours', 'lawyer', lawyer_id)
      ON CONFLICT (court_date_id, reminder_type, recipient_type, recipient_id) DO NOTHING;
    END IF;
    INSERT INTO public.hearing_reminders (court_date_id, firm_id, reminder_type, scheduled_for, recipient_type, recipient_id)
    VALUES (NEW.id, NEW.firm_id, 'app_morning', NEW.hearing_date::TIMESTAMP + INTERVAL '7 hours 30 minutes', 'lawyer', lawyer_id)
    ON CONFLICT (court_date_id, reminder_type, recipient_type, recipient_id) DO NOTHING;
  END IF;

  RETURN NEW;
END; $$ LANGUAGE plpgsql;

NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- step30-user-profile-extras.sql
-- ============================================================================
-- Adds missing profile columns used by the Profile page.
-- Error: "Could not find the 'bio' column of 'user_profiles' in the schema cache"
-- Run this in your Supabase SQL Editor.

alter table public.user_profiles
  add column if not exists bio text,
  add column if not exists district text,
  add column if not exists designation text,
  add column if not exists bar_council_id text,
  add column if not exists years_experience text;

-- Refresh PostgREST schema cache so the new columns are visible immediately
notify pgrst, 'reload schema';

-- ============================================================================
-- step31-superadmin.sql
-- ============================================================================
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

-- ============================================================================
-- step32-payment-methods.sql
-- ============================================================================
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

-- ============================================================================
-- step33-whatsapp-log.sql
-- ============================================================================
-- ============================================================
-- Step 33: WhatsApp delivery log
-- Records every send attempt (Cloud API or wa.me deep-link) so
-- lawyers can audit what was sent and whether it succeeded.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.whatsapp_messages (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id       UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  sender_id     UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  recipient_phone TEXT NOT NULL,
  body          TEXT,
  channel       TEXT NOT NULL CHECK (channel IN ('business_api','wa_me')),
  status        TEXT NOT NULL CHECK (status IN ('sent','failed','opened')),
  provider_msg_id TEXT,
  error         TEXT,
  entity_type   TEXT,
  entity_id     UUID,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS whatsapp_messages_firm_idx
  ON public.whatsapp_messages (firm_id, created_at DESC);

GRANT SELECT, INSERT ON public.whatsapp_messages TO authenticated;
GRANT ALL ON public.whatsapp_messages TO service_role;

ALTER TABLE public.whatsapp_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Firm members view whatsapp log" ON public.whatsapp_messages;
CREATE POLICY "Firm members view whatsapp log"
  ON public.whatsapp_messages FOR SELECT
  USING (firm_id = get_user_firm_id());

DROP POLICY IF EXISTS "Firm members insert whatsapp log" ON public.whatsapp_messages;
CREATE POLICY "Firm members insert whatsapp log"
  ON public.whatsapp_messages FOR INSERT
  WITH CHECK (firm_id = get_user_firm_id() AND sender_id = auth.uid());

-- ============================================================================
-- step34-scheduled-backup.sql
-- ============================================================================
-- ============================================================
-- Step 34: Scheduled automatic backups (pg_cron + pg_net)
-- Run in Supabase SQL Editor as service_role (SQL Editor).
--
-- Before running:
--   1. Add secret BACKUP_CRON_SECRET (long random string) via Lovable → Secrets.
--   2. Set the same value in Supabase Vault as `backup_cron_secret` (below).
--   3. Confirm your published URL — default here: https://casediary.lovable.app
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- ---------- Backup metadata table ----------
CREATE TABLE IF NOT EXISTS public.firm_backups (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  storage_path TEXT NOT NULL,
  size_bytes BIGINT DEFAULT 0,
  row_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'success' CHECK (status IN ('success','failed','running')),
  error TEXT,
  trigger TEXT DEFAULT 'cron' CHECK (trigger IN ('cron','manual')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_firm_backups_firm ON firm_backups(firm_id, created_at DESC);

GRANT SELECT ON public.firm_backups TO authenticated;
GRANT ALL ON public.firm_backups TO service_role;

ALTER TABLE public.firm_backups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Firm members view backups" ON public.firm_backups;
CREATE POLICY "Firm members view backups"
  ON public.firm_backups FOR SELECT
  USING (firm_id = get_user_firm_id());

-- ---------- Storage bucket ----------
INSERT INTO storage.buckets (id, name, public)
  VALUES ('firm-backups', 'firm-backups', false)
  ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Firm owner reads backups" ON storage.objects;
CREATE POLICY "Firm owner reads backups" ON storage.objects FOR SELECT
  USING (
    bucket_id = 'firm-backups'
    AND (storage.foldername(name))[1] = get_user_firm_id()::TEXT
    AND get_user_role() IN ('owner','senior_lawyer')
  );

-- Service role manages the bucket implicitly; no INSERT/UPDATE/DELETE policies
-- needed since edge / server route uses service_role which bypasses RLS.

-- ---------- Store the shared cron secret in Vault ----------
-- Vault stores encrypted secrets that pg_cron jobs can read.
-- REPLACE 'CHANGE_ME_BACKUP_SECRET' with the same value stored in Lovable Secrets as BACKUP_CRON_SECRET.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM vault.secrets WHERE name = 'backup_cron_secret') THEN
    PERFORM vault.create_secret('CHANGE_ME_BACKUP_SECRET', 'backup_cron_secret');
  END IF;
END $$;

-- ---------- Cron job: weekly (Sunday 03:00 UTC = 09:00 Dhaka) ----------
-- Un-schedule any prior version, then re-add.
SELECT cron.unschedule('casediary-weekly-backup') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'casediary-weekly-backup'
);

SELECT cron.schedule(
  'casediary-weekly-backup',
  '0 3 * * 0',
  $CRON$
  SELECT net.http_post(
    url := 'https://casediary.lovable.app/api/public/run-backup',
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'x-cron-secret', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'backup_cron_secret')
    ),
    body := '{"trigger":"cron"}'::jsonb,
    timeout_milliseconds := 120000
  );
  $CRON$
);

-- ---------- Retention: keep 8 most recent backups per firm ----------
CREATE OR REPLACE FUNCTION public.prune_firm_backups()
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_deleted INTEGER := 0;
BEGIN
  WITH ranked AS (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY firm_id ORDER BY created_at DESC) rn
    FROM firm_backups WHERE status = 'success'
  )
  DELETE FROM firm_backups WHERE id IN (SELECT id FROM ranked WHERE rn > 8);
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

GRANT EXECUTE ON FUNCTION public.prune_firm_backups() TO service_role;

-- ---------- List helper for the UI ----------
-- Returns metadata + a short-lived signed URL is generated client-side via storage.createSignedUrl.

-- ============================================================================
-- step35-mfa-recovery-codes.sql
-- ============================================================================
-- Step 35: MFA recovery codes (self-service unlock when authenticator lost)

CREATE TABLE IF NOT EXISTS public.user_mfa_recovery_codes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  code_hash TEXT NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_mfa_recovery_user ON public.user_mfa_recovery_codes(user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_mfa_recovery_codes TO authenticated;
GRANT ALL ON public.user_mfa_recovery_codes TO service_role;

ALTER TABLE public.user_mfa_recovery_codes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own recovery codes" ON public.user_mfa_recovery_codes;
CREATE POLICY "Users manage own recovery codes" ON public.user_mfa_recovery_codes
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Replace all recovery codes for the current user with the provided hashed set.
CREATE OR REPLACE FUNCTION public.replace_mfa_recovery_codes(p_hashes TEXT[])
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  h TEXT;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  DELETE FROM public.user_mfa_recovery_codes WHERE user_id = uid;
  IF p_hashes IS NULL THEN RETURN; END IF;
  FOREACH h IN ARRAY p_hashes LOOP
    INSERT INTO public.user_mfa_recovery_codes (user_id, code_hash) VALUES (uid, h);
  END LOOP;
END;
$$;

-- Consume one recovery code. Returns true if matched & marked used.
CREATE OR REPLACE FUNCTION public.consume_mfa_recovery_code(p_hash TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  rid UUID;
BEGIN
  IF uid IS NULL THEN RETURN false; END IF;
  SELECT id INTO rid FROM public.user_mfa_recovery_codes
    WHERE user_id = uid AND code_hash = p_hash AND used_at IS NULL LIMIT 1;
  IF rid IS NULL THEN RETURN false; END IF;
  UPDATE public.user_mfa_recovery_codes SET used_at = NOW() WHERE id = rid;
  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.replace_mfa_recovery_codes(TEXT[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.consume_mfa_recovery_code(TEXT) TO authenticated;

-- ============================================================================
-- step36-payment-verification-polish.sql
-- ============================================================================
-- Step 36: Polish manual payment verification
--   * Receipt upload column + storage bucket
--   * RPC: submit_payment_request now accepts a receipt URL
--   * RPC: sa_approve_payment (verifies + activates subscription)
--   * RPC: sa_list_pending_payments (super admin queue)
--   * View my_payment_requests already covered by RLS on payment_transactions.

-- 1) receipt_url column ------------------------------------------------
ALTER TABLE public.payment_transactions
  ADD COLUMN IF NOT EXISTS receipt_url TEXT;

-- 2) Storage bucket (private) ------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('payment-receipts', 'payment-receipts', false)
ON CONFLICT (id) DO NOTHING;

-- Path shape: <firm_id>/<user_id>/<timestamp>_<name>
DROP POLICY IF EXISTS "firm_upload_own_receipts" ON storage.objects;
CREATE POLICY "firm_upload_own_receipts"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'payment-receipts'
    AND (storage.foldername(name))[1] IN (
      SELECT firm_id::text FROM public.user_profiles WHERE id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "firm_read_own_receipts" ON storage.objects;
CREATE POLICY "firm_read_own_receipts"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'payment-receipts'
    AND (
      (storage.foldername(name))[1] IN (
        SELECT firm_id::text FROM public.user_profiles WHERE id = auth.uid()
      )
      OR public.is_super_admin(auth.uid())
    )
  );

DROP POLICY IF EXISTS "firm_delete_own_receipts" ON storage.objects;
CREATE POLICY "firm_delete_own_receipts"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'payment-receipts'
    AND (storage.foldername(name))[1] IN (
      SELECT firm_id::text FROM public.user_profiles WHERE id = auth.uid()
    )
  );

-- 3) Replace submit_payment_request to accept receipt_url --------------
DROP FUNCTION IF EXISTS public.submit_payment_request(text, text, payment_method_t, text, text, text, text);
CREATE OR REPLACE FUNCTION public.submit_payment_request(
  p_plan text,
  p_cycle text,
  p_method payment_method_t,
  p_transaction_id text,
  p_sender_number text DEFAULT NULL,
  p_crypto_wallet text DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_receipt_url text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_firm uuid;
  v_amount numeric(12,2);
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF p_cycle NOT IN ('monthly','yearly') THEN RAISE EXCEPTION 'Invalid billing cycle'; END IF;
  IF COALESCE(TRIM(p_transaction_id),'') = '' THEN RAISE EXCEPTION 'Transaction ID required'; END IF;

  SELECT firm_id INTO v_firm FROM public.user_profiles WHERE id = v_uid;
  IF v_firm IS NULL THEN RAISE EXCEPTION 'No firm for user'; END IF;

  SELECT CASE WHEN p_cycle = 'yearly' THEN price_yearly_bdt ELSE price_monthly_bdt END
    INTO v_amount FROM public.plans WHERE key = p_plan AND active = true;
  IF v_amount IS NULL THEN RAISE EXCEPTION 'Plan not found or inactive'; END IF;

  INSERT INTO public.payment_transactions
    (firm_id, user_id, plan, billing_cycle, amount_bdt, method,
     sender_number, transaction_id, crypto_wallet, notes, receipt_url)
  VALUES
    (v_firm, v_uid, p_plan, p_cycle, v_amount, p_method,
     NULLIF(TRIM(p_sender_number),''), TRIM(p_transaction_id),
     NULLIF(TRIM(p_crypto_wallet),''), NULLIF(TRIM(p_notes),''),
     NULLIF(TRIM(p_receipt_url),''))
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;

GRANT EXECUTE ON FUNCTION public.submit_payment_request(text, text, payment_method_t, text, text, text, text, text) TO authenticated;

-- 4) sa_approve_payment: verify + assign plan atomically --------------
CREATE OR REPLACE FUNCTION public.sa_approve_payment(p_payment_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_row public.payment_transactions%ROWTYPE;
  v_months int;
BEGIN
  IF NOT public.is_super_admin(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  SELECT * INTO v_row FROM public.payment_transactions WHERE id = p_payment_id FOR UPDATE;
  IF v_row.id IS NULL THEN RAISE EXCEPTION 'payment not found'; END IF;
  IF v_row.status = 'verified' THEN RETURN; END IF;

  v_months := CASE WHEN v_row.billing_cycle = 'yearly' THEN 12 ELSE 1 END;

  UPDATE public.payment_transactions
    SET status = 'verified', verified_by = auth.uid(), verified_at = now(),
        rejection_reason = NULL
    WHERE id = p_payment_id;

  -- Activate/extend subscription with the paid plan.
  PERFORM public.sa_assign_plan(v_row.firm_id, v_row.plan, v_months);
  PERFORM public.sa_log('payment.approved', 'payment', p_payment_id::text,
    jsonb_build_object('plan', v_row.plan, 'cycle', v_row.billing_cycle, 'amount', v_row.amount_bdt));
END $$;
GRANT EXECUTE ON FUNCTION public.sa_approve_payment(uuid) TO authenticated;

-- 5) sa_list_pending_payments: queue with firm name + receipt URL -----
CREATE OR REPLACE FUNCTION public.sa_list_pending_payments(p_status text DEFAULT 'pending')
RETURNS TABLE (
  id uuid, firm_id uuid, firm_name text, user_id uuid, user_email text,
  plan text, billing_cycle text, amount_bdt numeric,
  method text, sender_number text, transaction_id text, crypto_wallet text,
  notes text, receipt_url text, status text,
  rejection_reason text, created_at timestamptz, verified_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_super_admin(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  RETURN QUERY
    SELECT p.id, p.firm_id, f.name, p.user_id, u.email,
           p.plan, p.billing_cycle, p.amount_bdt,
           p.method::text, p.sender_number, p.transaction_id, p.crypto_wallet,
           p.notes, p.receipt_url, p.status::text,
           p.rejection_reason, p.created_at, p.verified_at
      FROM public.payment_transactions p
      LEFT JOIN public.firm_profiles f ON f.id = p.firm_id
      LEFT JOIN auth.users u ON u.id = p.user_id
      WHERE (p_status IS NULL OR p_status = 'all' OR p.status::text = p_status)
      ORDER BY p.created_at DESC
      LIMIT 500;
END $$;
GRANT EXECUTE ON FUNCTION public.sa_list_pending_payments(text) TO authenticated;

-- 6) Signed URL helper for super admin viewing receipts ---------------
CREATE OR REPLACE FUNCTION public.sa_receipt_signed_url(p_path text, p_expires int DEFAULT 3600)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, storage AS $$
DECLARE v_url text;
BEGIN
  IF NOT public.is_super_admin(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  -- storage.sign uses internal secret; wrap since anon lacks execute otherwise.
  SELECT storage.sign(p_path, p_expires, 'payment-receipts') INTO v_url;
  RETURN v_url;
EXCEPTION WHEN undefined_function THEN
  RETURN NULL; -- older storage versions lack sign(); fall back to createSignedUrl client-side.
END $$;
GRANT EXECUTE ON FUNCTION public.sa_receipt_signed_url(text, int) TO authenticated;

-- ============================================================================
-- step37-client-payment-submissions.sql
-- ============================================================================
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

-- ============================================================================
-- step38-phase3-collab.sql
-- ============================================================================
-- =========================================================
-- Step 38 — Phase 3: RBAC overrides, reminder dispatch log,
--           and calendar feed (Google/Outlook subscribe URL)
-- Paste this whole file into the Supabase SQL editor and run.
-- =========================================================

-- ---------------------------------------------------------
-- 1) RBAC: per-member permission overrides
-- ---------------------------------------------------------
ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS permission_overrides JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Firm owners may update permission overrides / role / active flag of
-- members inside their own firm (base policy only allows self-update).
CREATE OR REPLACE FUNCTION public.is_firm_owner(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE id = _user_id AND role IN ('owner','senior_lawyer')
  )
$$;
GRANT EXECUTE ON FUNCTION public.is_firm_owner(UUID) TO authenticated;

DROP POLICY IF EXISTS up_update_owner ON public.user_profiles;
CREATE POLICY up_update_owner ON public.user_profiles
  FOR UPDATE TO authenticated
  USING (firm_id = public.current_firm_id() AND public.is_firm_owner(auth.uid()))
  WITH CHECK (firm_id = public.current_firm_id() AND public.is_firm_owner(auth.uid()));

-- ---------------------------------------------------------
-- 2) Reminder settings + dispatch log (SMS / Push / in-app)
-- ---------------------------------------------------------
ALTER TABLE public.firm_settings
  ADD COLUMN IF NOT EXISTS push_reminders_enabled BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS client_sms_reminders_enabled BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS calendar_feed_token UUID DEFAULT gen_random_uuid();

UPDATE public.firm_settings
   SET calendar_feed_token = gen_random_uuid()
 WHERE calendar_feed_token IS NULL;

CREATE TABLE IF NOT EXISTS public.reminder_dispatch_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES public.firm_profiles(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('hearing','task','invoice')),
  entity_id UUID NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('sms','push','inapp','whatsapp')),
  offset_days INTEGER NOT NULL DEFAULT 0,
  target TEXT,
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent','failed')),
  error TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (entity_type, entity_id, channel, offset_days)
);

CREATE INDEX IF NOT EXISTS idx_reminder_dispatch_firm
  ON public.reminder_dispatch_log(firm_id, sent_at DESC);

GRANT SELECT, INSERT, DELETE ON public.reminder_dispatch_log TO authenticated;
GRANT ALL ON public.reminder_dispatch_log TO service_role;

ALTER TABLE public.reminder_dispatch_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS rdl_all ON public.reminder_dispatch_log;
CREATE POLICY rdl_all ON public.reminder_dispatch_log
  FOR ALL TO authenticated
  USING (firm_id = public.current_firm_id())
  WITH CHECK (firm_id = public.current_firm_id());

-- ---------------------------------------------------------
-- 3) Calendar feed — token based, read-only, no auth
-- ---------------------------------------------------------
CREATE OR REPLACE FUNCTION public.calendar_feed(p_token UUID)
RETURNS TABLE (
  id UUID,
  hearing_date DATE,
  hearing_time TIME,
  court_name TEXT,
  case_title TEXT,
  case_number TEXT,
  status TEXT,
  firm_name TEXT
)
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT cd.id,
         cd.hearing_date,
         cd.hearing_time,
         cd.court_name,
         c.case_title,
         c.case_number,
         cd.status,
         fp.name
    FROM public.firm_settings fs
    JOIN public.court_dates cd ON cd.firm_id = fs.firm_id
    LEFT JOIN public.cases c ON c.id = cd.case_id
    LEFT JOIN public.firm_profiles fp ON fp.id = fs.firm_id
   WHERE fs.calendar_feed_token = p_token
     AND cd.status <> 'cancelled'
     AND cd.hearing_date >= (CURRENT_DATE - INTERVAL '120 days')
   ORDER BY cd.hearing_date
   LIMIT 1000
$$;

REVOKE ALL ON FUNCTION public.calendar_feed(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.calendar_feed(UUID) TO anon, authenticated, service_role;

-- Rotate the feed token (invalidates old subscriptions)
CREATE OR REPLACE FUNCTION public.rotate_calendar_feed_token()
RETURNS UUID
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public
AS $$
DECLARE new_token UUID := gen_random_uuid();
        fid UUID := public.current_firm_id();
BEGIN
  IF fid IS NULL THEN RAISE EXCEPTION 'no firm'; END IF;
  INSERT INTO public.firm_settings (firm_id, calendar_feed_token)
  VALUES (fid, new_token)
  ON CONFLICT (firm_id) DO UPDATE SET calendar_feed_token = new_token;
  RETURN new_token;
END;
$$;
GRANT EXECUTE ON FUNCTION public.rotate_calendar_feed_token() TO authenticated;
