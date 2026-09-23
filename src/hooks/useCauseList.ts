import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { logActivity } from "@/utils/logActivity";
import type { CauseListEntry } from "@/lib/causeList.functions";

export interface CaseLite {
  id: string;
  case_title: string;
  case_number: string | null;
  court_name: string | null;
}

export interface MatchedEntry {
  entry: CauseListEntry;
  match: CaseLite | null;
  /** exact = normalised case number identical, fuzzy = digits+year identical */
  confidence: "exact" | "fuzzy" | "none";
}

/** Strip punctuation/words so "Writ Petition No. 1234 of 2023" ≈ "W.P. 1234/2023". */
export function normalizeCaseNumber(input?: string | null): string {
  if (!input) return "";
  const bnDigits = "০১২৩৪৫৬৭৮৯";
  return input
    .replace(/[০-৯]/g, (d) => String(bnDigits.indexOf(d)))
    .toLowerCase()
    .replace(/\b(no|nos|number|নং|নাম্বার|of|সন|সাল)\b/g, " ")
    .replace(/[^a-z0-9\u0980-\u09FF]+/g, "");
}

/** Just the numeric core: "1234" + "2023" → "1234-2023". */
function numericKey(input?: string | null): string {
  const n = normalizeCaseNumber(input).match(/\d+/g);
  if (!n || n.length === 0) return "";
  const year = n.find((x) => x.length === 4 && /^(19|20)\d\d$/.test(x));
  const serial = n.find((x) => x !== year) ?? "";
  if (!serial) return "";
  return `${serial}-${year ?? ""}`;
}

/** All cases of the firm, lightweight — used to match cause-list rows. */
export function useCasesLite() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["cases-lite", user?.firm_id],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    staleTime: 60_000,
    queryFn: async (): Promise<CaseLite[]> => {
      const { data, error } = await supabase
        .from("cases")
        .select("id, case_title, case_number, court_name")
        .eq("firm_id", user!.firm_id!)
        .eq("is_archived", false);
      if (error) throw error;
      return (data ?? []) as CaseLite[];
    },
  });
}

export function matchEntries(entries: CauseListEntry[], cases: CaseLite[]): MatchedEntry[] {
  const exact = new Map<string, CaseLite>();
  const fuzzy = new Map<string, CaseLite>();
  for (const c of cases) {
    const n = normalizeCaseNumber(c.case_number);
    if (n && !exact.has(n)) exact.set(n, c);
    const k = numericKey(c.case_number);
    if (k && !fuzzy.has(k)) fuzzy.set(k, c);
  }
  return entries.map((entry) => {
    const n = normalizeCaseNumber(entry.case_number);
    const hit = n ? exact.get(n) : undefined;
    if (hit) return { entry, match: hit, confidence: "exact" as const };
    const k = numericKey(entry.case_number);
    const f = k ? fuzzy.get(k) : undefined;
    if (f) return { entry, match: f, confidence: "fuzzy" as const };
    return { entry, match: null, confidence: "none" as const };
  });
}

function isMissingColumn(err: any) {
  const msg = `${err?.message ?? ""} ${err?.code ?? ""}`;
  return /42703|PGRST204|column .* does not exist/i.test(msg);
}

export interface ApplyPayload {
  rows: { caseId: string; entry: CauseListEntry }[];
  source?: string;
  fileName?: string | null;
  listDate?: string | null;
  rawText?: string | null;
  entryCount?: number;
  matchedCount?: number;
}

export function useApplyCauseList() {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ApplyPayload) => {
      const firmId = user?.firm_id ?? null;
      let applied = 0;

      for (const { caseId, entry } of payload.rows) {
        const hearingDate = entry.hearing_date;
        if (!hearingDate) continue;

        const extras = {
          serial_no: entry.serial_no,
          cause_list_source: payload.source ?? "manual",
          cause_list_synced_at: new Date().toISOString(),
        };
        const base = {
          case_id: caseId,
          firm_id: firmId,
          hearing_date: hearingDate,
          court_name: entry.court_name,
          purpose: entry.purpose,
          order_passed: entry.order_text,
        };

        // Existing hearing on that date? update it; otherwise insert.
        const { data: existing } = await supabase
          .from("court_dates")
          .select("id")
          .eq("case_id", caseId)
          .eq("hearing_date", hearingDate)
          .limit(1);

        const write = async (withExtras: boolean) => {
          const body: Record<string, unknown> = withExtras ? { ...base, ...extras } : { ...base };
          if (existing && existing.length > 0) {
            const { case_id: _c, firm_id: _f, ...patch } = body as any;
            return supabase.from("court_dates").update(patch).eq("id", existing[0].id);
          }
          return supabase.from("court_dates").insert({ ...body, status: "scheduled" });
        };

        let res = await write(true);
        if (res.error && isMissingColumn(res.error)) res = await write(false);
        if (res.error) throw res.error;

        // Adjourned / next date → schedule it too.
        if (entry.next_date && entry.next_date !== hearingDate) {
          const { data: nextExisting } = await supabase
            .from("court_dates")
            .select("id")
            .eq("case_id", caseId)
            .eq("hearing_date", entry.next_date)
            .limit(1);
          if (!nextExisting || nextExisting.length === 0) {
            await supabase.from("court_dates").insert({
              case_id: caseId,
              firm_id: firmId,
              hearing_date: entry.next_date,
              court_name: entry.court_name,
              status: "scheduled",
            });
          }
        }

        if (entry.order_text) {
          await supabase.from("case_notes").insert({
            case_id: caseId,
            firm_id: firmId,
            content: `[Cause list ${hearingDate}${entry.serial_no ? ` • Sl. ${entry.serial_no}` : ""}]\n${entry.order_text}`,
            created_by: user?.id && user.id !== "demo-user" ? user.id : null,
          });
        }

        applied++;
      }

      if (firmId) {
        await supabase
          .from("cause_list_imports")
          .insert({
            firm_id: firmId,
            source: payload.source ?? "manual",
            file_name: payload.fileName ?? null,
            list_date: payload.listDate ?? null,
            entry_count: payload.entryCount ?? payload.rows.length,
            matched_count: payload.matchedCount ?? payload.rows.length,
            applied_count: applied,
            raw_text: (payload.rawText ?? "").slice(0, 20_000) || null,
            created_by: user?.id && user.id !== "demo-user" ? user.id : null,
          })
          .then(undefined, () => undefined);
      }

      if (firmId && user?.id && user.id !== "demo-user") {
        await logActivity({
          firmId,
          userId: user.id,
          actionType: "cause_list_import",
          entityType: "case",
          entityId: payload.rows[0]?.caseId,
          description: `Cause list applied to ${applied} case(s)`,
        }).catch(() => undefined);
      }


      return applied;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cases-list"] });
      qc.invalidateQueries({ queryKey: ["calendar"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["upcoming-hearings"] });
    },
  });
}

/** Past imports — history table on the cause-list page. */
export function useCauseListImports() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["cause-list-imports", user?.firm_id],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cause_list_imports")
        .select("id, source, file_name, list_date, entry_count, matched_count, applied_count, created_at")
        .eq("firm_id", user!.firm_id!)
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) return [];
      return data ?? [];
    },
  });
}
