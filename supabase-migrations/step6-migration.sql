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