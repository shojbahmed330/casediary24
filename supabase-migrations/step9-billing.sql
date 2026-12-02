-- Step 9: Billing & Invoice System
-- Run this in Supabase SQL Editor.

-- ============================================================
-- 1. EXPAND invoices TABLE
-- ============================================================
ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS invoice_number TEXT,
  ADD COLUMN IF NOT EXISTS invoice_date DATE DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_percent DECIMAL(5,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tax_percent DECIMAL(5,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tax_amount DECIMAL(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS terms TEXT,
  ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sent_via TEXT,
  ADD COLUMN IF NOT EXISTS reminder_sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS share_token TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Auto-generate share_token for invoices that don't have one
UPDATE invoices SET share_token = encode(gen_random_bytes(16), 'hex')
WHERE share_token IS NULL;

-- ============================================================
-- 2. invoice_items TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS invoice_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE NOT NULL,
  item_type TEXT DEFAULT 'service'
    CHECK (item_type IN ('service','hourly','expense','court_fee','retainer','other')),
  description TEXT NOT NULL,
  quantity DECIMAL(10,2) DEFAULT 1,
  unit_price DECIMAL(12,2) NOT NULL,
  total_price DECIMAL(12,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  task_id UUID REFERENCES tasks(id) ON DELETE SET NULL,
  expense_id UUID,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoice_items TO authenticated;
GRANT ALL ON public.invoice_items TO service_role;
CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON invoice_items(invoice_id);

-- ============================================================
-- 3. payments TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE NOT NULL,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method TEXT NOT NULL
    CHECK (payment_method IN ('cash','bkash','nagad','rocket','bank_transfer','cheque','card','other')),
  reference_number TEXT,
  note TEXT,
  recorded_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_firm_date ON payments(firm_id, payment_date DESC);

-- ============================================================
-- 4. case_expenses TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS case_expenses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
  expense_type TEXT NOT NULL
    CHECK (expense_type IN ('court_fee','filing_fee','travel','document','other')),
  description TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  expense_date DATE DEFAULT CURRENT_DATE,
  receipt_url TEXT,
  is_billable BOOLEAN DEFAULT true,
  is_billed BOOLEAN DEFAULT false,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.case_expenses TO authenticated;
GRANT ALL ON public.case_expenses TO service_role;
CREATE INDEX IF NOT EXISTS idx_case_expenses_firm ON case_expenses(firm_id);
CREATE INDEX IF NOT EXISTS idx_case_expenses_case ON case_expenses(case_id);

-- ============================================================
-- 5. billing_settings TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS billing_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE UNIQUE NOT NULL,
  default_hourly_rate DECIMAL(10,2) DEFAULT 0,
  default_tax_percent DECIMAL(5,2) DEFAULT 0,
  default_payment_terms_days INTEGER DEFAULT 30,
  invoice_prefix TEXT DEFAULT 'INV',
  invoice_counter INTEGER DEFAULT 1,
  bank_name TEXT,
  bank_account_number TEXT,
  bank_routing TEXT,
  bkash_number TEXT,
  nagad_number TEXT,
  rocket_number TEXT,
  invoice_footer_text TEXT,
  invoice_terms TEXT,
  invoice_logo_url TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.billing_settings TO authenticated;
GRANT ALL ON public.billing_settings TO service_role;

-- ============================================================
-- 6. tasks: add is_billed flag (for time-log importer)
-- ============================================================
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS is_billed BOOLEAN DEFAULT false;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS hourly_rate DECIMAL(10,2);

-- ============================================================
-- 7. RLS
-- ============================================================
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lawyers manage invoice items" ON invoice_items;
CREATE POLICY "Lawyers manage invoice items"
ON invoice_items FOR ALL USING (
  invoice_id IN (SELECT id FROM invoices WHERE firm_id = get_user_firm_id())
  AND get_user_role() IN ('owner','senior_lawyer','junior_lawyer')
);

DROP POLICY IF EXISTS "Lawyers manage payments" ON payments;
CREATE POLICY "Lawyers manage payments"
ON payments FOR ALL USING (
  firm_id = get_user_firm_id()
  AND get_user_role() IN ('owner','senior_lawyer','junior_lawyer')
);

DROP POLICY IF EXISTS "Lawyers manage expenses" ON case_expenses;
CREATE POLICY "Lawyers manage expenses"
ON case_expenses FOR ALL USING (
  firm_id = get_user_firm_id()
  AND get_user_role() IN ('owner','senior_lawyer','junior_lawyer')
);

DROP POLICY IF EXISTS "Firm manages billing settings" ON billing_settings;
CREATE POLICY "Firm manages billing settings"
ON billing_settings FOR ALL USING (firm_id = get_user_firm_id());

-- Public read of single invoice by share_token (for /invoice/:token)
DROP POLICY IF EXISTS "Public invoice via share_token" ON invoices;
CREATE POLICY "Public invoice via share_token"
ON invoices FOR SELECT
TO anon
USING (share_token IS NOT NULL);

DROP POLICY IF EXISTS "Public invoice items via share_token" ON invoice_items;
CREATE POLICY "Public invoice items via share_token"
ON invoice_items FOR SELECT
TO anon
USING (invoice_id IN (SELECT id FROM invoices WHERE share_token IS NOT NULL));

-- ============================================================
-- 8. FUNCTIONS
-- ============================================================
CREATE OR REPLACE FUNCTION generate_invoice_number(p_firm_id UUID)
RETURNS TEXT AS $$
DECLARE
  settings billing_settings%ROWTYPE;
  new_number TEXT;
BEGIN
  SELECT * INTO settings FROM billing_settings WHERE firm_id = p_firm_id;
  IF NOT FOUND THEN
    INSERT INTO billing_settings (firm_id) VALUES (p_firm_id) RETURNING * INTO settings;
  END IF;
  new_number := settings.invoice_prefix || '-' ||
    TO_CHAR(NOW(), 'YYYY') || '-' ||
    LPAD(settings.invoice_counter::TEXT, 4, '0');
  UPDATE billing_settings SET invoice_counter = invoice_counter + 1
    WHERE firm_id = p_firm_id;
  RETURN new_number;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION mark_overdue_invoices(p_firm_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE invoices SET status = 'overdue'
  WHERE firm_id = p_firm_id
    AND status IN ('unpaid','partial')
    AND due_date < CURRENT_DATE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_financial_summary(p_firm_id UUID, p_months INTEGER DEFAULT 6)
RETURNS JSONB AS $$
BEGIN
  RETURN jsonb_build_object(
    'this_month_income', (
      SELECT COALESCE(SUM(amount),0) FROM payments
      WHERE firm_id = p_firm_id
        AND DATE_TRUNC('month',payment_date) = DATE_TRUNC('month',CURRENT_DATE)
    ),
    'last_month_income', (
      SELECT COALESCE(SUM(amount),0) FROM payments
      WHERE firm_id = p_firm_id
        AND DATE_TRUNC('month',payment_date) = DATE_TRUNC('month',CURRENT_DATE - INTERVAL '1 month')
    ),
    'total_outstanding', (
      SELECT COALESCE(SUM(amount - COALESCE(paid_amount,0)),0) FROM invoices
      WHERE firm_id = p_firm_id AND status IN ('unpaid','partial','overdue')
    ),
    'overdue_count', (
      SELECT COUNT(*) FROM invoices
      WHERE firm_id = p_firm_id
        AND status IN ('unpaid','partial','overdue')
        AND due_date < CURRENT_DATE
    ),
    'total_billed', (
      SELECT COALESCE(SUM(amount),0) FROM invoices
      WHERE firm_id = p_firm_id AND status != 'draft'
    ),
    'monthly_income', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('month',month_label,'amount',total) ORDER BY month_date), '[]'::jsonb)
      FROM (
        SELECT DATE_TRUNC('month',payment_date) AS month_date,
               TO_CHAR(payment_date,'YYYY-MM') AS month_label,
               SUM(amount) AS total
        FROM payments
        WHERE firm_id = p_firm_id
          AND payment_date >= CURRENT_DATE - (p_months || ' months')::INTERVAL
        GROUP BY 1,2
      ) t
    ),
    'monthly_billed', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('month',month_label,'amount',total) ORDER BY month_date), '[]'::jsonb)
      FROM (
        SELECT DATE_TRUNC('month',invoice_date) AS month_date,
               TO_CHAR(invoice_date,'YYYY-MM') AS month_label,
               SUM(amount) AS total
        FROM invoices
        WHERE firm_id = p_firm_id AND status != 'draft'
          AND invoice_date >= CURRENT_DATE - (p_months || ' months')::INTERVAL
        GROUP BY 1,2
      ) t
    ),
    'income_by_case', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('case_title',case_title,'amount',total) ORDER BY total DESC), '[]'::jsonb)
      FROM (
        SELECT c.case_title AS case_title, SUM(p.amount) AS total
        FROM payments p
        JOIN invoices i ON i.id = p.invoice_id
        JOIN cases c ON c.id = i.case_id
        WHERE p.firm_id = p_firm_id
          AND p.payment_date >= CURRENT_DATE - (p_months || ' months')::INTERVAL
        GROUP BY c.case_title
        ORDER BY SUM(p.amount) DESC
        LIMIT 5
      ) t
    ),
    'income_by_client', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('name',name,'amount',total) ORDER BY total DESC), '[]'::jsonb)
      FROM (
        SELECT cl.full_name AS name, SUM(p.amount) AS total
        FROM payments p
        JOIN invoices i ON i.id = p.invoice_id
        JOIN clients cl ON cl.id = i.client_id
        WHERE p.firm_id = p_firm_id
          AND p.payment_date >= CURRENT_DATE - (p_months || ' months')::INTERVAL
        GROUP BY cl.full_name
        ORDER BY SUM(p.amount) DESC
        LIMIT 5
      ) t
    ),
    'collection_rate', (
      SELECT CASE WHEN COALESCE(SUM(amount),0) = 0 THEN 0
        ELSE ROUND(SUM(COALESCE(paid_amount,0))::NUMERIC / SUM(amount)::NUMERIC * 100, 1) END
      FROM invoices WHERE firm_id = p_firm_id AND status != 'draft'
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Auto-update invoice status from payments
CREATE OR REPLACE FUNCTION update_invoice_status() RETURNS TRIGGER AS $$
DECLARE
  inv invoices%ROWTYPE;
  total_paid DECIMAL(12,2);
BEGIN
  SELECT * INTO inv FROM invoices WHERE id = NEW.invoice_id;
  SELECT COALESCE(SUM(amount),0) INTO total_paid FROM payments WHERE invoice_id = NEW.invoice_id;

  IF total_paid >= inv.amount THEN
    UPDATE invoices SET status = 'paid', paid_date = CURRENT_DATE, paid_amount = total_paid
    WHERE id = NEW.invoice_id;
  ELSIF total_paid > 0 THEN
    UPDATE invoices SET status = 'partial', paid_amount = total_paid
    WHERE id = NEW.invoice_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS payment_updates_invoice ON payments;
CREATE TRIGGER payment_updates_invoice
  AFTER INSERT ON payments
  FOR EACH ROW EXECUTE FUNCTION update_invoice_status();

-- Recompute after delete
CREATE OR REPLACE FUNCTION recompute_invoice_status() RETURNS TRIGGER AS $$
DECLARE
  inv invoices%ROWTYPE;
  total_paid DECIMAL(12,2);
BEGIN
  SELECT * INTO inv FROM invoices WHERE id = OLD.invoice_id;
  IF inv.id IS NULL THEN RETURN OLD; END IF;
  SELECT COALESCE(SUM(amount),0) INTO total_paid FROM payments WHERE invoice_id = OLD.invoice_id;

  IF total_paid = 0 THEN
    UPDATE invoices SET status = CASE WHEN due_date < CURRENT_DATE THEN 'overdue' ELSE 'unpaid' END,
      paid_amount = 0, paid_date = NULL WHERE id = OLD.invoice_id;
  ELSIF total_paid >= inv.amount THEN
    UPDATE invoices SET status = 'paid', paid_amount = total_paid WHERE id = OLD.invoice_id;
  ELSE
    UPDATE invoices SET status = 'partial', paid_amount = total_paid, paid_date = NULL WHERE id = OLD.invoice_id;
  END IF;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS payment_delete_recomputes ON payments;
CREATE TRIGGER payment_delete_recomputes
  AFTER DELETE ON payments
  FOR EACH ROW EXECUTE FUNCTION recompute_invoice_status();