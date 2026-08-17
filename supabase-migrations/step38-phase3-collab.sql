-- =========================================================
-- Step 38 — Phase 3: RBAC overrides, reminder dispatch log,
--           and calendar feed (Google/Outlook subscribe URL)
-- Paste this whole file into the Supabase SQL editor and run.
-- =========================================================

-- ---------------------------------------------------------
-- 1) RBAC: per-member permission overrides
-- ---------------------------------------------------------
ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS permission_overrides JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Firm owners may update permission overrides / role / active flag of
-- members inside their own firm (base policy only allows self-update).
CREATE OR REPLACE FUNCTION public.is_firm_owner(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE id = _user_id AND role IN ('owner','senior_lawyer')
  )
$$;
GRANT EXECUTE ON FUNCTION public.is_firm_owner(UUID) TO authenticated;

DROP POLICY IF EXISTS up_update_owner ON public.user_profiles;
CREATE POLICY up_update_owner ON public.user_profiles
  FOR UPDATE TO authenticated
  USING (firm_id = public.current_firm_id() AND public.is_firm_owner(auth.uid()))
  WITH CHECK (firm_id = public.current_firm_id() AND public.is_firm_owner(auth.uid()));

-- ---------------------------------------------------------
-- 2) Reminder settings + dispatch log (SMS / Push / in-app)
-- ---------------------------------------------------------
ALTER TABLE public.firm_settings
  ADD COLUMN IF NOT EXISTS push_reminders_enabled BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS client_sms_reminders_enabled BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS calendar_feed_token UUID DEFAULT gen_random_uuid();

UPDATE public.firm_settings
   SET calendar_feed_token = gen_random_uuid()
 WHERE calendar_feed_token IS NULL;

CREATE TABLE IF NOT EXISTS public.reminder_dispatch_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES public.firm_profiles(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('hearing','task','invoice')),
  entity_id UUID NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('sms','push','inapp','whatsapp')),
  offset_days INTEGER NOT NULL DEFAULT 0,
  target TEXT,
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent','failed')),
  error TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (entity_type, entity_id, channel, offset_days)
);

CREATE INDEX IF NOT EXISTS idx_reminder_dispatch_firm
  ON public.reminder_dispatch_log(firm_id, sent_at DESC);

GRANT SELECT, INSERT, DELETE ON public.reminder_dispatch_log TO authenticated;
GRANT ALL ON public.reminder_dispatch_log TO service_role;

ALTER TABLE public.reminder_dispatch_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS rdl_all ON public.reminder_dispatch_log;
CREATE POLICY rdl_all ON public.reminder_dispatch_log
  FOR ALL TO authenticated
  USING (firm_id = public.current_firm_id())
  WITH CHECK (firm_id = public.current_firm_id());

-- ---------------------------------------------------------
-- 3) Calendar feed — token based, read-only, no auth
-- ---------------------------------------------------------
CREATE OR REPLACE FUNCTION public.calendar_feed(p_token UUID)
RETURNS TABLE (
  id UUID,
  hearing_date DATE,
  hearing_time TIME,
  court_name TEXT,
  case_title TEXT,
  case_number TEXT,
  status TEXT,
  firm_name TEXT
)
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT cd.id,
         cd.hearing_date,
         cd.hearing_time,
         cd.court_name,
         c.case_title,
         c.case_number,
         cd.status,
         fp.name
    FROM public.firm_settings fs
    JOIN public.court_dates cd ON cd.firm_id = fs.firm_id
    LEFT JOIN public.cases c ON c.id = cd.case_id
    LEFT JOIN public.firm_profiles fp ON fp.id = fs.firm_id
   WHERE fs.calendar_feed_token = p_token
     AND cd.status <> 'cancelled'
     AND cd.hearing_date >= (CURRENT_DATE - INTERVAL '120 days')
   ORDER BY cd.hearing_date
   LIMIT 1000
$$;

REVOKE ALL ON FUNCTION public.calendar_feed(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.calendar_feed(UUID) TO anon, authenticated, service_role;

-- Rotate the feed token (invalidates old subscriptions)
CREATE OR REPLACE FUNCTION public.rotate_calendar_feed_token()
RETURNS UUID
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public
AS $$
DECLARE new_token UUID := gen_random_uuid();
        fid UUID := public.current_firm_id();
BEGIN
  IF fid IS NULL THEN RAISE EXCEPTION 'no firm'; END IF;
  INSERT INTO public.firm_settings (firm_id, calendar_feed_token)
  VALUES (fid, new_token)
  ON CONFLICT (firm_id) DO UPDATE SET calendar_feed_token = new_token;
  RETURN new_token;
END;
$$;
GRANT EXECUTE ON FUNCTION public.rotate_calendar_feed_token() TO authenticated;
