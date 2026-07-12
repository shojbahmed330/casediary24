-- ============================================================
-- Step 34: Scheduled automatic backups (pg_cron + pg_net)
-- Run in Supabase SQL Editor as service_role (SQL Editor).
--
-- Before running:
--   1. Add secret BACKUP_CRON_SECRET (long random string) via Lovable → Secrets.
--   2. Set the same value in Supabase Vault as `backup_cron_secret` (below).
--   3. Confirm your published URL — default here: https://casediary.lovable.app
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- ---------- Backup metadata table ----------
CREATE TABLE IF NOT EXISTS public.firm_backups (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  storage_path TEXT NOT NULL,
  size_bytes BIGINT DEFAULT 0,
  row_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'success' CHECK (status IN ('success','failed','running')),
  error TEXT,
  trigger TEXT DEFAULT 'cron' CHECK (trigger IN ('cron','manual')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_firm_backups_firm ON firm_backups(firm_id, created_at DESC);

GRANT SELECT ON public.firm_backups TO authenticated;
GRANT ALL ON public.firm_backups TO service_role;

ALTER TABLE public.firm_backups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Firm members view backups" ON public.firm_backups;
CREATE POLICY "Firm members view backups"
  ON public.firm_backups FOR SELECT
  USING (firm_id = get_user_firm_id());

-- ---------- Storage bucket ----------
INSERT INTO storage.buckets (id, name, public)
  VALUES ('firm-backups', 'firm-backups', false)
  ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Firm owner reads backups" ON storage.objects;
CREATE POLICY "Firm owner reads backups" ON storage.objects FOR SELECT
  USING (
    bucket_id = 'firm-backups'
    AND (storage.foldername(name))[1] = get_user_firm_id()::TEXT
    AND get_user_role() IN ('owner','senior_lawyer')
  );

-- Service role manages the bucket implicitly; no INSERT/UPDATE/DELETE policies
-- needed since edge / server route uses service_role which bypasses RLS.

-- ---------- Store the shared cron secret in Vault ----------
-- Vault stores encrypted secrets that pg_cron jobs can read.
-- REPLACE 'CHANGE_ME_BACKUP_SECRET' with the same value stored in Lovable Secrets as BACKUP_CRON_SECRET.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM vault.secrets WHERE name = 'backup_cron_secret') THEN
    PERFORM vault.create_secret('CHANGE_ME_BACKUP_SECRET', 'backup_cron_secret');
  END IF;
END $$;

-- ---------- Cron job: weekly (Sunday 03:00 UTC = 09:00 Dhaka) ----------
-- Un-schedule any prior version, then re-add.
SELECT cron.unschedule('casediary-weekly-backup') WHERE EXISTS (
  SELECT 1 FROM cron.job WHERE jobname = 'casediary-weekly-backup'
);

SELECT cron.schedule(
  'casediary-weekly-backup',
  '0 3 * * 0',
  $CRON$
  SELECT net.http_post(
    url := 'https://casediary.lovable.app/api/public/run-backup',
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'x-cron-secret', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'backup_cron_secret')
    ),
    body := '{"trigger":"cron"}'::jsonb,
    timeout_milliseconds := 120000
  );
  $CRON$
);

-- ---------- Retention: keep 8 most recent backups per firm ----------
CREATE OR REPLACE FUNCTION public.prune_firm_backups()
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_deleted INTEGER := 0;
BEGIN
  WITH ranked AS (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY firm_id ORDER BY created_at DESC) rn
    FROM firm_backups WHERE status = 'success'
  )
  DELETE FROM firm_backups WHERE id IN (SELECT id FROM ranked WHERE rn > 8);
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

GRANT EXECUTE ON FUNCTION public.prune_firm_backups() TO service_role;

-- ---------- List helper for the UI ----------
-- Returns metadata + a short-lived signed URL is generated client-side via storage.createSignedUrl.
