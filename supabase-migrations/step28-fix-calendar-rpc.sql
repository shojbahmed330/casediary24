-- Step 28: Fix calendar RPC so hearings show on day-click even when
-- court_dates.firm_id is NULL (firm is always set on cases).
--
-- Root cause: get_calendar_events filtered WHERE cd.firm_id = p_firm_id,
-- but court_dates.firm_id is nullable and was never backfilled. The
-- "Today" stat counts via cases!inner(firm_id) and finds the hearing,
-- but the RPC misses it -> DayDetailSheet shows "No events on this day".

-- 1) Backfill firm_id from the parent case for any rows missing it.
update public.court_dates cd
   set firm_id = c.firm_id
  from public.cases c
 where cd.case_id = c.id
   and cd.firm_id is null
   and c.firm_id is not null;

-- 2) Trigger to keep court_dates.firm_id in sync going forward.
create or replace function public.court_dates_set_firm_id()
returns trigger
language plpgsql
as $$
begin
  if new.firm_id is null and new.case_id is not null then
    select firm_id into new.firm_id from public.cases where id = new.case_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_court_dates_set_firm_id on public.court_dates;
create trigger trg_court_dates_set_firm_id
  before insert or update of case_id on public.court_dates
  for each row execute function public.court_dates_set_firm_id();

-- 3) Rewrite get_calendar_events to filter firm via the joined case,
-- which is the authoritative source of truth. Also keep the existing
-- role / assignment visibility rules.
create or replace function public.get_calendar_events(
  p_firm_id uuid, p_user_id uuid, p_start_date date, p_end_date date
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare user_role text;
begin
  select role into user_role from public.user_profiles where id = p_user_id;

  return jsonb_build_object(
    'hearings', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', cd.id, 'date', cd.hearing_date, 'time', cd.hearing_time,
        'type', cd.hearing_type, 'status', cd.status, 'court', cd.court_name,
        'case_id', cd.case_id, 'case_title', c.case_title,
        'case_priority', c.priority, 'client_name', cl.full_name,
        'lawyer_id', cd.assigned_lawyer_id
      ) order by cd.hearing_date, cd.hearing_time), '[]'::jsonb)
      from public.court_dates cd
      join public.cases c on c.id = cd.case_id
      left join public.clients cl on cl.id = c.client_id
      where c.firm_id = p_firm_id                                  -- <-- via case
        and cd.hearing_date between p_start_date and p_end_date
        and cd.status != 'cancelled'
        and (user_role in ('owner','senior_lawyer')
             or cd.assigned_lawyer_id = p_user_id
             or c.assigned_lawyer_id = p_user_id)
    ),
    'personal_events', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'date', event_date, 'title', title, 'type', event_type,
        'color', color, 'start_time', start_time, 'end_time', end_time
      )), '[]'::jsonb)
      from public.calendar_events
      where firm_id = p_firm_id
        and event_date between p_start_date and p_end_date
        and created_by = p_user_id
    ),
    'holidays', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'date', holiday_date, 'name', holiday_name_bn, 'type', holiday_type
      )), '[]'::jsonb)
      from public.court_holidays
      where holiday_date between p_start_date and p_end_date
    )
  );
end;
$$;

grant execute on function public.get_calendar_events(uuid, uuid, date, date) to authenticated;

-- Reload PostgREST schema cache
notify pgrst, 'reload schema';