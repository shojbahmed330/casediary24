import { useCallback, useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { usePortalAuth } from "../PortalAuthContext";
import i18n from "@/i18n";

/** Generate OTP */
export function useGenerateOTP() {
  return useMutation({
    mutationFn: async (phone: string) => {
      const { data, error } = await supabase.rpc("generate_portal_otp", { p_phone: phone });
      if (error) throw error;
      return data as { success: boolean; error?: string; client_id?: string; client_name?: string; otp_code?: string };
    },
  });
}

/** Verify OTP */
export function useVerifyOTP() {
  const { setClient } = usePortalAuth();
  return useMutation({
    mutationFn: async ({ phone, otp, device }: { phone: string; otp: string; device?: string }) => {
      const { data, error } = await supabase.rpc("verify_portal_otp", {
        p_phone: phone,
        p_otp: otp,
        p_device_info: device ?? null,
      });
      if (error) throw error;
      const res = data as any;
      if (res.success) {
        setClient({
          clientId: res.client_id,
          clientName: res.client_name,
          firmId: res.firm_id,
          firmName: res.firm_name ?? "",
          sessionToken: res.session_token,
          assignedLawyerId: res.assigned_lawyer_id ?? null,
        });
      }
      return res as { success: boolean; error?: string; attempts_left?: number };
    },
  });
}

/** Cases for current client */
export function usePortalCases() {
  const { client } = usePortalAuth();
  return useQuery({
    queryKey: ["portal-cases", client?.clientId],
    enabled: !!client,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cases")
        .select("id, case_title, case_number, status, court_name, case_type, updated_at, assigned_lawyer_id, court_dates(hearing_date, hearing_time, court_name, status)")
        .eq("client_id", client!.clientId)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map(mapCase);
    },
  });
}

export function usePortalCaseDetail(caseId: string | undefined) {
  const { client } = usePortalAuth();
  return useQuery({
    queryKey: ["portal-case", caseId],
    enabled: !!caseId && !!client,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cases")
        .select("*, court_dates(*), client_documents(*)")
        .eq("id", caseId!)
        .eq("client_id", client!.clientId)
        .maybeSingle();
      if (error) throw error;
      return data ? mapCase(data) : null;
    },
  });
}

export function usePortalHearings(caseId?: string) {
  const { client } = usePortalAuth();
  return useQuery({
    queryKey: ["portal-hearings", client?.clientId, caseId],
    enabled: !!client,
    queryFn: async () => {
      let q = supabase
        .from("court_dates")
        .select("*, cases!inner(id, case_title, client_id)")
        .eq("cases.client_id", client!.clientId)
        .order("hearing_date", { ascending: true });
      if (caseId) q = q.eq("case_id", caseId);
      const { data, error } = await q;
      if (error) throw error;
      const mapped = (data ?? []).map((h: any) => ({
        ...h,
        date_time: toDateTime(h.hearing_date, h.hearing_time),
        cases: h.cases ? { ...h.cases, title: h.cases.case_title } : h.cases,
      }));
      const now = Date.now();
      const upcoming = mapped.filter((h: any) => new Date(h.date_time).getTime() >= now);
      const past = mapped.filter((h: any) => new Date(h.date_time).getTime() < now).reverse();
      return { upcoming, past, all: mapped };
    },
  });
}

/** Map DB columns to the field names portal UI expects. */
function toDateTime(date?: string | null, time?: string | null): string {
  if (!date) return "";
  const t = time && /^\d{2}:\d{2}/.test(time) ? time : "00:00";
  return `${date}T${t.length === 5 ? `${t}:00` : t}`;
}
function mapCase(row: any) {
  const courtDates = Array.isArray(row.court_dates)
    ? row.court_dates.map((h: any) => ({
        ...h,
        date_time: toDateTime(h.hearing_date, h.hearing_time),
      }))
    : row.court_dates;
  return { ...row, title: row.case_title ?? row.title, court_dates: courtDates };
}

export function usePortalDocuments(caseId?: string) {
  const { client } = usePortalAuth();
  return useQuery({
    queryKey: ["portal-docs", client?.clientId, caseId],
    enabled: !!client,
    queryFn: async () => {
      let q = supabase
        .from("client_documents")
        .select("*")
        .eq("client_id", client!.clientId)
        .neq("is_deleted", true);
      if (caseId) q = q.eq("case_id", caseId);
      const { data, error } = await q.order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function usePortalDocumentFolders(caseId?: string) {
  const { client } = usePortalAuth();
  return useQuery({
    queryKey: ["portal-doc-folders", client?.clientId, caseId],
    enabled: !!client,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_documents")
        .select("category")
        .eq("client_id", client!.clientId)
        .neq("is_deleted", true);
      if (error) throw error;
      const categories = Array.from(new Set((data ?? []).map((d: any) => d.category || "other")));
      return categories;
    },
  });
}


export function usePortalInvoices() {
  const { client } = usePortalAuth();
  return useQuery({
    queryKey: ["portal-invoices", client?.clientId],
    enabled: !!client,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invoices")
        .select("*")
        .eq("client_id", client!.clientId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const list = data ?? [];
      const totalOutstanding = list.reduce((sum: number, inv: any) => sum + (Number(inv.balance_due ?? inv.amount ?? 0)), 0);
      return { invoices: list, totalOutstanding };
    },
  });
}

export function useClientMessages(caseId?: string | null) {
  const { client } = usePortalAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["portal-messages", client?.clientId, caseId ?? "general"],
    enabled: !!client,
    queryFn: async () => {
      let q = supabase
        .from("client_messages")
        .select("*")
        .eq("client_id", client!.clientId)
        .order("created_at", { ascending: true });
      if (caseId) q = q.eq("case_id", caseId);
      else q = q.is("case_id", null);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });

  useEffect(() => {
    if (!client) return;
    const ch = supabase
      .channel(`portal-msg-${client.clientId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "client_messages", filter: `client_id=eq.${client.clientId}` },
        () => qc.invalidateQueries({ queryKey: ["portal-messages", client.clientId] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [client, qc]);

  const sendMessage = useMutation({
    mutationFn: async (message: string) => {
      if (!client) throw new Error("no_session");
      const { error } = await supabase.from("client_messages").insert({
        client_id: client.clientId,
        firm_id: client.firmId,
        case_id: caseId ?? null,
        sender: "client",
        message,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["portal-messages", client?.clientId] }),
  });

  return { ...query, sendMessage };
}

export function usePortalUpload() {
  const { client } = usePortalAuth();
  const qc = useQueryClient();
  const [progress, setProgress] = useState(0);
  const [isSuccess, setIsSuccess] = useState(false);

  const upload = useCallback(
    async (opts: { file: File; documentName: string; category: string; caseId?: string | null }) => {
      if (!client) throw new Error("no_session");
      setIsSuccess(false);
      setProgress(10);
      const ts = Date.now();
      const path = `${client.firmId}/${client.clientId}/${ts}_${opts.file.name}`;
      const { error: upErr } = await supabase.storage
        .from("client-documents")
        .upload(path, opts.file, { upsert: false });
      if (upErr) throw upErr;
      setProgress(70);
      const { error: insErr } = await supabase.from("client_documents").insert({
        client_id: client.clientId,
        firm_id: client.firmId,
        case_id: opts.caseId ?? null,
        file_path: path,
        file_name: opts.file.name,
        file_size: opts.file.size,
        document_name: opts.documentName,
        category: opts.category,
        uploaded_by_client: true,
        hidden_by_client: false,
        is_firm_document: false,
      });
      if (insErr) throw insErr;

      // notify lawyer (best-effort)
      if (client.assignedLawyerId) {
        await supabase.from("notifications").insert({
          user_id: client.assignedLawyerId,
          type: "client_portal_activity",
          title: `${client.clientName} — ${i18n.t("portal.notif.documentUploaded", { defaultValue: "uploaded a document" })}`,
          body: opts.documentName,
          is_read: false,
        });
      }
      setProgress(100);
      setIsSuccess(true);
      qc.invalidateQueries({ queryKey: ["portal-docs"] });
    },
    [client, qc],
  );

  return { upload, progress, isSuccess, reset: () => { setProgress(0); setIsSuccess(false); } };
}

export function getPortalSignedUrl(path: string) {
  return supabase.storage.from("client-documents").createSignedUrl(path, 3600);
}