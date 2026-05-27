-- Step 13: AI Legal Assistant

CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES public.firm_profiles(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT,
  mode TEXT NOT NULL CHECK (mode IN ('qa','drafting','case_analysis','doc_summary','general')),
  context_case_id UUID REFERENCES public.cases(id) ON DELETE SET NULL,
  context_client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  messages JSONB NOT NULL DEFAULT '[]',
  total_tokens INTEGER DEFAULT 0,
  is_starred BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ai_conv_user_idx ON public.ai_conversations(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS ai_conv_firm_idx ON public.ai_conversations(firm_id);

CREATE TABLE IF NOT EXISTS public.ai_drafts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES public.firm_profiles(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  conversation_id UUID REFERENCES public.ai_conversations(id) ON DELETE SET NULL,
  draft_type TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  case_id UUID REFERENCES public.cases(id) ON DELETE SET NULL,
  client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft','approved','used')),
  saved_as_document_id UUID REFERENCES public.client_documents(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ai_drafts_firm_idx ON public.ai_drafts(firm_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_conversations TO authenticated;
GRANT ALL ON public.ai_conversations TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_drafts TO authenticated;
GRANT ALL ON public.ai_drafts TO service_role;

ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_drafts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own conversations" ON public.ai_conversations;
CREATE POLICY "Users manage own conversations" ON public.ai_conversations
  FOR ALL USING (firm_id = get_user_firm_id() AND user_id = auth.uid())
  WITH CHECK (firm_id = get_user_firm_id() AND user_id = auth.uid());

DROP POLICY IF EXISTS "Firm members manage ai drafts" ON public.ai_drafts;
CREATE POLICY "Firm members manage ai drafts" ON public.ai_drafts
  FOR ALL USING (firm_id = get_user_firm_id())
  WITH CHECK (firm_id = get_user_firm_id());