-- Step 36: Polish manual payment verification
--   * Receipt upload column + storage bucket
--   * RPC: submit_payment_request now accepts a receipt URL
--   * RPC: sa_approve_payment (verifies + activates subscription)
--   * RPC: sa_list_pending_payments (super admin queue)
--   * View my_payment_requests already covered by RLS on payment_transactions.

-- 1) receipt_url column ------------------------------------------------
ALTER TABLE public.payment_transactions
  ADD COLUMN IF NOT EXISTS receipt_url TEXT;

-- 2) Storage bucket (private) ------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('payment-receipts', 'payment-receipts', false)
ON CONFLICT (id) DO NOTHING;

-- Path shape: <firm_id>/<user_id>/<timestamp>_<name>
DROP POLICY IF EXISTS "firm_upload_own_receipts" ON storage.objects;
CREATE POLICY "firm_upload_own_receipts"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'payment-receipts'
    AND (storage.foldername(name))[1] IN (
      SELECT firm_id::text FROM public.user_profiles WHERE id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "firm_read_own_receipts" ON storage.objects;
CREATE POLICY "firm_read_own_receipts"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'payment-receipts'
    AND (
      (storage.foldername(name))[1] IN (
        SELECT firm_id::text FROM public.user_profiles WHERE id = auth.uid()
      )
      OR public.is_super_admin(auth.uid())
    )
  );

DROP POLICY IF EXISTS "firm_delete_own_receipts" ON storage.objects;
CREATE POLICY "firm_delete_own_receipts"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'payment-receipts'
    AND (storage.foldername(name))[1] IN (
      SELECT firm_id::text FROM public.user_profiles WHERE id = auth.uid()
    )
  );

-- 3) Replace submit_payment_request to accept receipt_url --------------
DROP FUNCTION IF EXISTS public.submit_payment_request(text, text, payment_method_t, text, text, text, text);
CREATE OR REPLACE FUNCTION public.submit_payment_request(
  p_plan text,
  p_cycle text,
  p_method payment_method_t,
  p_transaction_id text,
  p_sender_number text DEFAULT NULL,
  p_crypto_wallet text DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_receipt_url text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_firm uuid;
  v_amount numeric(12,2);
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF p_cycle NOT IN ('monthly','yearly') THEN RAISE EXCEPTION 'Invalid billing cycle'; END IF;
  IF COALESCE(TRIM(p_transaction_id),'') = '' THEN RAISE EXCEPTION 'Transaction ID required'; END IF;

  SELECT firm_id INTO v_firm FROM public.user_profiles WHERE id = v_uid;
  IF v_firm IS NULL THEN RAISE EXCEPTION 'No firm for user'; END IF;

  SELECT CASE WHEN p_cycle = 'yearly' THEN price_yearly_bdt ELSE price_monthly_bdt END
    INTO v_amount FROM public.plans WHERE key = p_plan AND active = true;
  IF v_amount IS NULL THEN RAISE EXCEPTION 'Plan not found or inactive'; END IF;

  INSERT INTO public.payment_transactions
    (firm_id, user_id, plan, billing_cycle, amount_bdt, method,
     sender_number, transaction_id, crypto_wallet, notes, receipt_url)
  VALUES
    (v_firm, v_uid, p_plan, p_cycle, v_amount, p_method,
     NULLIF(TRIM(p_sender_number),''), TRIM(p_transaction_id),
     NULLIF(TRIM(p_crypto_wallet),''), NULLIF(TRIM(p_notes),''),
     NULLIF(TRIM(p_receipt_url),''))
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;

GRANT EXECUTE ON FUNCTION public.submit_payment_request(text, text, payment_method_t, text, text, text, text, text) TO authenticated;

-- 4) sa_approve_payment: verify + assign plan atomically --------------
CREATE OR REPLACE FUNCTION public.sa_approve_payment(p_payment_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_row public.payment_transactions%ROWTYPE;
  v_months int;
BEGIN
  IF NOT public.is_super_admin(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  SELECT * INTO v_row FROM public.payment_transactions WHERE id = p_payment_id FOR UPDATE;
  IF v_row.id IS NULL THEN RAISE EXCEPTION 'payment not found'; END IF;
  IF v_row.status = 'verified' THEN RETURN; END IF;

  v_months := CASE WHEN v_row.billing_cycle = 'yearly' THEN 12 ELSE 1 END;

  UPDATE public.payment_transactions
    SET status = 'verified', verified_by = auth.uid(), verified_at = now(),
        rejection_reason = NULL
    WHERE id = p_payment_id;

  -- Activate/extend subscription with the paid plan.
  PERFORM public.sa_assign_plan(v_row.firm_id, v_row.plan, v_months);
  PERFORM public.sa_log('payment.approved', 'payment', p_payment_id::text,
    jsonb_build_object('plan', v_row.plan, 'cycle', v_row.billing_cycle, 'amount', v_row.amount_bdt));
END $$;
GRANT EXECUTE ON FUNCTION public.sa_approve_payment(uuid) TO authenticated;

-- 5) sa_list_pending_payments: queue with firm name + receipt URL -----
CREATE OR REPLACE FUNCTION public.sa_list_pending_payments(p_status text DEFAULT 'pending')
RETURNS TABLE (
  id uuid, firm_id uuid, firm_name text, user_id uuid, user_email text,
  plan text, billing_cycle text, amount_bdt numeric,
  method text, sender_number text, transaction_id text, crypto_wallet text,
  notes text, receipt_url text, status text,
  rejection_reason text, created_at timestamptz, verified_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_super_admin(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  RETURN QUERY
    SELECT p.id, p.firm_id, f.name, p.user_id, u.email,
           p.plan, p.billing_cycle, p.amount_bdt,
           p.method::text, p.sender_number, p.transaction_id, p.crypto_wallet,
           p.notes, p.receipt_url, p.status::text,
           p.rejection_reason, p.created_at, p.verified_at
      FROM public.payment_transactions p
      LEFT JOIN public.firm_profiles f ON f.id = p.firm_id
      LEFT JOIN auth.users u ON u.id = p.user_id
      WHERE (p_status IS NULL OR p_status = 'all' OR p.status::text = p_status)
      ORDER BY p.created_at DESC
      LIMIT 500;
END $$;
GRANT EXECUTE ON FUNCTION public.sa_list_pending_payments(text) TO authenticated;

-- 6) Signed URL helper for super admin viewing receipts ---------------
CREATE OR REPLACE FUNCTION public.sa_receipt_signed_url(p_path text, p_expires int DEFAULT 3600)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, storage AS $$
DECLARE v_url text;
BEGIN
  IF NOT public.is_super_admin(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  -- storage.sign uses internal secret; wrap since anon lacks execute otherwise.
  SELECT storage.sign(p_path, p_expires, 'payment-receipts') INTO v_url;
  RETURN v_url;
EXCEPTION WHEN undefined_function THEN
  RETURN NULL; -- older storage versions lack sign(); fall back to createSignedUrl client-side.
END $$;
GRANT EXECUTE ON FUNCTION public.sa_receipt_signed_url(text, int) TO authenticated;
