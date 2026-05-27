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