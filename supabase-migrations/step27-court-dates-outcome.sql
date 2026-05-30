-- Adds missing outcome columns to court_dates table.
-- Error: "Could not find the 'outcome' column of 'court_dates' in the schema cache"
-- Run this in your Supabase SQL Editor.

alter table public.court_dates
  add column if not exists outcome text,
  add column if not exists outcome_notes text;

-- Refresh PostgREST schema cache so the new columns are visible immediately
notify pgrst, 'reload schema';