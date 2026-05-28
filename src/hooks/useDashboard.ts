import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

export interface DashboardSummary {
  active_cases: number;
  total_clients: number;
  today_hearings: number;
  week_hearings: number;
  pending_tasks: number;
  overdue_tasks: number;
  unpaid_invoices: number | null;
  month_income: number | null;
}

const EMPTY: DashboardSummary = {
  active_cases: 0, total_clients: 0, today_hearings: 0, week_hearings: 0,
  pending_tasks: 0, overdue_tasks: 0, unpaid_invoices: 0, month_income: 0,
};

function todayISO() {
  return new Date().toISOString().split("T")[0];
}
function inDaysISO(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().split("T")[0];
}

export function useDashboardSummary() {
  const { user } = useAuth();
  return useQuery<DashboardSummary>({
    queryKey: ["dashboard-summary", user?.firm_id, user?.id],
    enabled: !!user?.firm_id && !!user?.id && user.id !== "demo-user",
    retry: false,
    staleTime: 1000 * 60 * 2,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_dashboard_summary", {
        p_firm_id: user!.firm_id,
        p_user_id: user!.id,
      });
      if (error) return EMPTY;
      return { ...EMPTY, ...(data as DashboardSummary) };
    },
  });
}

export function useTodayHearings() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["today-hearings", user?.firm_id],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    staleTime: 1000 * 60,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("court_dates")
        .select("id, hearing_date, hearing_time, court_name, court_room, hearing_type, status, outcome_notes, cases(id, case_title, clients(full_name))")
        .eq("firm_id", user!.firm_id!)
        .eq("hearing_date", todayISO())
        .order("hearing_time", { ascending: true });
      if (error) return [];
      return data ?? [];
    },
  });
}

export function useUpcomingHearings(days = 7) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["upcoming-hearings", user?.firm_id, days],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("court_dates")
        .select("id, hearing_date, court_name, hearing_type, cases(id, case_title)")
        .eq("firm_id", user!.firm_id!)
        .gt("hearing_date", todayISO())
        .lte("hearing_date", inDaysISO(days))
        .order("hearing_date", { ascending: true })
        .limit(5);
      if (error) return [];
      return data ?? [];
    },
  });
}

export function useRecentCases(limit = 4) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["recent-cases", user?.firm_id, limit],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cases")
        .select("id, case_title, status, priority, court_name, clients(full_name)")
        .eq("firm_id", user!.firm_id!)
        .order("updated_at", { ascending: false })
        .limit(limit);
      if (error) return [];
      return data ?? [];
    },
  });
}

export function useMyTasks() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-tasks", user?.id],
    enabled: !!user?.id && user.id !== "demo-user",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("id, title, priority, status, due_date, cases(id, case_title)")
        .eq("assigned_to", user!.id)
        .in("status", ["todo", "in_progress"])
        .order("due_date", { ascending: true })
        .limit(5);
      if (error) return [];
      return data ?? [];
    },
  });
}

export function useActivityFeed() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["activity-feed", user?.firm_id],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    staleTime: 1000 * 30,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("activity_log")
        .select("id, action_type, entity_type, entity_id, entity_name, description, created_at, user_profiles(full_name, avatar_url)")
        .eq("firm_id", user!.firm_id!)
        .order("created_at", { ascending: false })
        .limit(8);
      if (error) return [];
      return data ?? [];
    },
  });
}

export function useCompleteTask() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (taskId: string) => {
      const { error } = await supabase
        .from("tasks")
        .update({ status: "done", completed_at: new Date().toISOString() })
        .eq("id", taskId);
      if (error) throw error;
      if (user?.firm_id) {
        await supabase.from("activity_log").insert({
          firm_id: user.firm_id,
          user_id: user.id,
          action_type: "task_completed",
          entity_type: "task",
          entity_id: taskId,
        });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-tasks"] });
      qc.invalidateQueries({ queryKey: ["dashboard-summary"] });
      qc.invalidateQueries({ queryKey: ["activity-feed"] });
    },
  });
}

export function useInvalidateDashboard() {
  const qc = useQueryClient();
  return () => {
    ["dashboard-summary", "today-hearings", "upcoming-hearings", "recent-cases", "my-tasks", "activity-feed"].forEach(
      (k) => qc.invalidateQueries({ queryKey: [k] }),
    );
  };
}