import { useEffect, useMemo, useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { addDays, endOfMonth, startOfMonth, startOfWeek, toISODate } from "@/utils/bengaliCalendar";
import { makeHolidayMap, type HolidayMap } from "@/utils/bangladeshHolidays";

export type CalendarHearing = {
  id: string; date: string; time: string | null; type: string | null;
  status: string; court: string | null; case_id: string; case_title: string;
  case_priority: "low" | "normal" | "high" | "urgent" | null;
  client_name: string | null; lawyer_id: string | null;
};
export type CalendarPersonalEvent = {
  id: string; date: string; title: string; type: string;
  color: string | null; start_time: string | null; end_time: string | null;
};
export type CalendarHoliday = { date: string; name: string; type: string };

export type CalendarBundle = {
  hearings: CalendarHearing[];
  personal_events: CalendarPersonalEvent[];
  holidays: CalendarHoliday[];
};

async function fetchCalendar(firmId: string, userId: string, start: string, end: string) {
  const { data, error } = await supabase.rpc("get_calendar_events", {
    p_firm_id: firmId, p_user_id: userId, p_start_date: start, p_end_date: end,
  });
  if (error) throw error;
  return (data ?? { hearings: [], personal_events: [], holidays: [] }) as CalendarBundle;
}

export function useCalendarMonth(year: number, month0: number) {
  const { user } = useAuth();
  const start = toISODate(addDays(startOfWeek(startOfMonth(new Date(year, month0, 1))), 0));
  const end = toISODate(addDays(endOfMonth(new Date(year, month0, 1)), 7));
  return useQuery({
    queryKey: ["calendar-month", user?.firm_id, user?.id, year, month0],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    staleTime: 5 * 60 * 1000,
    queryFn: () => fetchCalendar(user!.firm_id!, user!.id, start, end),
    select: (b) => {
      const byDate: Record<string, CalendarHearing[]> = {};
      for (const h of b.hearings) (byDate[h.date] ||= []).push(h);
      const personalByDate: Record<string, CalendarPersonalEvent[]> = {};
      for (const e of b.personal_events) (personalByDate[e.date] ||= []).push(e);
      const holidayMap = makeHolidayMap(b.holidays);
      return { ...b, byDate, personalByDate, holidayMap };
    },
  });
}

export function useCalendarWeek(weekStartDate: Date) {
  const { user } = useAuth();
  const start = toISODate(weekStartDate);
  const end = toISODate(addDays(weekStartDate, 6));
  return useQuery({
    queryKey: ["calendar-week", user?.firm_id, user?.id, start, end],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    staleTime: 5 * 60 * 1000,
    queryFn: () => fetchCalendar(user!.firm_id!, user!.id, start, end),
  });
}

/** Holidays for one year, plus next year preloaded. */
export function useHolidays(year: number) {
  const qc = useQueryClient();
  useEffect(() => {
    qc.prefetchQuery({
      queryKey: ["holidays", year + 1],
      queryFn: () => fetchHolidaysYear(year + 1),
      staleTime: 24 * 60 * 60 * 1000,
    });
  }, [qc, year]);
  return useQuery({
    queryKey: ["holidays", year],
    staleTime: 24 * 60 * 60 * 1000,
    queryFn: () => fetchHolidaysYear(year),
    select: (rows) => makeHolidayMap(rows) as HolidayMap,
  });
}

async function fetchHolidaysYear(year: number) {
  const { data, error } = await supabase
    .from("court_holidays")
    .select("holiday_date, holiday_name_bn, holiday_type")
    .gte("holiday_date", `${year}-01-01`)
    .lte("holiday_date", `${year}-12-31`);
  if (error) throw error;
  return data ?? [];
}

/** Infinite agenda feed, 30 days per page. */
export function useAgendaFeed(startDate: Date, filter: "all" | "mine" | "pending" | "completed" | "urgent" = "all") {
  const { user } = useAuth();
  return useInfiniteQuery({
    queryKey: ["agenda", user?.firm_id, user?.id, toISODate(startDate), filter],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    initialPageParam: 0,
    getNextPageParam: (_last, all) => (all.length < 12 ? all.length : undefined), // up to ~1 year
    queryFn: async ({ pageParam }) => {
      const offset = (pageParam as number) * 30;
      const from = addDays(startDate, offset);
      const to = addDays(from, 29);
      let q = supabase
        .from("court_dates")
        .select("id, hearing_date, hearing_time, hearing_type, status, court_name, assigned_lawyer_id, cases!inner(id, case_title, case_number, priority, status, assigned_lawyer_id, firm_id, clients(full_name))")
        .eq("cases.firm_id", user!.firm_id!)
        .gte("hearing_date", toISODate(from))
        .lte("hearing_date", toISODate(to))
        .order("hearing_date", { ascending: true })
        .order("hearing_time", { ascending: true, nullsFirst: true });
      if (filter === "mine") q = q.or(`assigned_lawyer_id.eq.${user!.id},cases.assigned_lawyer_id.eq.${user!.id}`);
      else if (filter === "pending") q = q.in("status", ["scheduled", "urgent"]);
      else if (filter === "completed") q = q.eq("status", "completed");
      else if (filter === "urgent") q = q.eq("status", "urgent");
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Conflict check (debounced). */
export function useConflictCheck(date: string | null | undefined, lawyerId: string | null | undefined, excludeId?: string | null) {
  const { user } = useAuth();
  const [debounced, setDebounced] = useState<{ date: string; lawyer: string } | null>(null);
  useEffect(() => {
    if (!date || !lawyerId) { setDebounced(null); return; }
    const t = setTimeout(() => setDebounced({ date, lawyer: lawyerId }), 500);
    return () => clearTimeout(t);
  }, [date, lawyerId]);
  return useQuery({
    queryKey: ["conflict", user?.firm_id, debounced?.date, debounced?.lawyer, excludeId],
    enabled: !!user?.firm_id && !!debounced,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("check_hearing_conflicts", {
        p_firm_id: user!.firm_id!, p_date: debounced!.date,
        p_lawyer_id: debounced!.lawyer, p_exclude_id: excludeId ?? null,
      });
      if (error) throw error;
      return data as {
        conflict_count: number;
        existing_hearings: { case_title: string; court: string | null; time: string | null }[];
        is_holiday: boolean;
        holiday_name: string | null;
      };
    },
  });
}

/** Upcoming reminders for the firm. */
export function useReminders() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["reminders", user?.firm_id],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("hearing_reminders")
        .select("*, court_dates(id, hearing_date, court_name, cases(id, case_title))")
        .eq("firm_id", user!.firm_id!)
        .order("scheduled_for", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Insert personal event. */
export function useAddPersonalEvent() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: Partial<CalendarPersonalEvent> & { date: string; title: string; type: string }) => {
      if (!user?.firm_id) throw new Error("No firm");
      const { error } = await supabase.from("calendar_events").insert({
        firm_id: user.firm_id,
        created_by: user.id,
        title: payload.title,
        description: (payload as any).description ?? null,
        event_date: payload.date,
        start_time: payload.start_time ?? null,
        end_time: payload.end_time ?? null,
        event_type: payload.type,
        color: payload.color ?? "#1B3A6B",
        is_all_day: payload.start_time ? false : true,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["calendar-month"] });
      qc.invalidateQueries({ queryKey: ["calendar-week"] });
    },
  });
}

/** Today + tomorrow hearings (for top banner). */
export function useTodayAndTomorrowHearings() {
  const { user } = useAuth();
  const todayISO = toISODate(new Date());
  const tomISO = toISODate(addDays(new Date(), 1));
  return useQuery({
    queryKey: ["today-tomorrow-hearings", user?.firm_id, user?.id, todayISO],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("court_dates")
        .select("id, hearing_date, hearing_time, court_name, status, assigned_lawyer_id, cases!inner(id, case_title, firm_id, assigned_lawyer_id)")
        .eq("cases.firm_id", user!.firm_id!)
        .in("hearing_date", [todayISO, tomISO])
        .neq("status", "cancelled")
        .order("hearing_date", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Save reminder rows for a hearing. */
export type ReminderToggle = { type: string; scheduled_for: string; recipient_type: "lawyer" | "client"; recipient_id?: string | null };
export function useSaveReminders() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { court_date_id: string; reminders: ReminderToggle[] }) => {
      if (!user?.firm_id) throw new Error("No firm");
      // Replace all existing pending reminders for this hearing
      await supabase.from("hearing_reminders")
        .delete().eq("court_date_id", args.court_date_id).eq("status", "pending");
      if (args.reminders.length === 0) return;
      const rows = args.reminders.map((r) => ({
        court_date_id: args.court_date_id,
        firm_id: user.firm_id,
        reminder_type: r.type,
        scheduled_for: r.scheduled_for,
        recipient_type: r.recipient_type,
        recipient_id: r.recipient_id ?? (r.recipient_type === "lawyer" ? user.id : null),
        status: "pending",
      }));
      const { error } = await supabase.from("hearing_reminders").insert(rows);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reminders"] }),
  });
}

/** Stats for header strip. */
export function useCalendarStats(year: number, month0: number) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["calendar-stats", user?.firm_id, year, month0],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    queryFn: async () => {
      const monthStart = toISODate(startOfMonth(new Date(year, month0, 1)));
      const monthEnd = toISODate(endOfMonth(new Date(year, month0, 1)));
      const weekStart = toISODate(startOfWeek(new Date()));
      const weekEnd = toISODate(addDays(startOfWeek(new Date()), 6));
      const today = toISODate(new Date());
      const [mo, wk, td, pn] = await Promise.all([
        supabase.from("court_dates").select("id, cases!inner(firm_id)", { count: "exact", head: true })
          .eq("cases.firm_id", user!.firm_id!).gte("hearing_date", monthStart).lte("hearing_date", monthEnd),
        supabase.from("court_dates").select("id, cases!inner(firm_id)", { count: "exact", head: true })
          .eq("cases.firm_id", user!.firm_id!).gte("hearing_date", weekStart).lte("hearing_date", weekEnd),
        supabase.from("court_dates").select("id, cases!inner(firm_id)", { count: "exact", head: true })
          .eq("cases.firm_id", user!.firm_id!).eq("hearing_date", today),
        supabase.from("court_dates").select("id, cases!inner(firm_id)", { count: "exact", head: true })
          .eq("cases.firm_id", user!.firm_id!).eq("status", "adjourned"),
      ]);
      return {
        month: mo.count ?? 0, week: wk.count ?? 0,
        today: td.count ?? 0, adjourned: pn.count ?? 0,
      };
    },
  });
}

export function useCalendarMapByDate(year: number, month0: number) {
  const q = useCalendarMonth(year, month0);
  return useMemo(() => ({ ...q, data: q.data }), [q]);
}