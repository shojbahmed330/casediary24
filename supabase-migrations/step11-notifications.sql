-- Step 11: Notification System

CREATE TABLE IF NOT EXISTS notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  recipient_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE NOT NULL,
  notification_type TEXT NOT NULL CHECK (notification_type IN (
    'hearing_reminder_7d','hearing_reminder_3d','hearing_reminder_1d','hearing_reminder_morning',
    'hearing_outcome_needed','task_assigned','task_due_today','task_overdue','task_completed',
    'invoice_created','invoice_overdue','invoice_paid','payment_received',
    'client_portal_activity','document_uploaded','team_member_joined',
    'case_status_changed','case_assigned','mention','system'
  )),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  entity_type TEXT CHECK (entity_type IN ('case','client','task','invoice','court_date','document','team','system')),
  entity_id UUID,
  action_url TEXT,
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMPTZ,
  is_pushed BOOLEAN DEFAULT false,
  push_sent_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notif_recipient ON notifications(recipient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notif_unread ON notifications(recipient_id) WHERE is_read = false;

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE NOT NULL,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  subscription_data JSONB NOT NULL,
  device_name TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_used_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notification_preferences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE NOT NULL UNIQUE,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE NOT NULL,
  hearing_7d_app BOOLEAN DEFAULT true,
  hearing_3d_app BOOLEAN DEFAULT true,
  hearing_1d_app BOOLEAN DEFAULT true,
  hearing_morning_app BOOLEAN DEFAULT true,
  hearing_push BOOLEAN DEFAULT true,
  task_assigned_app BOOLEAN DEFAULT true,
  task_due_today_app BOOLEAN DEFAULT true,
  task_overdue_app BOOLEAN DEFAULT true,
  task_push BOOLEAN DEFAULT true,
  invoice_overdue_app BOOLEAN DEFAULT true,
  invoice_paid_app BOOLEAN DEFAULT true,
  invoice_push BOOLEAN DEFAULT false,
  team_activity_app BOOLEAN DEFAULT true,
  team_push BOOLEAN DEFAULT false,
  client_portal_app BOOLEAN DEFAULT true,
  client_portal_push BOOLEAN DEFAULT true,
  quiet_hours_enabled BOOLEAN DEFAULT true,
  quiet_hours_start TIME DEFAULT '22:00',
  quiet_hours_end TIME DEFAULT '08:00',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own notifications" ON notifications;
CREATE POLICY "Users view own notifications" ON notifications FOR SELECT USING (recipient_id = auth.uid());
DROP POLICY IF EXISTS "System inserts notifications" ON notifications;
CREATE POLICY "System inserts notifications" ON notifications FOR INSERT WITH CHECK (firm_id = get_user_firm_id());
DROP POLICY IF EXISTS "Users update own notifications" ON notifications;
CREATE POLICY "Users update own notifications" ON notifications FOR UPDATE USING (recipient_id = auth.uid());
DROP POLICY IF EXISTS "Users delete own notifications" ON notifications;
CREATE POLICY "Users delete own notifications" ON notifications FOR DELETE USING (recipient_id = auth.uid());

DROP POLICY IF EXISTS "Users manage own push subscriptions" ON push_subscriptions;
CREATE POLICY "Users manage own push subscriptions" ON push_subscriptions FOR ALL USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users manage own preferences" ON notification_preferences;
CREATE POLICY "Users manage own preferences" ON notification_preferences FOR ALL USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION create_notification(
  p_firm_id UUID, p_recipient_id UUID, p_type TEXT, p_title TEXT, p_body TEXT,
  p_entity_type TEXT DEFAULT NULL, p_entity_id UUID DEFAULT NULL,
  p_action_url TEXT DEFAULT NULL, p_metadata JSONB DEFAULT '{}'
) RETURNS UUID AS $$
DECLARE new_id UUID;
BEGIN
  INSERT INTO notifications (firm_id, recipient_id, notification_type, title, body, entity_type, entity_id, action_url, metadata)
  VALUES (p_firm_id, p_recipient_id, p_type, p_title, p_body, p_entity_type, p_entity_id, p_action_url, p_metadata)
  RETURNING id INTO new_id;
  RETURN new_id;
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_unread_count(p_user_id UUID) RETURNS INTEGER AS $$
BEGIN
  RETURN (SELECT COUNT(*)::INTEGER FROM notifications WHERE recipient_id = p_user_id AND is_read = false);
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION schedule_hearing_notifications() RETURNS TRIGGER AS $$
DECLARE case_record cases%ROWTYPE; lawyer_id UUID;
BEGIN
  SELECT * INTO case_record FROM cases WHERE id = NEW.case_id;
  lawyer_id := COALESCE(NEW.assigned_lawyer_id, case_record.assigned_lawyer_id);
  IF lawyer_id IS NULL THEN RETURN NEW; END IF;
  DELETE FROM hearing_reminders WHERE court_date_id = NEW.id;
  IF NEW.hearing_date > CURRENT_DATE AND NEW.status = 'scheduled' THEN
    IF NEW.hearing_date - 7 >= CURRENT_DATE THEN
      INSERT INTO hearing_reminders (court_date_id, firm_id, reminder_type, scheduled_for, recipient_type, recipient_id)
      VALUES (NEW.id, NEW.firm_id, 'app_7d', (NEW.hearing_date - 7)::TIMESTAMP + INTERVAL '9 hours', 'lawyer', lawyer_id);
    END IF;
    IF NEW.hearing_date - 3 >= CURRENT_DATE THEN
      INSERT INTO hearing_reminders (court_date_id, firm_id, reminder_type, scheduled_for, recipient_type, recipient_id)
      VALUES (NEW.id, NEW.firm_id, 'app_3d', (NEW.hearing_date - 3)::TIMESTAMP + INTERVAL '9 hours', 'lawyer', lawyer_id);
    END IF;
    IF NEW.hearing_date - 1 >= CURRENT_DATE THEN
      INSERT INTO hearing_reminders (court_date_id, firm_id, reminder_type, scheduled_for, recipient_type, recipient_id)
      VALUES (NEW.id, NEW.firm_id, 'app_1d', (NEW.hearing_date - 1)::TIMESTAMP + INTERVAL '9 hours', 'lawyer', lawyer_id);
    END IF;
    INSERT INTO hearing_reminders (court_date_id, firm_id, reminder_type, scheduled_for, recipient_type, recipient_id)
    VALUES (NEW.id, NEW.firm_id, 'app_morning', NEW.hearing_date::TIMESTAMP + INTERVAL '7 hours 30 minutes', 'lawyer', lawyer_id);
  END IF;
  RETURN NEW;
END; $$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS hearing_notification_scheduler ON court_dates;
CREATE TRIGGER hearing_notification_scheduler AFTER INSERT OR UPDATE ON court_dates
  FOR EACH ROW EXECUTE FUNCTION schedule_hearing_notifications();

CREATE OR REPLACE FUNCTION process_due_reminders(p_firm_id UUID) RETURNS INTEGER AS $$
DECLARE reminder hearing_reminders%ROWTYPE; court_record court_dates%ROWTYPE; case_record cases%ROWTYPE; processed_count INTEGER := 0;
BEGIN
  FOR reminder IN SELECT * FROM hearing_reminders
    WHERE firm_id = p_firm_id AND status = 'pending' AND scheduled_for <= NOW() AND recipient_type = 'lawyer'
  LOOP
    SELECT * INTO court_record FROM court_dates WHERE id = reminder.court_date_id;
    SELECT * INTO case_record FROM cases WHERE id = court_record.case_id;
    PERFORM create_notification(p_firm_id, reminder.recipient_id,
      CASE reminder.reminder_type
        WHEN 'app_7d' THEN 'hearing_reminder_7d'
        WHEN 'app_3d' THEN 'hearing_reminder_3d'
        WHEN 'app_1d' THEN 'hearing_reminder_1d'
        WHEN 'app_morning' THEN 'hearing_reminder_morning'
      END,
      '📅 শুনানির রিমাইন্ডার',
      case_record.case_title || ' — ' || court_record.court_name || ' — ' || TO_CHAR(court_record.hearing_date, 'DD Mon YYYY'),
      'court_date', reminder.court_date_id, '/cases/' || case_record.id::TEXT,
      jsonb_build_object('hearing_date', court_record.hearing_date, 'court_name', court_record.court_name,
        'case_title', case_record.case_title, 'reminder_type', reminder.reminder_type));
    UPDATE hearing_reminders SET status = 'sent', sent_at = NOW() WHERE id = reminder.id;
    processed_count := processed_count + 1;
  END LOOP;
  RETURN processed_count;
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

-- Ensure tasks.reminder_sent and invoices.reminder_sent_at exist
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS reminder_sent BOOLEAN DEFAULT false;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS reminder_sent_at TIMESTAMPTZ;

GRANT SELECT, INSERT, UPDATE, DELETE ON notifications TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON push_subscriptions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON notification_preferences TO authenticated;
GRANT ALL ON notifications TO service_role;
GRANT ALL ON push_subscriptions TO service_role;
GRANT ALL ON notification_preferences TO service_role;
