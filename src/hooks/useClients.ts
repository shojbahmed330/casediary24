import {
  useInfiniteQuery, useMutation, useQuery, useQueryClient,
} from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { logActivity } from "@/utils/logActivity";
import { sendEmail, brandedEmail } from "@/lib/email/send";

export interface ClientRow {
  id: string;
  firm_id: string;
  full_name: string;
  phone: string | null;
  phone2: string | null;
  email: string | null;
  nid_number: string | null;
  gender: string | null;
  date_of_birth: string | null;
  occupation: string | null;
  address: string | null;
  district: string | null;
  thana: string | null;
  father_name: string | null;
  mother_name: string | null;
  relation_type: string | null;
  referred_by: string | null;
  case_types: string[] | null;
  assigned_lawyer_id: string | null;
  retainer_amount: number | null;
  portal_enabled: boolean | null;
  portal_phone: string | null;
  portal_invite_token: string | null;
  portal_last_login: string | null;
  tags: string[] | null;
  is_vip: boolean | null;
  avatar_url: string | null;
  status: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface ClientSummary {
  active_cases: number;
  total_cases: number;
  next_hearing: string | null;
  total_billed: number;
  total_paid: number;
  document_count: number;
  last_activity: string | null;
}

export type FilterKey = "all" | "active" | "inactive" | "vip" | "portal" | "mine";
export type SortKey = "name_asc" | "name_desc" | "recent" | "activity" | "cases";

const PAGE = 20;

/** 1. Paginated client list with search + filter + sort. */
export function useClientsList(args: {
  search: string;
  filter: FilterKey;
  sort: SortKey;
}) {
  const { user } = useAuth();
  const { search, filter, sort } = args;
  return useInfiniteQuery({
    queryKey: ["clients-list", user?.firm_id, user?.id, search, filter, sort],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    initialPageParam: 0,
    getNextPageParam: (last: any, all: any[]) =>
      last.length === PAGE ? all.length * PAGE : undefined,
    queryFn: async ({ pageParam = 0 }) => {
      let q = supabase
        .from("clients")
        .select("*", { count: "exact" })
        .eq("firm_id", user!.firm_id!);
      if (search.trim()) {
        const s = `%${search.trim()}%`;
        q = q.or(
          `full_name.ilike.${s},phone.ilike.${s},email.ilike.${s},nid_number.ilike.${s}`,
        );
      }
      if (filter === "active") q = q.eq("status", "active");
      if (filter === "inactive") q = q.eq("status", "inactive");
      if (filter === "vip") q = q.eq("is_vip", true);
      if (filter === "portal") q = q.eq("portal_enabled", true);
      if (filter === "mine") q = q.eq("assigned_lawyer_id", user!.id);
      if (sort === "name_asc") q = q.order("full_name", { ascending: true });
      else if (sort === "name_desc") q = q.order("full_name", { ascending: false });
      else if (sort === "activity") q = q.order("updated_at", { ascending: false });
      else q = q.order("created_at", { ascending: false });
      q = q.range(pageParam, pageParam + PAGE - 1);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as ClientRow[];
    },
  });
}

/** Lightweight stats for the list page header. */
export function useClientStats() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["client-stats", user?.firm_id],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    queryFn: async () => {
      const fid = user!.firm_id!;
      const [total, withCases, withDues] = await Promise.all([
        supabase.from("clients").select("id", { head: true, count: "exact" }).eq("firm_id", fid).neq("status", "archived"),
        supabase.from("cases").select("client_id", { head: true, count: "exact" }).eq("firm_id", fid).eq("status", "active"),
        supabase.from("invoices").select("id", { head: true, count: "exact" }).eq("firm_id", fid).neq("status", "paid"),
      ]);
      return { total: total.count ?? 0, activeCases: withCases.count ?? 0, dues: withDues.count ?? 0 };
    },
  });
}

/** 2. Single client detail with derived summary. */
export function useClientDetail(clientId: string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["client", clientId],
    enabled: !!clientId && !!user?.firm_id && user.id !== "demo-user",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clients")
        .select("*, user_profiles!clients_assigned_lawyer_id_fkey(id,full_name,role,avatar_url)")
        .eq("id", clientId!)
        .single();
      if (error) throw error;
      const { data: summary } = await supabase.rpc("get_client_summary", {
        p_client_id: clientId,
        p_firm_id: user!.firm_id!,
      });
      return {
        client: data as ClientRow & {
          user_profiles?: { id: string; full_name: string; role: string; avatar_url: string | null } | null;
        },
        summary: (summary ?? {
          active_cases: 0, total_cases: 0, next_hearing: null,
          total_billed: 0, total_paid: 0, document_count: 0, last_activity: null,
        }) as ClientSummary,
      };
    },
  });
}

/** 3. Cases for a client. */
export function useClientCases(clientId: string | undefined) {
  return useQuery({
    queryKey: ["client-cases", clientId],
    enabled: !!clientId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cases")
        .select("id, case_title, case_number, status, priority, court_name, court_dates(hearing_date,status)")
        .eq("client_id", clientId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** 4. Documents for a client (grouped by category). */
export function useClientDocuments(clientId: string | undefined) {
  return useQuery({
    queryKey: ["client-documents", clientId],
    enabled: !!clientId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_documents")
        .select("*, uploader:user_profiles!client_documents_uploaded_by_user_id_fkey(id,full_name,role)")
        .eq("client_id", clientId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const docs = (data ?? []) as any[];
      const grouped: Record<string, any[]> = {};
      for (const d of docs) {
        const k = d.category ?? "general";
        (grouped[k] ||= []).push(d);
      }
      return { documents: docs, grouped };
    },
  });
}

/** 5. Notes for a client. */
export function useClientNotes(clientId: string | undefined) {
  return useQuery({
    queryKey: ["client-notes", clientId],
    enabled: !!clientId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_notes")
        .select("*, author:user_profiles!client_notes_created_by_fkey(id,full_name,role,avatar_url)")
        .eq("client_id", clientId!)
        .order("pinned", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Activity log for a client. */
export function useClientActivity(clientId: string | undefined) {
  return useQuery({
    queryKey: ["client-activity", clientId],
    enabled: !!clientId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("activity_log")
        .select("*, user_profiles(full_name,avatar_url)")
        .eq("entity_id", clientId!)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Invoices for a client (used in billing tab). */
export function useClientInvoices(clientId: string | undefined) {
  return useQuery({
    queryKey: ["client-invoices", clientId],
    enabled: !!clientId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invoices")
        .select("id,invoice_number,amount,paid_amount,status,description,created_at")
        .eq("client_id", clientId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Lawyers in the firm (for assigned_lawyer dropdown). */
export function useFirmLawyers() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["firm-lawyers", user?.firm_id],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_profiles")
        .select("id,full_name,role,avatar_url")
        .eq("firm_id", user!.firm_id!)
        .in("role", ["owner", "senior_lawyer", "junior_lawyer"]);
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** 6 + 7. Add or update client. */
export function useSaveClient() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: Partial<ClientRow> & { id?: string }) => {
      if (!user?.firm_id) throw new Error("No firm");
      const data = { ...payload, firm_id: user.firm_id };
      if (payload.id) {
        const { id, ...rest } = data;
        const { error } = await supabase.from("clients").update(rest).eq("id", id!);
        if (error) throw error;
        await logActivity({
          firmId: user.firm_id, userId: user.id,
          actionType: "client_updated", entityType: "client", entityId: id!,
          entityName: payload.full_name,
        });
        return { id: id! };
      }
      const { data: row, error } = await supabase.from("clients").insert(data).select("id").single();
      if (error) throw error;
      await logActivity({
        firmId: user.firm_id, userId: user.id,
        actionType: "client_added", entityType: "client", entityId: row.id,
        entityName: payload.full_name,
      });
      return { id: row.id };
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["clients-list"] });
      qc.invalidateQueries({ queryKey: ["client-stats"] });
      qc.invalidateQueries({ queryKey: ["client", res.id] });
    },
  });
}

/** 8. Upload a document to Supabase Storage + insert client_documents row. */
export function useUploadClientDocument(clientId: string) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (args: {
      file: File;
      name: string;
      category: string;
      description?: string;
    }) => {
      if (!user?.firm_id) throw new Error("No firm");
      const path = `${user.firm_id}/${clientId}/${Date.now()}_${args.file.name}`;
      const { error: upErr } = await supabase.storage
        .from("client-documents")
        .upload(path, args.file, { contentType: args.file.type });
      if (upErr) throw upErr;
      const { error: insErr, data } = await supabase
        .from("client_documents")
        .insert({
          firm_id: user.firm_id,
          client_id: clientId,
          file_name: args.name,
          file_path: path,
          file_size: args.file.size,
          file_type: args.file.type,
          category: args.category,
          description: args.description ?? null,
          uploaded_by_client: false,
          uploaded_by_user_id: user.id,
        })
        .select("id")
        .single();
      if (insErr) throw insErr;
      await logActivity({
        firmId: user.firm_id, userId: user.id,
        actionType: "document_uploaded", entityType: "document",
        entityId: data.id, entityName: args.name,
      });
      return data.id as string;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["client-documents", clientId] });
      qc.invalidateQueries({ queryKey: ["client", clientId] });
      qc.invalidateQueries({ queryKey: ["client-activity", clientId] });
    },
  });
}

/** Get a short-lived signed URL for a stored file. */
export async function getDocSignedUrl(path: string) {
  const { data, error } = await supabase.storage
    .from("client-documents")
    .createSignedUrl(path, 60 * 10);
  if (error) throw error;
  return data.signedUrl;
}

/** Update a document (lawyer notes, verify, hidden, delete). */
export function useUpdateDocument(clientId: string) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (args: { id: string; patch: Record<string, any> }) => {
      const patch = { ...args.patch };
      if (patch.is_verified === true) {
        patch.verified_by = user?.id;
        patch.verified_at = new Date().toISOString();
      }
      const { error } = await supabase
        .from("client_documents")
        .update(patch)
        .eq("id", args.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["client-documents", clientId] }),
  });
}

export function useDeleteDocument(clientId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("client_documents").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["client-documents", clientId] }),
  });
}

/** 9. Add a note. */
export function useAddClientNote(clientId: string) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (args: { content: string; is_private: boolean }) => {
      if (!user?.firm_id) throw new Error("No firm");
      const { error } = await supabase.from("client_notes").insert({
        firm_id: user.firm_id,
        client_id: clientId,
        created_by: user.id,
        content: args.content,
        is_private: args.is_private,
      });
      if (error) throw error;
      await logActivity({
        firmId: user.firm_id, userId: user.id,
        actionType: "note_added", entityType: "client", entityId: clientId,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["client-notes", clientId] });
      qc.invalidateQueries({ queryKey: ["client-activity", clientId] });
    },
  });
}

export function useDeleteNote(clientId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("client_notes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["client-notes", clientId] }),
  });
}

export function useTogglePinNote(clientId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { id: string; pinned: boolean }) => {
      const { error } = await supabase.from("client_notes").update({ pinned: args.pinned }).eq("id", args.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["client-notes", clientId] }),
  });
}

/** Portal enable / disable + token regenerate. */
export function useTogglePortal(clientId: string) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (args: { enabled: boolean; portal_phone?: string }): Promise<{ link: string | null; emailed: boolean }> => {
      const patch: Record<string, any> = { portal_enabled: args.enabled };
      if (args.enabled && args.portal_phone) patch.portal_phone = args.portal_phone;

      // Ensure invite token exists when enabling
      if (args.enabled) {
        const { data: existing } = await supabase
          .from("clients")
          .select("portal_invite_token")
          .eq("id", clientId)
          .maybeSingle();
        if (!existing?.portal_invite_token) {
          const bytes = new Uint8Array(24);
          crypto.getRandomValues(bytes);
          patch.portal_invite_token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
        }
      }

      const { error } = await supabase.from("clients").update(patch).eq("id", clientId);
      if (error) throw error;

      if (!args.enabled) return { link: null, emailed: false };

      const { data: client } = await supabase
        .from("clients")
        .select("full_name,email,portal_invite_token")
        .eq("id", clientId)
        .single();
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const link = client?.portal_invite_token ? `${origin}/portal/invite/${client.portal_invite_token}` : null;
      let emailed = false;
      if (client?.email && link) {
        try {
          await sendEmail({
            to: client.email,
            subject: `${user?.firm_name ?? "Your lawyer"} invited you to the client portal`,
            html: brandedEmail({
              heading: "Welcome to your client portal",
              intro: `${user?.full_name ?? "Your lawyer"} from ${user?.firm_name ?? "the firm"} has invited you, ${client.full_name}, to securely view your case updates, documents, and invoices.`,
              ctaText: "Open client portal",
              ctaUrl: link,
              footer: user?.firm_name ?? "",
            }),
            reply_to: user?.email ?? undefined,
          });
          emailed = true;
        } catch {
          // best-effort
        }
      }
      return { link, emailed };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["client", clientId] }),
  });
}