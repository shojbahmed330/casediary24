import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export type PlanRow = {
  key: "solo" | "team" | "enterprise";
  name: string;
  price_monthly_bdt: number;
  price_yearly_bdt: number;
  max_users: number;
  max_cases: number;
  max_storage_gb: number;
  max_ai_messages_per_month: number;
  features: string[];
  popular: boolean;
  sort_order: number;
};

export function usePlans() {
  return useQuery({
    queryKey: ["plans"],
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<PlanRow[]> => {
      const { data, error } = await supabase
        .from("plans")
        .select("*")
        .eq("active", true)
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as PlanRow[];
    },
  });
}