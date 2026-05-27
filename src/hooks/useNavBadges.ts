import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

export interface NavBadges {
  tasks: number;
  billing: number;
  calendar: number;
}

export function useNavBadges() {
  const { user } = useAuth();
  return useQuery<NavBadges>({
    queryKey: ["nav-badges", user?.firm_id, user?.id],
    enabled: !!user?.firm_id && !!user?.id && user.id !== "demo-user",
    refetchInterval: 5 * 60_000,
    staleTime: 60_000,
    queryFn: async () => {
      const fid = user!.firm_id!;
      const uid = user!.id;
      const today = new Date().toISOString().split("T")[0];
      const [tasksR, billingR, calR] = await Promise.all([
        supabase
          .from("tasks")
          .select("id", { head: true, count: "exact" })
          .eq("firm_id", fid)
          .eq("assigned_to", uid)
          .in("status", ["todo", "in_progress"])
          .lte("due_date", today),
        supabase
          .from("invoices")
          .select("id", { head: true, count: "exact" })
          .eq("firm_id", fid)
          .eq("status", "overdue"),
        supabase
          .from("court_dates")
          .select("id", { head: true, count: "exact" })
          .eq("firm_id", fid)
          .eq("hearing_date", today)
          .neq("status", "completed"),
      ]);
      return {
        tasks: tasksR.count ?? 0,
        billing: billingR.count ?? 0,
        calendar: calR.count ?? 0,
      };
    },
  });
}

export function badgeFor(path: string, b?: NavBadges): number {
  if (!b) return 0;
  if (path === "/tasks") return b.tasks;
  if (path === "/billing") return b.billing;
  if (path === "/calendar") return b.calendar;
  return 0;
}