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