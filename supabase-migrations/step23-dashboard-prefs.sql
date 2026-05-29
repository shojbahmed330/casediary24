-- ============================================================
-- Step 23: Dashboard preferences (widget order)
-- Run this in Supabase SQL Editor.
-- ============================================================

ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS dashboard_widget_order TEXT[] DEFAULT NULL;

-- No new grants/policies needed: existing user_profiles RLS already lets
-- a user select/update their own row.