-- Preflight for a fresh Supabase project.
-- pg_cron is used by step22 (email reminders), which runs before step34
-- creates the extension, so enable it here first.

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
