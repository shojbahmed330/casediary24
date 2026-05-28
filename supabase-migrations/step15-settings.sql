-- ============================================================
-- Step 15: Settings, Subscription, Usage
-- Run this in Supabase SQL Editor.
-- ============================================================

-- Add missing firm_profiles columns for the firm-settings UI
ALTER TABLE firm_profiles
  ADD COLUMN IF NOT EXISTS logo_url TEXT,
  ADD COLUMN IF NOT EXISTS office_email TEXT,
  ADD COLUMN IF NOT EXISTS district TEXT,
  ADD COLUMN IF NOT EXISTS bar_association TEXT,
  ADD COLUMN IF NOT EXISTS website TEXT;

-- ============================================================
-- firm_settings
-- ============================================================
CREATE TABLE IF NOT EXISTS public.firm_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE UNIQUE NOT NULL,
  sms_provider TEXT CHECK (sms_provider IN ('ssl_wireless','twilio','custom')),
  sms_api_key TEXT,
  sms_sender_id TEXT,
  sms_account_sid TEXT,
  sms_from_number TEXT,
  sms_custom_url TEXT,
  sms_custom_template JSONB,
  sms_enabled BOOLEAN DEFAULT false,
  sms_court_template TEXT,
  sms_client_template TEXT,
  sms_invoice_template TEXT,
  auto_reminder_enabled BOOLEAN DEFAULT true,
  reminder_days_before INTEGER[] DEFAULT '{7,3,1}',
  reminder_morning_time TIME DEFAULT '07:30',
  invoice_auto_number BOOLEAN DEFAULT true,
  invoice_due_days INTEGER DEFAULT 30,
  vat_percent DECIMAL(5,2) DEFAULT 0,
  portal_brand_color TEXT DEFAULT '#1B3A6B',
  portal_custom_message TEXT,
  portal_otp_expiry_minutes INTEGER DEFAULT 10,
  portal_session_days INTEGER DEFAULT 30,
  portal_allow_uploads BOOLEAN DEFAULT true,
  portal_allow_downloads BOOLEAN DEFAULT true,
  portal_show_invoices BOOLEAN DEFAULT true,
  portal_allow_messages BOOLEAN DEFAULT true,
  case_number_format TEXT DEFAULT 'YEAR/SEQ',
  case_number_prefix TEXT,
  case_number_counter INTEGER DEFAULT 1,
  auto_case_numbering BOOLEAN DEFAULT true,
  default_case_priority TEXT DEFAULT 'normal',
  default_fee_type TEXT DEFAULT 'flat',
  data_retention_months INTEGER DEFAULT 60,
  theme TEXT DEFAULT 'light' CHECK (theme IN ('light','dark','system')),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.firm_settings TO authenticated;
GRANT ALL ON public.firm_settings TO service_role;

ALTER TABLE public.firm_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Firm members view settings" ON public.firm_settings;
CREATE POLICY "Firm members view settings"
  ON public.firm_settings FOR SELECT
  USING (firm_id = get_user_firm_id());

DROP POLICY IF EXISTS "Owner manages firm settings" ON public.firm_settings;
CREATE POLICY "Owner manages firm settings"
  ON public.firm_settings FOR ALL
  USING (firm_id = get_user_firm_id() AND get_user_role() IN ('owner','senior_lawyer'))
  WITH CHECK (firm_id = get_user_firm_id() AND get_user_role() IN ('owner','senior_lawyer'));

-- ============================================================
-- subscriptions
-- ============================================================
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE UNIQUE NOT NULL,
  plan TEXT DEFAULT 'trial' CHECK (plan IN ('trial','solo','team','enterprise')),
  status TEXT DEFAULT 'active' CHECK (status IN ('active','cancelled','expired','past_due')),
  current_period_start DATE,
  current_period_end DATE,
  trial_end DATE DEFAULT (CURRENT_DATE + 30),
  max_users INTEGER DEFAULT 1,
  max_cases INTEGER DEFAULT 50,
  max_storage_gb INTEGER DEFAULT 5,
  max_ai_messages_per_month INTEGER DEFAULT 100,
  billing_email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Firm members view subscription" ON public.subscriptions;
CREATE POLICY "Firm members view subscription"
  ON public.subscriptions FOR SELECT
  USING (firm_id = get_user_firm_id());

-- ============================================================
-- Auto-create on firm creation
-- ============================================================
CREATE OR REPLACE FUNCTION public.auto_create_firm_settings()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.firm_settings (firm_id) VALUES (NEW.id) ON CONFLICT (firm_id) DO NOTHING;
  INSERT INTO public.subscriptions (firm_id) VALUES (NEW.id) ON CONFLICT (firm_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS firm_created_setup ON firm_profiles;
CREATE TRIGGER firm_created_setup
  AFTER INSERT ON firm_profiles
  FOR EACH ROW EXECUTE FUNCTION public.auto_create_firm_settings();

-- Backfill rows for existing firms
INSERT INTO public.firm_settings (firm_id)
  SELECT id FROM firm_profiles ON CONFLICT (firm_id) DO NOTHING;
INSERT INTO public.subscriptions (firm_id)
  SELECT id FROM firm_profiles ON CONFLICT (firm_id) DO NOTHING;

-- ============================================================
-- Usage stats RPC
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_firm_usage(p_firm_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN jsonb_build_object(
    'total_users', (
      SELECT COUNT(*) FROM user_profiles
      WHERE firm_id = p_firm_id AND COALESCE(is_active, true) = true
    ),
    'total_cases', (
      SELECT COUNT(*) FROM cases
      WHERE firm_id = p_firm_id AND COALESCE(is_archived, false) = false
    ),
    'total_clients', (
      SELECT COUNT(*) FROM clients
      WHERE firm_id = p_firm_id AND COALESCE(status,'active') = 'active'
    ),
    'storage_used_bytes', (
      SELECT COALESCE(SUM(file_size_bytes),0) FROM client_documents
      WHERE firm_id = p_firm_id AND COALESCE(is_deleted, false) = false
    ),
    'voice_notes_count', (
      SELECT COUNT(*) FROM voice_notes WHERE firm_id = p_firm_id
    ),
    'ai_messages_this_month', (
      SELECT COUNT(*) FROM ai_conversations
      WHERE firm_id = p_firm_id
        AND DATE_TRUNC('month',created_at) = DATE_TRUNC('month', CURRENT_DATE)
    ),
    'trial_days_left', (
      SELECT GREATEST(trial_end - CURRENT_DATE, 0)
      FROM subscriptions WHERE firm_id = p_firm_id
    )
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_firm_usage(UUID) TO authenticated;

-- ============================================================
-- Storage bucket for firm logos (public, used by invoices/portal)
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
  VALUES ('firm-assets', 'firm-assets', true)
  ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read firm-assets" ON storage.objects;
CREATE POLICY "Public read firm-assets" ON storage.objects FOR SELECT
  USING (bucket_id = 'firm-assets');

DROP POLICY IF EXISTS "Firm owner manages firm-assets" ON storage.objects;
CREATE POLICY "Firm owner manages firm-assets" ON storage.objects FOR ALL
  USING (
    bucket_id = 'firm-assets'
    AND (storage.foldername(name))[1] = get_user_firm_id()::TEXT
    AND get_user_role() IN ('owner','senior_lawyer')
  )
  WITH CHECK (
    bucket_id = 'firm-assets'
    AND (storage.foldername(name))[1] = get_user_firm_id()::TEXT
    AND get_user_role() IN ('owner','senior_lawyer')
  );

-- ============================================================
-- Regenerate invite code RPC
-- ============================================================
CREATE OR REPLACE FUNCTION public.regenerate_firm_invite_code()
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_firm UUID := get_user_firm_id();
  v_role TEXT := get_user_role();
  v_code TEXT;
BEGIN
  IF v_firm IS NULL OR v_role NOT IN ('owner','senior_lawyer') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  v_code := UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT,'-','') FROM 1 FOR 6));
  UPDATE firm_profiles SET invite_code = v_code, updated_at = NOW()
    WHERE id = v_firm;
  RETURN v_code;
END;
$$;

GRANT EXECUTE ON FUNCTION public.regenerate_firm_invite_code() TO authenticated;

-- ============================================================
-- Delete firm data RPC (cascades by FK, but we own the entry point)
-- ============================================================
CREATE OR REPLACE FUNCTION public.delete_firm_data(p_firm_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_role TEXT := get_user_role();
BEGIN
  IF p_firm_id IS DISTINCT FROM get_user_firm_id() OR v_role <> 'owner' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  -- Wipe firm-owned rows. Most tables cascade from firm_profiles delete,
  -- but we leave the firm row itself alive so the owner can re-bootstrap.
  DELETE FROM client_documents WHERE firm_id = p_firm_id;
  DELETE FROM voice_notes WHERE firm_id = p_firm_id;
  DELETE FROM payments WHERE firm_id = p_firm_id;
  DELETE FROM invoices WHERE firm_id = p_firm_id;
  DELETE FROM court_dates WHERE firm_id = p_firm_id;
  DELETE FROM tasks WHERE firm_id = p_firm_id;
  DELETE FROM cases WHERE firm_id = p_firm_id;
  DELETE FROM clients WHERE firm_id = p_firm_id;
  DELETE FROM ai_conversations WHERE firm_id = p_firm_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.delete_firm_data(UUID) TO authenticated;