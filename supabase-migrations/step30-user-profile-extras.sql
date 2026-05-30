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