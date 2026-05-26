import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

function randomToken(len = 24): string {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, len);
}

export function useCreateShare() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { id: string; expiresInDays: number | null }) => {
      const token = randomToken(28);
      const expires = args.expiresInDays
        ? new Date(Date.now() + args.expiresInDays * 86400000).toISOString()
        : null;
      const { error } = await supabase
        .from("client_documents")
        .update({ share_token: token, share_expires_at: expires, is_shared: true })
        .eq("id", args.id);
      if (error) throw error;
      return { token, expires };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["firm-documents"] });
      qc.invalidateQueries({ queryKey: ["case-documents"] });
    },
  });
}

export function useRevokeShare() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("client_documents")
        .update({ share_token: null, share_expires_at: null, is_shared: false })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["firm-documents"] });
      qc.invalidateQueries({ queryKey: ["case-documents"] });
    },
  });
}

export function buildShareUrl(token: string): string {
  if (typeof window === "undefined") return `/shared/${token}`;
  return `${window.location.origin}/shared/${token}`;
}