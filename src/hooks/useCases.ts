import {
  useInfiniteQuery, useMutation, useQuery, useQueryClient,
} from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { logActivity } from "@/utils/logActivity";
import { createNotification } from "@/utils/createNotification";

export type CaseStatus =
  | "active" | "pending" | "hearing" | "judgement_pending"
  | "won" | "lost" | "settled" | "withdrawn" | "archived";

export type CasePriority = "low" | "normal" | "high" | "urgent";

export interface CaseRow {
  id: string;
  firm_id: string;
  client_id: string | null;
  case_title: string;
  case_number: string | null;
  case_type: string | null;
  court_name: string | null;
  bench_number: string | null;
  filing_date: string | null;
  status: CaseStatus;
  priority: CasePriority | null;
  assigned_lawyer_id: string | null;
  opposite_party: string | null;
  opposite_lawyer: string | null;
  opposite_lawyer_phone: string | null;
  judge_name: string | null;
  act_section: string | null;
  relief_sought: string | null;
  case_value: number | null;
  fee_type: string | null;
  agreed_fee: number | null;
  tags: string[] | null;
  description: string | null;
  is_archived: boolean | null;
  won_date: string | null;
  closed_notes: string | null;
  created_at: string;
  updated_at: string | null;
}

export type CaseListFilter =
  | "all" | "active" | "hearing" | "judgement_pending" | "won" | "lost" | "settled" | "mine";
export type CaseSort = "recent" | "next_hearing" | "filing" | "name_asc" | "priority";

const PAGE = 20;

export function useCasesList(args: {
  search: string;
  filter: CaseListFilter;
  sort: CaseSort;
}) {
  const { user } = useAuth();
  const { search, filter, sort } = args;
  return useInfiniteQuery({
    queryKey: ["cases-list", user?.firm_id, user?.id, search, filter, sort],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    initialPageParam: 0,
    getNextPageParam: (last: any, all: any[]) =>
      last.length === PAGE ? all.length * PAGE : undefined,
    queryFn: async ({ pageParam = 0 }) => {
      let q = supabase
        .from("cases")
        .select("*, clients(id,full_name,avatar_url,phone), user_profiles!cases_assigned_lawyer_id_fkey(id,full_name,avatar_url)")
        .eq("firm_id", user!.firm_id!);
      if (search.trim()) {
        const s = `%${search.trim()}%`;
        q = q.or(
          `case_title.ilike.${s},case_number.ilike.${s},opposite_party.ilike.${s}`,
        );
      }
      if (filter === "active") q = q.eq("status", "active");
      else if (filter === "hearing") q = q.eq("status", "hearing");
      else if (filter === "judgement_pending") q = q.eq("status", "judgement_pending");
      else if (filter === "won") q = q.eq("status", "won");
      else if (filter === "lost") q = q.eq("status", "lost");
      else if (filter === "settled") q = q.in("status", ["settled", "withdrawn"]);
      else if (filter === "mine") q = q.eq("assigned_lawyer_id", user!.id);

      if (sort === "name_asc") q = q.order("case_title", { ascending: true });
      else if (sort === "filing") q = q.order("filing_date", { ascending: false });
      else if (sort === "priority") q = q.order("priority", { ascending: false });
      else q = q.order("updated_at", { ascending: false, nullsFirst: false });

      q = q.range(pageParam, pageParam + PAGE - 1);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });
}

export function useCasesStats() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["cases-stats", user?.firm_id],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    queryFn: async () => {
      const fid = user!.firm_id!;
      const weekFrom = new Date(); const weekTo = new Date();
      weekTo.setDate(weekTo.getDate() + 7);
      const monthStart = new Date(); monthStart.setDate(1);
      const [active, weekHearings, pending, wonMonth] = await Promise.all([
        supabase.from("cases").select("id", { head: true, count: "exact" }).eq("firm_id", fid).eq("status", "active"),
        supabase.from("court_dates").select("id, cases!inner(firm_id)", { head: true, count: "exact" })
          .eq("cases.firm_id", fid)
          .gte("hearing_date", weekFrom.toISOString().slice(0, 10))
          .lte("hearing_date", weekTo.toISOString().slice(0, 10)),
        supabase.from("cases").select("id", { head: true, count: "exact" }).eq("firm_id", fid).eq("status", "judgement_pending"),
        supabase.from("cases").select("id", { head: true, count: "exact" }).eq("firm_id", fid).eq("status", "won")
          .gte("won_date", monthStart.toISOString().slice(0, 10)),
      ]);
      return {
        active: active.count ?? 0,
        weekHearings: weekHearings.count ?? 0,
        pending: pending.count ?? 0,
        wonMonth: wonMonth.count ?? 0,
      };
    },
  });
}

export const KANBAN_COLUMNS: { status: CaseStatus; key: string }[] = [
  { status: "active", key: "new" },
  { status: "pending", key: "running" },
  { status: "hearing", key: "hearing" },
  { status: "judgement_pending", key: "judgement" },
  { status: "won", key: "won" },
  { status: "settled", key: "settled" },
];

export function useCasesKanban() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["cases-kanban", user?.firm_id],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cases")
        .select("id, case_title, case_number, status, priority, court_name, client_id, assigned_lawyer_id, clients(full_name,avatar_url), user_profiles!cases_assigned_lawyer_id_fkey(full_name,avatar_url)")
        .eq("firm_id", user!.firm_id!)
        .neq("is_archived", true)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      const grouped: Record<string, any[]> = {};
      for (const col of KANBAN_COLUMNS) grouped[col.status] = [];
      for (const row of data ?? []) {
        if (grouped[row.status]) grouped[row.status].push(row);
        else if (row.status === "withdrawn") grouped["settled"].push(row);
      }
      return grouped;
    },
  });
}

export function useCaseDetail(caseId: string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["case", caseId],
    enabled: !!caseId && !!user?.firm_id && user.id !== "demo-user",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cases")
        .select("*, clients(id,full_name,avatar_url,phone,district), user_profiles!cases_assigned_lawyer_id_fkey(id,full_name,role,avatar_url)")
        .eq("id", caseId!)
        .single();
      if (error) throw error;
      const { data: summary } = await supabase.rpc("get_case_summary", { p_case_id: caseId });
      return {
        case: data as any,
        summary: (summary ?? {
          total_hearings: 0, completed_hearings: 0, next_hearing: null,
          last_hearing: null, document_count: 0, task_count: 0, days_since_filing: 0,
        }) as any,
      };
    },
  });
}

export function useCaseHearings(caseId: string | undefined) {
  return useQuery({
    queryKey: ["case-hearings", caseId],
    enabled: !!caseId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("court_dates")
        .select("*")
        .eq("case_id", caseId!)
        .order("hearing_date", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useCaseNotes(caseId: string | undefined) {
  return useQuery({
    queryKey: ["case-notes", caseId],
    enabled: !!caseId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("case_notes")
        .select("*, author:user_profiles!case_notes_created_by_fkey(id,full_name,role,avatar_url)")
        .eq("case_id", caseId!)
        .order("pinned", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useCaseTeam(caseId: string | undefined) {
  return useQuery({
    queryKey: ["case-team", caseId],
    enabled: !!caseId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("case_team")
        .select("*, user_profiles(id,full_name,role,avatar_url)")
        .eq("case_id", caseId!);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useCaseActivity(caseId: string | undefined) {
  return useQuery({
    queryKey: ["case-activity", caseId],
    enabled: !!caseId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("activity_log")
        .select("*, user_profiles(full_name,avatar_url)")
        .eq("entity_id", caseId!)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useFirmClients() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["firm-clients-lite", user?.firm_id],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clients")
        .select("id,full_name,phone,avatar_url")
        .eq("firm_id", user!.firm_id!)
        .order("full_name");
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useSaveCase() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: Partial<CaseRow> & {
      id?: string;
      team?: { user_id: string; role_in_case: string }[];
      first_hearing_date?: string | null;
    }) => {
      if (!user?.firm_id) throw new Error("No firm");
      const { team, first_hearing_date, ...rest } = payload as any;
      const data = { ...rest, firm_id: user.firm_id };
      let caseId = payload.id;
      if (caseId) {
        const { id, ...patch } = data;
        const { error } = await supabase.from("cases").update(patch).eq("id", id);
        if (error) throw error;
        await logActivity({
          firmId: user.firm_id, userId: user.id,
          actionType: "case_updated", entityType: "case",
          entityId: id, entityName: payload.case_title,
        });
      } else {
        const { data: row, error } = await supabase.from("cases").insert(data).select("id").single();
        if (error) throw error;
        caseId = row.id;
        await logActivity({
          firmId: user.firm_id, userId: user.id,
          actionType: "case_created", entityType: "case",
          entityId: caseId, entityName: payload.case_title,
        });
      }
      if (team && team.length && !payload.id) {
        await supabase.from("case_team").insert(
          team.map((m: { user_id: string; role_in_case: string }) => ({
            case_id: caseId, user_id: m.user_id, role_in_case: m.role_in_case, added_by: user.id,
          })),
        );
      }
      if (first_hearing_date && !payload.id) {
        await supabase.from("court_dates").insert({
          case_id: caseId,
          hearing_date: first_hearing_date,
          court_name: data.court_name,
          status: "scheduled",
          hearing_type: "initial",
        });
      }
      return { id: caseId! };
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["cases-list"] });
      qc.invalidateQueries({ queryKey: ["cases-kanban"] });
      qc.invalidateQueries({ queryKey: ["cases-stats"] });
      qc.invalidateQueries({ queryKey: ["case", res.id] });
    },
  });
}

export function useChangeCaseStatus() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (args: {
      id: string;
      status: CaseStatus;
      closed_notes?: string;
      won_date?: string | null;
    }) => {
      const patch: any = { status: args.status };
      if (args.closed_notes !== undefined) patch.closed_notes = args.closed_notes;
      if (args.won_date !== undefined) patch.won_date = args.won_date;
      if (args.status === "archived") {
        patch.is_archived = true;
        patch.archived_at = new Date().toISOString();
      }
      const { error } = await supabase.from("cases").update(patch).eq("id", args.id);
      if (error) throw error;
      if (user?.firm_id) {
        await logActivity({
          firmId: user.firm_id, userId: user.id,
          actionType: args.status === "won" ? "case_won" :
            args.status === "lost" ? "case_lost" : "case_status_changed",
          entityType: "case", entityId: args.id,
          metadata: { status: args.status },
        });
        const { data: c } = await supabase
          .from("cases")
          .select("case_title, assigned_lawyer_id")
          .eq("id", args.id)
          .maybeSingle();
        const recipient = (c as any)?.assigned_lawyer_id ?? user.id;
        await createNotification({
          firmId: user.firm_id,
          recipientId: recipient,
          type: "case_status_changed",
          title: "⚖️ কেসের স্ট্যাটাস আপডেট",
          body: `${(c as any)?.case_title ?? ""} → ${args.status}`,
          entityType: "case",
          entityId: args.id,
          actionUrl: `/cases/${args.id}`,
        });
      }
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["cases-list"] });
      qc.invalidateQueries({ queryKey: ["cases-kanban"] });
      qc.invalidateQueries({ queryKey: ["cases-stats"] });
      qc.invalidateQueries({ queryKey: ["case", vars.id] });
      qc.invalidateQueries({ queryKey: ["case-activity", vars.id] });
    },
  });
}

export function useAddHearing(caseId: string) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: any) => {
      const { data, error } = await supabase.from("court_dates").insert({
        ...payload, case_id: caseId, status: payload.status ?? "scheduled",
      }).select("id").single();
      if (error) throw error;
      if (user?.firm_id) {
        await logActivity({
          firmId: user.firm_id, userId: user.id,
          actionType: "court_date_added", entityType: "case", entityId: caseId,
          metadata: { hearing_id: data.id, date: payload.hearing_date },
        });
      }
      return data.id as string;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["case-hearings", caseId] });
      qc.invalidateQueries({ queryKey: ["case", caseId] });
      qc.invalidateQueries({ queryKey: ["case-activity", caseId] });
    },
  });
}

export function useUpdateHearing(caseId: string) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (args: { id: string; patch: any; nextHearing?: any }) => {
      const { error } = await supabase.from("court_dates").update(args.patch).eq("id", args.id);
      if (error) throw error;
      if (args.nextHearing?.hearing_date) {
        const { error: insErr } = await supabase.from("court_dates").insert({
          ...args.nextHearing,
          case_id: caseId,
          status: "scheduled",
          firm_id: user?.firm_id ?? null,
        });
        if (insErr) throw insErr;
      }
      if (user?.firm_id) {
        await logActivity({
          firmId: user.firm_id, userId: user.id,
          actionType: "hearing_outcome_recorded", entityType: "case", entityId: caseId,
          metadata: { hearing_id: args.id },
        });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["case-hearings", caseId] });
      qc.invalidateQueries({ queryKey: ["case", caseId] });
      qc.invalidateQueries({ queryKey: ["case-activity", caseId] });
    },
  });
}

export function useAddCaseNote(caseId: string) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (args: {
      content: string; note_type: string; is_private: boolean; hearing_id?: string | null;
    }) => {
      if (!user?.firm_id) throw new Error("No firm");
      const { error } = await supabase.from("case_notes").insert({
        firm_id: user.firm_id, case_id: caseId, created_by: user.id,
        content: args.content, note_type: args.note_type,
        is_private: args.is_private, hearing_id: args.hearing_id ?? null,
      });
      if (error) throw error;
      await logActivity({
        firmId: user.firm_id, userId: user.id,
        actionType: "note_added", entityType: "case", entityId: caseId,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["case-notes", caseId] });
      qc.invalidateQueries({ queryKey: ["case-activity", caseId] });
    },
  });
}

export function useDeleteCaseNote(caseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("case_notes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["case-notes", caseId] }),
  });
}

export function useTogglePinCaseNote(caseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { id: string; pinned: boolean }) => {
      const { error } = await supabase.from("case_notes").update({ pinned: args.pinned }).eq("id", args.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["case-notes", caseId] }),
  });
}

export function useAddTeamMember(caseId: string) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (args: { user_id: string; role_in_case: string }) => {
      const { error } = await supabase.from("case_team").insert({
        case_id: caseId, user_id: args.user_id, role_in_case: args.role_in_case, added_by: user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["case-team", caseId] }),
  });
}

export function useRemoveTeamMember(caseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("case_team").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["case-team", caseId] }),
  });
}

export const CASE_TYPES = [
  "criminal","civil","family","land","commercial","labor","constitution","tax","cheque","other",
];

export const COURT_DEFAULTS = [
  "supreme_appellate","supreme_high","dhaka_judge","chittagong_judge","sylhet_judge",
  "rajshahi_judge","khulna_judge","barisal_judge","mymensingh_judge","comilla_judge","other",
];