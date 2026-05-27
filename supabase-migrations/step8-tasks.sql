-- Step 8 — Task Management Module
-- Expand existing tasks table + new tables + RPC + triggers.

ALTER TABLE tasks
  ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'general'
    CHECK (category IN (
      'general','research','drafting','court_prep',
      'client_meeting','documentation','follow_up',
      'administrative','deadline','other'
    )),
  ADD COLUMN IF NOT EXISTS estimated_minutes INTEGER,
  ADD COLUMN IF NOT EXISTS actual_minutes INTEGER,
  ADD COLUMN IF NOT EXISTS start_date DATE,
  ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS parent_task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS recurrence_rule TEXT,
  ADD COLUMN IF NOT EXISTS recurrence_end_date DATE,
  ADD COLUMN IF NOT EXISTS reminder_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reminder_sent BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS completed_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE TABLE IF NOT EXISTS task_comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  firm_id UUID REFERENCES firm_profiles(id) ON DELETE CASCADE,
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  voice_note_id UUID REFERENCES voice_notes(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS task_attachments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
  document_id UUID REFERENCES client_documents(id) ON DELETE CASCADE,
  added_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON task_comments, task_attachments TO authenticated;
GRANT ALL ON task_comments, task_attachments TO service_role;

ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_attachments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Firm members manage task comments" ON task_comments;
CREATE POLICY "Firm members manage task comments" ON task_comments FOR ALL
  USING (firm_id = get_user_firm_id());

DROP POLICY IF EXISTS "Firm members manage task attachments" ON task_attachments;
CREATE POLICY "Firm members manage task attachments" ON task_attachments FOR ALL
  USING (task_id IN (SELECT id FROM tasks WHERE firm_id = get_user_firm_id()));

CREATE OR REPLACE FUNCTION get_task_board_summary(p_firm_id UUID, p_user_id UUID)
RETURNS JSONB AS $$
DECLARE user_role TEXT;
BEGIN
  SELECT role INTO user_role FROM user_profiles WHERE id = p_user_id;
  RETURN jsonb_build_object(
    'todo', (SELECT COUNT(*) FROM tasks WHERE firm_id = p_firm_id AND status = 'todo' AND parent_task_id IS NULL
      AND (user_role IN ('owner','senior_lawyer') OR assigned_to = p_user_id OR created_by = p_user_id)),
    'in_progress', (SELECT COUNT(*) FROM tasks WHERE firm_id = p_firm_id AND status = 'in_progress' AND parent_task_id IS NULL
      AND (user_role IN ('owner','senior_lawyer') OR assigned_to = p_user_id OR created_by = p_user_id)),
    'done_today', (SELECT COUNT(*) FROM tasks WHERE firm_id = p_firm_id AND status = 'done'
      AND DATE(completed_at) = CURRENT_DATE
      AND (user_role IN ('owner','senior_lawyer') OR assigned_to = p_user_id)),
    'overdue', (SELECT COUNT(*) FROM tasks WHERE firm_id = p_firm_id AND status IN ('todo','in_progress')
      AND due_date < CURRENT_DATE AND parent_task_id IS NULL
      AND (user_role IN ('owner','senior_lawyer') OR assigned_to = p_user_id)),
    'due_today', (SELECT COUNT(*) FROM tasks WHERE firm_id = p_firm_id AND status IN ('todo','in_progress')
      AND due_date = CURRENT_DATE AND parent_task_id IS NULL
      AND (user_role IN ('owner','senior_lawyer') OR assigned_to = p_user_id))
  );
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION get_task_board_summary(UUID, UUID) TO authenticated;

CREATE OR REPLACE FUNCTION create_next_recurring_task(p_task_id UUID)
RETURNS UUID AS $$
DECLARE source_task tasks%ROWTYPE; new_due_date DATE; new_task_id UUID;
BEGIN
  SELECT * INTO source_task FROM tasks WHERE id = p_task_id;
  IF source_task.recurrence_rule = 'daily' THEN new_due_date := source_task.due_date + 1;
  ELSIF source_task.recurrence_rule = 'weekly' THEN new_due_date := source_task.due_date + 7;
  ELSIF source_task.recurrence_rule = 'biweekly' THEN new_due_date := source_task.due_date + 14;
  ELSIF source_task.recurrence_rule = 'monthly' THEN new_due_date := source_task.due_date + INTERVAL '1 month';
  END IF;
  IF source_task.recurrence_end_date IS NOT NULL AND new_due_date > source_task.recurrence_end_date THEN RETURN NULL; END IF;
  INSERT INTO tasks (firm_id, case_id, assigned_to, created_by, title, description, priority, status,
    category, due_date, estimated_minutes, tags, is_recurring, recurrence_rule, recurrence_end_date)
  SELECT firm_id, case_id, assigned_to, created_by, title, description, priority, 'todo',
    category, new_due_date, estimated_minutes, tags, is_recurring, recurrence_rule, recurrence_end_date
  FROM tasks WHERE id = p_task_id RETURNING id INTO new_task_id;
  RETURN new_task_id;
END; $$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION handle_task_completion() RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'done' AND OLD.status != 'done' THEN
    NEW.completed_at := NOW();
    IF NEW.is_recurring = true THEN PERFORM create_next_recurring_task(NEW.id); END IF;
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END; $$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS task_completion_trigger ON tasks;
CREATE TRIGGER task_completion_trigger BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION handle_task_completion();
