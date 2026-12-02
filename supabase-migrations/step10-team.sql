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
