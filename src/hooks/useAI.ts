import { useEffect, useState, useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { logActivity } from "@/utils/logActivity";
import type { AIMode } from "@/lib/ai-gateway.server";
import i18n from "@/i18n";

export interface AIConversation {
  id: string;
  firm_id: string;
  user_id: string;
  title: string | null;
  mode: AIMode;
  context_case_id: string | null;
  context_client_id: string | null;
  messages: UIMessage[];
  total_tokens: number;
  is_starred: boolean;
  created_at: string;
  updated_at: string;
}

const DAILY_LIMIT = 50;

export function useConversations() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["ai-conversations", user?.id],
    enabled: !!user?.id && user.id !== "demo-user",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ai_conversations")
        .select("id, title, mode, is_starred, updated_at, created_at")
        .eq("user_id", user!.id)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("ai_conversations").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ai-conversations"] }),
  });

  const star = useMutation({
    mutationFn: async ({ id, starred }: { id: string; starred: boolean }) => {
      const { error } = await supabase
        .from("ai_conversations")
        .update({ is_starred: starred })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ai-conversations"] }),
  });

  return {
    conversations: q.data ?? [],
    isLoading: q.isLoading,
    deleteConversation: del.mutate,
    starConversation: star.mutate,
  };
}

export function useConversation(id: string | null) {
  return useQuery({
    queryKey: ["ai-conversation", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ai_conversations")
        .select("*")
        .eq("id", id!)
        .maybeSingle();
      if (error) throw error;
      return data as AIConversation | null;
    },
  });
}

/** Main hook combining AI SDK useChat + Supabase persistence */
export function useAIChat(opts: {
  conversationId: string | null;
  mode: AIMode;
  contextCaseId?: string | null;
  contextText?: string;
  initialMessages?: UIMessage[];
}) {
  const { user } = useAuth();
  const qc = useQueryClient();
  // Generate a stable id up-front so useChat never remounts mid-stream.
  // If a conversationId is provided we use it; otherwise we mint a UUID
  // immediately and reuse it for the eventual DB row.
  const [activeId, setActiveId] = useState<string>(
    () => opts.conversationId ?? (typeof crypto !== "undefined" ? crypto.randomUUID() : `tmp-${Date.now()}`),
  );
  const [persisted, setPersisted] = useState<boolean>(!!opts.conversationId);

  useEffect(() => {
    if (opts.conversationId && opts.conversationId !== activeId) {
      // switched to an existing saved conversation
      setActiveId(opts.conversationId);
      setPersisted(true);
    } else if (!opts.conversationId && persisted) {
      // switched back to a fresh, unpersisted chat — mint a new id
      setActiveId(
        typeof crypto !== "undefined" ? crypto.randomUUID() : `tmp-${Date.now()}`,
      );
      setPersisted(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opts.conversationId]);

  const transport = new DefaultChatTransport({
    api: "/api/ai-chat",
    body: {
      mode: opts.mode,
      context: opts.contextText ?? null,
      lang: (i18n.language || "en").split("-")[0],
    },
  });

  const chat = useChat({
    id: activeId,
    messages: opts.initialMessages ?? [],
    transport,
    onFinish: async ({ messages }) => {
      if (!user?.firm_id || !user.id || user.id === "demo-user") return;
      try {
        const firstUser = messages.find((m) => m.role === "user");
        const title =
          firstUser?.parts
            .map((p) => (p.type === "text" ? p.text : ""))
            .join("")
            .slice(0, 80) ?? null;

        if (persisted) {
          await supabase
            .from("ai_conversations")
            .update({
              messages,
              updated_at: new Date().toISOString(),
            })
            .eq("id", activeId);
        } else {
          const { error } = await supabase
            .from("ai_conversations")
            .insert({
              id: activeId,
              firm_id: user.firm_id,
              user_id: user.id,
              mode: opts.mode,
              title,
              context_case_id: opts.contextCaseId ?? null,
              messages,
            });
          if (!error) setPersisted(true);
        }
        qc.invalidateQueries({ queryKey: ["ai-conversations"] });
        qc.invalidateQueries({ queryKey: ["ai-daily-usage"] });
      } catch {
        /* ignore */
      }
    },
  });

  const send = useCallback(
    (text: string, attachments?: { name: string; text: string }[]) => {
      let finalText = text;
      if (attachments && attachments.length) {
        const blocks = attachments
          .map((a) => `📎 Attached document: ${a.name}\n"""\n${a.text}\n"""`)
          .join("\n\n");
        finalText = `${blocks}\n\n${text}`.trim();
      }
      void chat.sendMessage({ text: finalText });
    },
    [chat],
  );

  return { ...chat, send, activeId };
}

export function useDailyUsage() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["ai-daily-usage", user?.id],
    enabled: !!user?.id && user.id !== "demo-user",
    refetchInterval: 60_000,
    queryFn: async () => {
      const since = new Date();
      since.setHours(0, 0, 0, 0);
      const { count } = await supabase
        .from("ai_conversations")
        .select("id", { head: true, count: "exact" })
        .eq("user_id", user!.id)
        .gte("updated_at", since.toISOString());
      const todayCount = count ?? 0;
      return {
        todayCount,
        limit: DAILY_LIMIT,
        percentUsed: Math.min(100, Math.round((todayCount / DAILY_LIMIT) * 100)),
        isLimitReached: todayCount >= DAILY_LIMIT,
      };
    },
  });
}

export function useAIDrafts(filter: "all" | "draft" | "approved" | "used" = "all") {
  const { user } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["ai-drafts", user?.firm_id, filter],
    enabled: !!user?.firm_id,
    queryFn: async () => {
      let query = supabase
        .from("ai_drafts")
        .select("*")
        .eq("firm_id", user!.firm_id!)
        .order("created_at", { ascending: false });
      if (filter !== "all") query = query.eq("status", filter);
      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
  });

  const save = useMutation({
    mutationFn: async (payload: {
      title: string;
      content: string;
      draft_type: string;
      conversation_id?: string | null;
      case_id?: string | null;
      client_id?: string | null;
      saveAsDocument?: boolean;
    }) => {
      if (!user?.firm_id) throw new Error("No firm");
      const { data: draft, error } = await supabase
        .from("ai_drafts")
        .insert({
          firm_id: user.firm_id,
          user_id: user.id,
          title: payload.title,
          content: payload.content,
          draft_type: payload.draft_type,
          conversation_id: payload.conversation_id ?? null,
          case_id: payload.case_id ?? null,
          client_id: payload.client_id ?? null,
        })
        .select("id")
        .single();
      if (error) throw error;

      if (payload.saveAsDocument) {
        const { data: doc } = await supabase
          .from("client_documents")
          .insert({
            firm_id: user.firm_id,
            uploaded_by: user.id,
            client_id: payload.client_id ?? null,
            case_id: payload.case_id ?? null,
            document_name: payload.title,
            mime_type: "text/plain",
            text_content: payload.content,
            is_firm_document: !payload.client_id,
          })
          .select("id")
          .single();
        if (doc?.id) {
          await supabase
            .from("ai_drafts")
            .update({ saved_as_document_id: doc.id })
            .eq("id", draft.id);
        }
      }

      await logActivity({
        firmId: user.firm_id,
        userId: user.id,
        actionType: "ai_draft_created",
        entityType: "system",
        entityId: draft.id,
        metadata: { title: payload.title, draft_type: payload.draft_type },
      });
      return draft.id as string;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ai-drafts"] }),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "draft" | "approved" | "used" }) => {
      const { error } = await supabase.from("ai_drafts").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ai-drafts"] }),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("ai_drafts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ai-drafts"] }),
  });

  return {
    drafts: q.data ?? [],
    isLoading: q.isLoading,
    saveDraft: save.mutateAsync,
    updateDraftStatus: updateStatus.mutate,
    deleteDraft: del.mutate,
  };
}