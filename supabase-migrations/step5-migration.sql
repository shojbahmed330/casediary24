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