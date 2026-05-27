-- Step 12 — Client Portal: OTP auth, sessions, messaging

CREATE TABLE IF NOT EXISTS client_portal_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  session_token TEXT UNIQUE DEFAULT ENCODE(gen_random_bytes(32), 'hex'),
  device_info TEXT,
  ip_address TEXT,
  is_active BOOLEAN DEFAULT true,
  expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '30 days',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_used_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portal_otp_codes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  phone TEXT NOT NULL,
  otp_code TEXT NOT NULL,
  attempts INTEGER DEFAULT 0,
  is_used BOOLEAN DEFAULT false,
  expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '10 minutes',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS client_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  case_id UUID REFERENCES cases(id) ON DELETE SET NULL,
  sender TEXT NOT NULL CHECK (sender IN ('client','lawyer')),
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE client_portal_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_otp_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "System manages portal sessions" ON client_portal_sessions;
CREATE POLICY "System manages portal sessions" ON client_portal_sessions FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "System manages otp codes" ON portal_otp_codes;
CREATE POLICY "System manages otp codes" ON portal_otp_codes FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Firm views client messages" ON client_messages;
CREATE POLICY "Firm views client messages" ON client_messages FOR SELECT USING (firm_id = get_user_firm_id());

DROP POLICY IF EXISTS "Firm manages client messages" ON client_messages;
CREATE POLICY "Firm manages client messages" ON client_messages FOR ALL USING (firm_id = get_user_firm_id());

-- Generate OTP
CREATE OR REPLACE FUNCTION generate_portal_otp(p_phone TEXT)
RETURNS JSONB AS $$
DECLARE
  client_record clients%ROWTYPE;
  v_otp TEXT;
BEGIN
  SELECT * INTO client_record FROM clients
   WHERE portal_phone = p_phone AND portal_enabled = true LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'client_not_found');
  END IF;
  UPDATE portal_otp_codes SET is_used = true
   WHERE client_id = client_record.id AND is_used = false;
  v_otp := LPAD((FLOOR(RANDOM() * 900000) + 100000)::TEXT, 6, '0');
  INSERT INTO portal_otp_codes (client_id, phone, otp_code)
   VALUES (client_record.id, p_phone, v_otp);
  RETURN jsonb_build_object(
    'success', true,
    'client_id', client_record.id,
    'client_name', client_record.full_name,
    'otp_code', v_otp
  );
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

-- Verify OTP
CREATE OR REPLACE FUNCTION verify_portal_otp(
  p_phone TEXT, p_otp TEXT, p_device_info TEXT DEFAULT NULL
) RETURNS JSONB AS $$
DECLARE
  otp_record portal_otp_codes%ROWTYPE;
  client_record clients%ROWTYPE;
  v_token TEXT;
BEGIN
  SELECT * INTO otp_record FROM portal_otp_codes
   WHERE phone = p_phone AND is_used = false AND expires_at > NOW()
   ORDER BY created_at DESC LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'otp_expired');
  END IF;
  UPDATE portal_otp_codes SET attempts = attempts + 1 WHERE id = otp_record.id;
  IF otp_record.attempts >= 5 THEN
    UPDATE portal_otp_codes SET is_used = true WHERE id = otp_record.id;
    RETURN jsonb_build_object('success', false, 'error', 'too_many_attempts');
  END IF;
  IF otp_record.otp_code != p_otp THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_otp',
      'attempts_left', 5 - otp_record.attempts - 1);
  END IF;
  UPDATE portal_otp_codes SET is_used = true WHERE id = otp_record.id;
  SELECT * INTO client_record FROM clients WHERE id = otp_record.client_id;
  INSERT INTO client_portal_sessions (client_id, firm_id, device_info)
   VALUES (client_record.id, client_record.firm_id, p_device_info)
   RETURNING session_token INTO v_token;
  UPDATE clients SET portal_last_login = NOW() WHERE id = client_record.id;
  RETURN jsonb_build_object(
    'success', true,
    'session_token', v_token,
    'client_id', client_record.id,
    'client_name', client_record.full_name,
    'firm_id', client_record.firm_id
  );
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

-- Validate session
CREATE OR REPLACE FUNCTION validate_portal_session(p_session_token TEXT)
RETURNS JSONB AS $$
DECLARE
  session_record client_portal_sessions%ROWTYPE;
  client_record clients%ROWTYPE;
  firm_record firm_profiles%ROWTYPE;
BEGIN
  SELECT * INTO session_record FROM client_portal_sessions
   WHERE session_token = p_session_token AND is_active = true AND expires_at > NOW();
  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'error', 'session_expired');
  END IF;
  UPDATE client_portal_sessions SET last_used_at = NOW() WHERE id = session_record.id;
  SELECT * INTO client_record FROM clients WHERE id = session_record.client_id;
  SELECT * INTO firm_record FROM firm_profiles WHERE id = session_record.firm_id;
  RETURN jsonb_build_object(
    'valid', true,
    'client_id', client_record.id,
    'client_name', client_record.full_name,
    'firm_id', client_record.firm_id,
    'firm_name', firm_record.name,
    'assigned_lawyer_id', client_record.assigned_lawyer_id
  );
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

-- Resolve invite token to firm + phone for welcome screen
CREATE OR REPLACE FUNCTION resolve_portal_invite(p_token TEXT)
RETURNS JSONB AS $$
DECLARE c clients%ROWTYPE; f firm_profiles%ROWTYPE; l user_profiles%ROWTYPE;
BEGIN
  SELECT * INTO c FROM clients WHERE portal_invite_token = p_token LIMIT 1;
  IF NOT FOUND THEN RETURN jsonb_build_object('valid', false); END IF;
  SELECT * INTO f FROM firm_profiles WHERE id = c.firm_id;
  SELECT * INTO l FROM user_profiles WHERE id = c.assigned_lawyer_id;
  RETURN jsonb_build_object(
    'valid', true,
    'firm_name', f.name,
    'lawyer_name', COALESCE(l.full_name, ''),
    'phone', c.portal_phone,
    'client_name', c.full_name
  );
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION generate_portal_otp(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION verify_portal_otp(TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION validate_portal_session(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION resolve_portal_invite(TEXT) TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON client_portal_sessions TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON portal_otp_codes TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON client_messages TO anon, authenticated;
GRANT ALL ON client_portal_sessions TO service_role;
GRANT ALL ON portal_otp_codes TO service_role;
GRANT ALL ON client_messages TO service_role;

-- Allow client messages to be inserted from portal (anon) — RLS validated at app via session_token
DROP POLICY IF EXISTS "Anon insert client messages" ON client_messages;
CREATE POLICY "Anon insert client messages" ON client_messages
  FOR INSERT TO anon, authenticated WITH CHECK (sender = 'client');

DROP POLICY IF EXISTS "Anon read own client messages" ON client_messages;
CREATE POLICY "Anon read own client messages" ON client_messages
  FOR SELECT TO anon WITH CHECK (true);