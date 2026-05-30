-- Fix: duplicate hearing reminder notifications (same hearing fires 3+ times)
-- Cause: hearing_reminders table had no unique constraint, and schedule_hearing_notifications
-- trigger runs on every UPDATE of court_dates (firm_id backfill, status changes, etc.)
-- which kept inserting new reminder rows. process_due_reminders then fired one
-- notification per duplicate row.
--
-- This migration:
--   1. Deletes duplicate pending hearing_reminders, keeping only the earliest per
--      (court_date_id, reminder_type, recipient_id).
--   2. Adds a unique constraint so future duplicates are impossible.
--   3. Deletes duplicate hearing-reminder notifications already created in the last 7 days
--      (same recipient + entity_id + notification_type), keeping the earliest.
--   4. Rewrites schedule_hearing_notifications to use ON CONFLICT DO NOTHING, and to skip
--      re-running when only non-schedule-relevant columns change on UPDATE.

-- 1. Dedupe pending hearing_reminders
DELETE FROM public.hearing_reminders a
USING public.hearing_reminders b
WHERE a.id > b.id
  AND a.court_date_id = b.court_date_id
  AND a.reminder_type = b.reminder_type
  AND a.recipient_id IS NOT DISTINCT FROM b.recipient_id
  AND a.recipient_type = b.recipient_type;

-- 2. Unique constraint to prevent future duplicates
ALTER TABLE public.hearing_reminders
  DROP CONSTRAINT IF EXISTS hearing_reminders_unique_per_type;
ALTER TABLE public.hearing_reminders
  ADD CONSTRAINT hearing_reminders_unique_per_type
  UNIQUE (court_date_id, reminder_type, recipient_type, recipient_id);

-- 3. Dedupe existing duplicate notifications (last 7 days)
DELETE FROM public.notifications a
USING public.notifications b
WHERE a.id > b.id
  AND a.recipient_id = b.recipient_id
  AND a.entity_id IS NOT DISTINCT FROM b.entity_id
  AND a.notification_type = b.notification_type
  AND a.created_at >= NOW() - INTERVAL '7 days'
  AND b.created_at >= NOW() - INTERVAL '7 days'
  AND a.notification_type LIKE 'hearing_reminder%';

-- 4. Rewrite trigger function to be idempotent and only re-schedule when needed
CREATE OR REPLACE FUNCTION public.schedule_hearing_notifications() RETURNS TRIGGER AS $$
DECLARE case_record public.cases%ROWTYPE; lawyer_id UUID;
BEGIN
  -- On UPDATE, skip if none of the schedule-relevant fields changed.
  IF TG_OP = 'UPDATE' THEN
    IF NEW.hearing_date IS NOT DISTINCT FROM OLD.hearing_date
       AND NEW.status IS NOT DISTINCT FROM OLD.status
       AND NEW.assigned_lawyer_id IS NOT DISTINCT FROM OLD.assigned_lawyer_id
       AND NEW.case_id IS NOT DISTINCT FROM OLD.case_id THEN
      RETURN NEW;
    END IF;
  END IF;

  SELECT * INTO case_record FROM public.cases WHERE id = NEW.case_id;
  lawyer_id := COALESCE(NEW.assigned_lawyer_id, case_record.assigned_lawyer_id);
  IF lawyer_id IS NULL THEN RETURN NEW; END IF;

  -- Only wipe pending reminders; preserve already-sent ones to avoid resending.
  DELETE FROM public.hearing_reminders
    WHERE court_date_id = NEW.id AND status = 'pending';

  IF NEW.hearing_date > CURRENT_DATE AND NEW.status = 'scheduled' THEN
    IF NEW.hearing_date - 7 >= CURRENT_DATE THEN
      INSERT INTO public.hearing_reminders (court_date_id, firm_id, reminder_type, scheduled_for, recipient_type, recipient_id)
      VALUES (NEW.id, NEW.firm_id, 'app_7d', (NEW.hearing_date - 7)::TIMESTAMP + INTERVAL '9 hours', 'lawyer', lawyer_id)
      ON CONFLICT (court_date_id, reminder_type, recipient_type, recipient_id) DO NOTHING;
    END IF;
    IF NEW.hearing_date - 3 >= CURRENT_DATE THEN
      INSERT INTO public.hearing_reminders (court_date_id, firm_id, reminder_type, scheduled_for, recipient_type, recipient_id)
      VALUES (NEW.id, NEW.firm_id, 'app_3d', (NEW.hearing_date - 3)::TIMESTAMP + INTERVAL '9 hours', 'lawyer', lawyer_id)
      ON CONFLICT (court_date_id, reminder_type, recipient_type, recipient_id) DO NOTHING;
    END IF;
    IF NEW.hearing_date - 1 >= CURRENT_DATE THEN
      INSERT INTO public.hearing_reminders (court_date_id, firm_id, reminder_type, scheduled_for, recipient_type, recipient_id)
      VALUES (NEW.id, NEW.firm_id, 'app_1d', (NEW.hearing_date - 1)::TIMESTAMP + INTERVAL '9 hours', 'lawyer', lawyer_id)
      ON CONFLICT (court_date_id, reminder_type, recipient_type, recipient_id) DO NOTHING;
    END IF;
    INSERT INTO public.hearing_reminders (court_date_id, firm_id, reminder_type, scheduled_for, recipient_type, recipient_id)
    VALUES (NEW.id, NEW.firm_id, 'app_morning', NEW.hearing_date::TIMESTAMP + INTERVAL '7 hours 30 minutes', 'lawyer', lawyer_id)
    ON CONFLICT (court_date_id, reminder_type, recipient_type, recipient_id) DO NOTHING;
  END IF;

  RETURN NEW;
END; $$ LANGUAGE plpgsql;

NOTIFY pgrst, 'reload schema';