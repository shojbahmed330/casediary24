import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { logActivity } from "@/utils/logActivity";

const PAGE = 24;

export interface DocFilter {
  search?: string;
  category?: string;
  uploadedByClient?: boolean;
  expiring?: boolean;
  caseId?: string;
  clientId?: string;
}

export type DocSort = "recent" | "name" | "size" | "expiry" | "accessed";

export function useFirmDocuments(args: { filter: DocFilter; sort: DocSort }) {
  const { user } = useAuth();
  return useInfiniteQuery({
    queryKey: ["firm-documents", user?.firm_id, args],
    enabled: !!user?.firm_id,
    initialPageParam: 0,
    getNextPageParam: (last: any[], all) => (last.length < PAGE ? undefined : all.length),
    queryFn: async ({ pageParam = 0 }) => {
      let q = supabase
        .from("client_documents")
        .select("*, clients(id,full_name,avatar_url), uploader:user_profiles!client_documents_uploaded_by_user_id_fkey(id,full_name)")
        .eq("firm_id", user!.firm_id!);

      if (args.filter.search) {
        q = q.or(`file_name.ilike.%${args.filter.search}%,description.ilike.%${args.filter.search}%,text_content.ilike.%${args.filter.search}%`);
      }
      if (args.filter.category && args.filter.category !== "all") q = q.eq("category", args.filter.category);
      if (args.filter.uploadedByClient) q = q.eq("uploaded_by_client", true);
      if (args.filter.caseId) q = q.eq("case_id", args.filter.caseId);
      if (args.filter.clientId) q = q.eq("client_id", args.filter.clientId);
      if (args.filter.expiring) {
        const in30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
        const today = new Date().toISOString().slice(0, 10);
        q = q.gte("expiry_date", today).lte("expiry_date", in30);
      }

      if (args.sort === "recent") q = q.order("created_at", { ascending: false });
      else if (args.sort === "name") q = q.order("file_name", { ascending: true });
      else if (args.sort === "size") q = q.order("file_size", { ascending: false });
      else if (args.sort === "expiry") q = q.order("expiry_date", { ascending: true, nullsFirst: false });
      else if (args.sort === "accessed") q = q.order("access_count", { ascending: false, nullsFirst: false });

      const { data, error } = await q.range(pageParam * PAGE, pageParam * PAGE + PAGE - 1);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useDocumentStats() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["doc-stats", user?.firm_id],
    enabled: !!user?.firm_id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_documents")
        .select("id,file_size,uploaded_by_client,expiry_date")
        .eq("firm_id", user!.firm_id!);
      if (error) throw error;
      const rows = data ?? [];
      const today = new Date().toISOString().slice(0, 10);
      const in30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
      return {
        total: rows.length,
        storage: rows.reduce((s, r: any) => s + (r.file_size ?? 0), 0),
        clientUploads: rows.filter((r: any) => r.uploaded_by_client).length,
        expiring: rows.filter((r: any) => r.expiry_date && r.expiry_date >= today && r.expiry_date <= in30).length,
      };
    },
  });
}

export function useCaseDocuments(caseId: string | undefined, clientId?: string | null) {
  return useQuery({
    queryKey: ["case-documents", caseId, clientId ?? null],
    enabled: !!caseId,
    queryFn: async () => {
      let q = supabase
        .from("client_documents")
        .select("*, uploader:user_profiles!client_documents_uploaded_by_user_id_fkey(id,full_name)")
        .or("is_deleted.is.null,is_deleted.eq.false")
        .order("created_at", { ascending: false });
      // Show docs explicitly linked to this case OR to the case's client.
      q = clientId
        ? q.or(`case_id.eq.${caseId},client_id.eq.${clientId}`)
        : q.eq("case_id", caseId!);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useUploadDocument() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (args: {
      file: File;
      name: string;
      category: string;
      clientId?: string | null;
      caseId?: string | null;
      description?: string;
      textContent?: string;
      expiryDate?: string | null;
    }) => {
      if (!user?.firm_id) throw new Error("No firm");
      if (args.file.size > 20 * 1024 * 1024) throw new Error("TOO_LARGE");
      const folder = args.clientId ?? "firm";
      const path = `${user.firm_id}/${folder}/${Date.now()}_${args.file.name}`;
      const { error: upErr } = await supabase.storage
        .from("client-documents")
        .upload(path, args.file, { contentType: args.file.type });
      if (upErr) throw upErr;
      const { data, error } = await supabase
        .from("client_documents")
        .insert({
          firm_id: user.firm_id,
          client_id: args.clientId ?? null,
          case_id: args.caseId ?? null,
          file_name: args.name,
          file_path: path,
          file_size: args.file.size,
          file_type: args.file.type,
          category: args.category,
          description: args.description ?? null,
          text_content: args.textContent ?? null,
          expiry_date: args.expiryDate ?? null,
          uploaded_by_client: false,
          uploaded_by_user_id: user.id,
        })
        .select("id")
        .single();
      if (error) throw error;
      await logActivity({
        firmId: user.firm_id, userId: user.id,
        actionType: "document_uploaded", entityType: "document",
        entityId: data.id, entityName: args.name,
        metadata: { case_id: args.caseId ?? null, client_id: args.clientId ?? null },
      });
      return data.id as string;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["firm-documents"] });
      qc.invalidateQueries({ queryKey: ["doc-stats"] });
      if (vars.caseId) {
        qc.invalidateQueries({ queryKey: ["case-documents", vars.caseId] });
        qc.invalidateQueries({ queryKey: ["case-activity", vars.caseId] });
        qc.invalidateQueries({ queryKey: ["case", vars.caseId] });
      }
      if (vars.clientId) qc.invalidateQueries({ queryKey: ["client-documents", vars.clientId] });
    },
  });
}

export function useDeleteFirmDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { id: string; path: string }) => {
      await supabase.storage.from("client-documents").remove([args.path]);
      const { error } = await supabase.from("client_documents").delete().eq("id", args.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["firm-documents"] });
      qc.invalidateQueries({ queryKey: ["doc-stats"] });
      qc.invalidateQueries({ queryKey: ["case-documents"] });
      qc.invalidateQueries({ queryKey: ["client-documents"] });
    },
  });
}

export async function getDocSignedUrl(path: string, expiresInSec = 600) {
  const { data, error } = await supabase.storage
    .from("client-documents")
    .createSignedUrl(path, expiresInSec);
  if (error) throw error;
  return data.signedUrl;
}

export function humanFileSize(bytes: number): string {
  if (!bytes) return "0 B";
  const u = ["B", "KB", "MB", "GB"];
  let i = 0; let n = bytes;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(n < 10 && i > 0 ? 1 : 0)} ${u[i]}`;
}

export const DOC_CATEGORIES = [
  "identity", "evidence", "court_document", "property",
  "financial", "medical", "contract",
];