-- ============================================================
-- Step 39: fixes for the fresh Supabase project + Render deploy
-- Run AFTER master-sql-editor.sql (or after step38).
-- Safe to re-run.
-- ============================================================

-- 1) user_profiles.email (used by SuperAdmin user search)
ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS email TEXT;

UPDATE public.user_profiles up
SET email = u.email
FROM auth.users u
WHERE up.id = u.id
  AND (up.email IS NULL OR up.email = '');

CREATE INDEX IF NOT EXISTS idx_user_profiles_email
  ON public.user_profiles (lower(email));

-- 2) Signup trigger: also store email
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE PLPGSQL SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_profiles (id, full_name, role, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'role', 'junior_lawyer'),
    NEW.email
  )
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;
  RETURN NEW;
END $$;

-- 3) get_firm_usage: client_documents has file_size, not file_size_bytes
CREATE OR REPLACE FUNCTION public.get_firm_usage(p_firm_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN jsonb_build_object(
    'total_users', (
      SELECT count(*) FROM public.user_profiles
      WHERE firm_id = p_firm_id
    ),
    'total_cases', (
      SELECT count(*) FROM public.cases
      WHERE firm_id = p_firm_id AND coalesce(is_archived, false) = false
    ),
    'total_clients', (
      SELECT count(*) FROM public.clients
      WHERE firm_id = p_firm_id AND coalesce(status, 'active') = 'active'
    ),
    'storage_used_bytes', (
      SELECT coalesce(sum(file_size), 0) FROM public.client_documents
      WHERE firm_id = p_firm_id AND coalesce(is_deleted, false) = false
    ),
    'voice_notes_count', (
      SELECT count(*) FROM public.voice_notes WHERE firm_id = p_firm_id
    ),
    'ai_messages_this_month', (
      SELECT count(*) FROM public.ai_conversations
      WHERE firm_id = p_firm_id
        AND date_trunc('month', created_at) = date_trunc('month', current_date)
    ),
    'trial_days_left', (
      SELECT greatest(coalesce(trial_end - current_date, 0), 0)
      FROM public.subscriptions
      WHERE firm_id = p_firm_id
    )
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_firm_usage(uuid) TO authenticated;

-- 4) firm_profiles SELECT: only the member's own firm.
--    Invite-code lookup is handled by the SECURITY DEFINER RPC below.
DROP POLICY IF EXISTS fp_select ON public.firm_profiles;
CREATE POLICY fp_select ON public.firm_profiles FOR SELECT TO authenticated
  USING (id = public.current_firm_id());

CREATE OR REPLACE FUNCTION public.get_firm_by_invite_code(p_code text)
RETURNS TABLE (id uuid, name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, name
  FROM public.firm_profiles
  WHERE invite_code = upper(trim(p_code))
  LIMIT 1
$$;

GRANT EXECUTE ON FUNCTION public.get_firm_by_invite_code(text) TO anon, authenticated;

-- 5) Firm creation RPC. Direct insert + select would fail fp_select because the
--    user is not linked to the new firm yet.
CREATE OR REPLACE FUNCTION public.create_firm(
  p_name text,
  p_primary_court text DEFAULT NULL,
  p_office_address text DEFAULT NULL,
  p_office_phone text DEFAULT NULL,
  p_practice_areas text[] DEFAULT '{}'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  INSERT INTO public.firm_profiles
    (name, primary_court, office_address, office_phone, practice_areas)
  VALUES
    (p_name, p_primary_court, p_office_address, p_office_phone, p_practice_areas)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_firm(text, text, text, text, text[]) TO authenticated;

-- 6) Disable the placeholder weekly backup cron until BACKUP_CRON_SECRET
--    and the Render URL are configured. Re-enable it later with a real secret.
DO $$
BEGIN
  IF to_regclass('cron.job') IS NOT NULL THEN
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'casediary-weekly-backup') THEN
      PERFORM cron.unschedule('casediary-weekly-backup');
    END IF;
  END IF;
END $$;

-- 7) Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
