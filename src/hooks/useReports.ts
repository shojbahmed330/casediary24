import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

const STALE = 10 * 60 * 1000;

type Range = { start: string; end: string };

function useReportRPC<T = any>(fn: string, range: Range, enabled = true) {
  const { profile } = useAuth();
  const firmId = profile?.firm_id ?? null;
  return useQuery<T>({
    queryKey: [fn, firmId, range.start, range.end],
    enabled: !!firmId && enabled,
    staleTime: STALE,
    queryFn: async () => {
      const { data, error } = await supabase.rpc(fn, {
        p_firm_id: firmId,
        p_start_date: range.start,
        p_end_date: range.end,
      });
      if (error) throw error;
      return (data ?? {}) as T;
    },
  });
}

export type FinancialReport = {
  total_billed: number;
  total_collected: number;
  total_outstanding: number;
  overdue_count: number;
  collection_rate: number;
  monthly_breakdown: Array<{ month_label: string; collected: number; billed: number }>;
  by_payment_method: Array<{ method: string; amount: number; count: number }>;
  top_clients_by_payment: Array<{ client_name: string; total_paid: number }>;
  overdue_list: Array<{ invoice_id: string; invoice_number: string; client_name: string; client_phone: string | null; amount: number; due_date: string; days_overdue: number }>;
};

export type CaseReport = {
  total_cases: number;
  active_cases: number;
  closed_this_period: number;
  win_rate: number;
  by_status: Array<{ status: string; count: number }>;
  by_case_type: Array<{ type: string; count: number; won: number }>;
  by_court: Array<{ court: string; count: number }>;
  monthly_new_cases: Array<{ month: string; count: number }>;
  avg_case_duration_days: number;
  by_lawyer: Array<{ lawyer_name: string; total: number; active: number; won: number; lost: number }>;
};

export type HearingReport = {
  total_hearings: number;
  completed: number;
  adjourned: number;
  upcoming: number;
  adjournment_rate: number;
  by_court: Array<{ court: string; count: number }>;
  by_day_of_week: Array<{ day_num: number; count: number }>;
  monthly_hearings: Array<{ month: string; total: number; completed: number; adjourned: number }>;
  heatmap: Array<{ date: string; count: number }>;
};

export type TeamReport = {
  members: Array<{
    user_id: string;
    name: string;
    role: string;
    cases_active: number;
    cases_closed: number;
    tasks_completed: number;
    tasks_on_time: number;
    hearings_attended: number;
    docs_uploaded: number;
    revenue_collected: number;
  }>;
  activity_heatmap: Array<{ date: string; count: number }>;
};

export type ClientReport = {
  total_clients: number;
  new_this_period: number;
  with_active_cases: number;
  portal_enabled: number;
  top_by_cases: Array<{ client_name: string; case_count: number; active_cases: number }>;
  by_district: Array<{ district: string; count: number }>;
  monthly_new: Array<{ month: string; count: number }>;
  retention_rate: number;
};

export function useFinancialReport(range: Range, enabled = true) {
  return useReportRPC<FinancialReport>("get_financial_report", range, enabled);
}
export function useCaseReport(range: Range, enabled = true) {
  return useReportRPC<CaseReport>("get_case_report", range, enabled);
}
export function useHearingReport(range: Range, enabled = true) {
  return useReportRPC<HearingReport>("get_hearing_report", range, enabled);
}
export function useTeamReport(range: Range, enabled = true) {
  return useReportRPC<TeamReport>("get_team_report", range, enabled);
}
export function useClientReport(range: Range, enabled = true) {
  return useReportRPC<ClientReport>("get_client_report", range, enabled);
}