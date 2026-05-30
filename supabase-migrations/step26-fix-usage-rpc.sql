-- ============================================================
-- Step 26: Fix get_firm_usage RPC for older databases
-- Run this ONCE in Supabase SQL Editor if Trial expired still appears.
-- ============================================================

create or replace function public.get_firm_usage(p_firm_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  return jsonb_build_object(
    'total_users', (
      select count(*) from public.user_profiles
      where firm_id = p_firm_id
    ),
    'total_cases', (
      select count(*) from public.cases
      where firm_id = p_firm_id and coalesce(is_archived, false) = false
    ),
    'total_clients', (
      select count(*) from public.clients
      where firm_id = p_firm_id and coalesce(status, 'active') = 'active'
    ),
    'storage_used_bytes', (
      select coalesce(sum(file_size_bytes), 0) from public.client_documents
      where firm_id = p_firm_id and coalesce(is_deleted, false) = false
    ),
    'voice_notes_count', (
      select count(*) from public.voice_notes where firm_id = p_firm_id
    ),
    'ai_messages_this_month', (
      select count(*) from public.ai_conversations
      where firm_id = p_firm_id
        and date_trunc('month', created_at) = date_trunc('month', current_date)
    ),
    'trial_days_left', (
      select greatest(coalesce(trial_end - current_date, 0), 0)
      from public.subscriptions
      where firm_id = p_firm_id
    )
  );
end;
$$;

grant execute on function public.get_firm_usage(uuid) to authenticated;