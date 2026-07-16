-- Step 35: MFA recovery codes (self-service unlock when authenticator lost)

CREATE TABLE IF NOT EXISTS public.user_mfa_recovery_codes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  code_hash TEXT NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_mfa_recovery_user ON public.user_mfa_recovery_codes(user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_mfa_recovery_codes TO authenticated;
GRANT ALL ON public.user_mfa_recovery_codes TO service_role;

ALTER TABLE public.user_mfa_recovery_codes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own recovery codes" ON public.user_mfa_recovery_codes;
CREATE POLICY "Users manage own recovery codes" ON public.user_mfa_recovery_codes
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Replace all recovery codes for the current user with the provided hashed set.
CREATE OR REPLACE FUNCTION public.replace_mfa_recovery_codes(p_hashes TEXT[])
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  h TEXT;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  DELETE FROM public.user_mfa_recovery_codes WHERE user_id = uid;
  IF p_hashes IS NULL THEN RETURN; END IF;
  FOREACH h IN ARRAY p_hashes LOOP
    INSERT INTO public.user_mfa_recovery_codes (user_id, code_hash) VALUES (uid, h);
  END LOOP;
END;
$$;

-- Consume one recovery code. Returns true if matched & marked used.
CREATE OR REPLACE FUNCTION public.consume_mfa_recovery_code(p_hash TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  rid UUID;
BEGIN
  IF uid IS NULL THEN RETURN false; END IF;
  SELECT id INTO rid FROM public.user_mfa_recovery_codes
    WHERE user_id = uid AND code_hash = p_hash AND used_at IS NULL LIMIT 1;
  IF rid IS NULL THEN RETURN false; END IF;
  UPDATE public.user_mfa_recovery_codes SET used_at = NOW() WHERE id = rid;
  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.replace_mfa_recovery_codes(TEXT[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.consume_mfa_recovery_code(TEXT) TO authenticated;
