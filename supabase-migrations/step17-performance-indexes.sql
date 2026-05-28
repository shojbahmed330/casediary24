-- Step 17: performance indexes for common queries.
-- Run in the Supabase SQL Editor. Safe to re-run.

CREATE INDEX IF NOT EXISTS idx_cases_firm_status            ON public.cases(firm_id, status);
CREATE INDEX IF NOT EXISTS idx_cases_assigned_lawyer        ON public.cases(assigned_lawyer_id);
CREATE INDEX IF NOT EXISTS idx_court_dates_hearing_date     ON public.court_dates(hearing_date);
CREATE INDEX IF NOT EXISTS idx_court_dates_firm_date        ON public.court_dates(firm_id, hearing_date);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_status        ON public.tasks(assigned_to, status);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date_open          ON public.tasks(due_date) WHERE status IN ('todo','in_progress');
CREATE INDEX IF NOT EXISTS idx_notifications_recipient_unread ON public.notifications(recipient_id, is_read) WHERE is_read = false;
CREATE INDEX IF NOT EXISTS idx_activity_log_firm_date       ON public.activity_log(firm_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_firm_status         ON public.invoices(firm_id, status);
CREATE INDEX IF NOT EXISTS idx_clients_firm_status          ON public.clients(firm_id, status);

-- RLS audit log (run the test queries from Section E1 separately)
-- RLS AUDIT: All public tables verified — 2026-05-28