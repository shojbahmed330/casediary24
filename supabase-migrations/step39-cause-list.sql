-- =========================================================
-- STEP 39 — Cause list (কজ-লিস্ট) automation
-- Adds serial-number / cause-list tracking on hearings and
-- an import log so each cause-list run is auditable.
-- Safe to run multiple times.
-- =========================================================

ALTER TABLE court_dates
  ADD COLUMN IF NOT EXISTS serial_no TEXT,
  ADD COLUMN IF NOT EXISTS cause_list_source TEXT,
  ADD COLUMN IF NOT EXISTS cause_list_synced_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_court_dates_serial ON court_dates(case_id, hearing_date);

CREATE TABLE IF NOT EXISTS public.cause_list_imports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  source TEXT NOT NULL DEFAULT 'manual',
  file_name TEXT,
  list_date DATE,
  entry_count INT NOT NULL DEFAULT 0,
  matched_count INT NOT NULL DEFAULT 0,
  applied_count INT NOT NULL DEFAULT 0,
  raw_text TEXT,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.cause_list_imports TO authenticated;
GRANT ALL ON public.cause_list_imports TO service_role;

ALTER TABLE public.cause_list_imports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS cause_list_imports_all ON public.cause_list_imports;
CREATE POLICY cause_list_imports_all ON public.cause_list_imports
  FOR ALL TO authenticated
  USING (firm_id = public.current_firm_id())
  WITH CHECK (firm_id = public.current_firm_id());

CREATE INDEX IF NOT EXISTS idx_cause_list_imports_firm
  ON public.cause_list_imports(firm_id, created_at DESC);
