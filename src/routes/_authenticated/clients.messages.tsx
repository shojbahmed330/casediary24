import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Send } from "lucide-react";

export const Route = createFileRoute("/_authenticated/clients/messages")({
  component: ClientMessagesInbox,
});

function ClientMessagesInbox() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [activeClient, setActiveClient] = useState<string | null>(null);
  const [text, setText] = useState("");

  const clientsQ = useQuery({
    queryKey: ["lawyer-msg-clients", user?.firm_id],
    enabled: !!user?.firm_id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_messages")
        .select("client_id, message, created_at, is_read, sender, clients!inner(id, full_name)")
        .eq("firm_id", user!.firm_id!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const map = new Map<string, any>();
      for (const row of (data ?? []) as any[]) {
        if (!map.has(row.client_id)) {
          map.set(row.client_id, {
            id: row.client_id,
            name: row.clients?.full_name,
            preview: row.message,
            at: row.created_at,
            unread: 0,
          });
        }
        if (row.sender === "client" && !row.is_read) map.get(row.client_id).unread += 1;
      }
      return Array.from(map.values());
    },
  });

  const thread = useQuery({
    queryKey: ["lawyer-msg-thread", activeClient],
    enabled: !!activeClient,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_messages")
        .select("*")
        .eq("client_id", activeClient!)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  // Realtime: refresh inbox + open thread when new messages land for this firm.
  useEffect(() => {
    if (!user?.firm_id) return;
    const ch = supabase
      .channel(`lawyer-msg-${user.firm_id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "client_messages", filter: `firm_id=eq.${user.firm_id}` },
        () => {
          qc.invalidateQueries({ queryKey: ["lawyer-msg-clients", user.firm_id] });
          if (activeClient) qc.invalidateQueries({ queryKey: ["lawyer-msg-thread", activeClient] });
        },
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user?.firm_id, activeClient, qc]);

  // Mark client → lawyer messages as read when a thread is opened / refreshed.
  useEffect(() => {
    if (!activeClient || !user?.firm_id) return;
    const hasUnread = (thread.data ?? []).some((m: any) => m.sender === "client" && !m.is_read);
    if (!hasUnread) return;
    (async () => {
      await supabase
        .from("client_messages")
        .update({ is_read: true })
        .eq("client_id", activeClient)
        .eq("firm_id", user.firm_id!)
        .eq("sender", "client")
        .eq("is_read", false);
      qc.invalidateQueries({ queryKey: ["lawyer-msg-clients", user.firm_id] });
    })();
  }, [activeClient, thread.data, user?.firm_id, qc]);

  const reply = useMutation({
    mutationFn: async (message: string) => {
      if (!activeClient || !user?.firm_id) return;
      const { error } = await supabase.from("client_messages").insert({
        client_id: activeClient,
        firm_id: user.firm_id,
        sender: "lawyer",
        message,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lawyer-msg-thread", activeClient] });
      qc.invalidateQueries({ queryKey: ["lawyer-msg-clients"] });
      setText("");
    },
  });

  return (
    <div className="grid h-[calc(100vh-4rem)] grid-cols-1 md:grid-cols-[320px_1fr]">
      <aside className="overflow-y-auto border-r bg-white">
        <h2 className="border-b p-4 text-sm font-semibold">{t("portal.lawyer.inboxTitle")}</h2>
        {clientsQ.data?.map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveClient(c.id)}
            className={`flex w-full items-start justify-between gap-2 border-b p-3 text-left text-sm hover:bg-slate-50 ${
              activeClient === c.id ? "bg-slate-50" : ""
            }`}
          >
            <div className="min-w-0 flex-1">
              <div className="font-medium">{c.name}</div>
              <div className="truncate text-xs text-slate-500">{c.preview}</div>
            </div>
            {c.unread > 0 && <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs text-white">{c.unread}</span>}
          </button>
        ))}
        {(clientsQ.data?.length ?? 0) === 0 && (
          <div className="p-4 text-sm text-slate-500">{t("portal.lawyer.inboxEmpty")}</div>
        )}
      </aside>
      <section className="flex h-full flex-col">
        {activeClient ? (
          <>
            <div className="flex-1 space-y-2 overflow-y-auto p-4">
              {thread.data?.map((m: any) => (
                <div key={m.id} className={`flex ${m.sender === "lawyer" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[70%] rounded-2xl px-3 py-2 text-sm ${
                      m.sender === "lawyer" ? "bg-[#1B3A6B] text-white" : "bg-white border"
                    }`}
                  >
                    <div>{m.message}</div>
                    <div className="mt-1 text-[10px] opacity-70">
                      {new Date(m.created_at).toLocaleTimeString(i18n.language, { hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-end gap-2 border-t bg-white p-3">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={1}
                placeholder={t("portal.messages.placeholder")}
                className="min-h-12 max-h-32 flex-1 resize-none rounded-2xl border px-3 py-2 text-sm"
              />
              <Button onClick={() => reply.mutate(text)} disabled={!text.trim() || reply.isPending} className="h-12 bg-[#1B3A6B] text-white">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-sm text-slate-500">
            {t("portal.lawyer.selectClient")}
          </div>
        )}
      </section>
    </div>
  );
}