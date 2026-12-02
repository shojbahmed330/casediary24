-- ============================================================
-- Step 40: public invoice RPC
-- The public /invoice/:token page is anonymous, but clients,
-- firm_profiles and billing_settings are protected by RLS.
-- Return only the invoice that matches the share token, plus
-- the header data the page needs.
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_public_invoice(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inv public.invoices;
  v_client jsonb;
  v_case jsonb;
  v_firm jsonb;
  v_settings jsonb;
  v_items jsonb;
BEGIN
  SELECT * INTO v_inv
  FROM public.invoices
  WHERE share_token = p_token
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT to_jsonb(c) INTO v_client
  FROM (
    SELECT id, full_name, phone, email, address
    FROM public.clients
    WHERE id = v_inv.client_id
  ) c;

  SELECT to_jsonb(cs) INTO v_case
  FROM (
    SELECT id, case_title, case_number
    FROM public.cases
    WHERE id = v_inv.case_id
  ) cs;

  SELECT jsonb_build_object(
    'name', f.name,
    'address', f.office_address,
    'phone', f.office_phone
  ) INTO v_firm
  FROM public.firm_profiles f
  WHERE f.id = v_inv.firm_id;

  SELECT to_jsonb(bs) INTO v_settings
  FROM public.billing_settings bs
  WHERE bs.firm_id = v_inv.firm_id;

  SELECT COALESCE(jsonb_agg(to_jsonb(ii) ORDER BY ii.sort_order), '[]'::jsonb)
  INTO v_items
  FROM public.invoice_items ii
  WHERE ii.invoice_id = v_inv.id;

  RETURN jsonb_build_object(
    'invoice', to_jsonb(v_inv) || jsonb_build_object('client', v_client, 'case', v_case),
    'items', v_items,
    'settings', v_settings,
    'firm', v_firm
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_invoice(text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
