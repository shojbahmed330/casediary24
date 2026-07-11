-- ============================================================
-- Step 33: WhatsApp delivery log
-- Records every send attempt (Cloud API or wa.me deep-link) so
-- lawyers can audit what was sent and whether it succeeded.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.whatsapp_messages (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id       UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  sender_id     UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  recipient_phone TEXT NOT NULL,
  body          TEXT,
  channel       TEXT NOT NULL CHECK (channel IN ('business_api','wa_me')),
  status        TEXT NOT NULL CHECK (status IN ('sent','failed','opened')),
  provider_msg_id TEXT,
  error         TEXT,
  entity_type   TEXT,
  entity_id     UUID,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS whatsapp_messages_firm_idx
  ON public.whatsapp_messages (firm_id, created_at DESC);

GRANT SELECT, INSERT ON public.whatsapp_messages TO authenticated;
GRANT ALL ON public.whatsapp_messages TO service_role;

ALTER TABLE public.whatsapp_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Firm members view whatsapp log" ON public.whatsapp_messages;
CREATE POLICY "Firm members view whatsapp log"
  ON public.whatsapp_messages FOR SELECT
  USING (firm_id = get_user_firm_id());

DROP POLICY IF EXISTS "Firm members insert whatsapp log" ON public.whatsapp_messages;
CREATE POLICY "Firm members insert whatsapp log"
  ON public.whatsapp_messages FOR INSERT
  WITH CHECK (firm_id = get_user_firm_id() AND sender_id = auth.uid());