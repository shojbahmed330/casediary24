-- Step 8: Public share viewer RPC + storage public URL helper
-- Run in Supabase SQL Editor.

CREATE OR REPLACE FUNCTION public.get_shared_document(p_token TEXT)
RETURNS TABLE (
  id UUID,
  file_name TEXT,
  file_path TEXT,
  file_type TEXT,
  file_size BIGINT,
  description TEXT,
  category TEXT,
  share_expires_at TIMESTAMPTZ,
  firm_name TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT d.id, d.file_name, d.file_path, d.file_type, d.file_size,
         d.description, d.category, d.share_expires_at, f.name
  FROM public.client_documents d
  LEFT JOIN public.firm_profiles f ON f.id = d.firm_id
  WHERE d.share_token = p_token
    AND d.is_shared = true
    AND (d.share_expires_at IS NULL OR d.share_expires_at > NOW());
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_shared_document(TEXT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_shared_document_url(p_token TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_path TEXT;
BEGIN
  SELECT file_path INTO v_path FROM public.client_documents
  WHERE share_token = p_token AND is_shared = true
    AND (share_expires_at IS NULL OR share_expires_at > NOW());
  IF v_path IS NULL THEN RETURN NULL; END IF;
  -- Increment access count
  UPDATE public.client_documents SET access_count = COALESCE(access_count,0)+1,
    last_accessed_at = NOW() WHERE share_token = p_token;
  RETURN v_path;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_shared_document_url(TEXT) TO anon, authenticated;