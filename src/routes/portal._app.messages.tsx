import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PortalLayout } from "@/portal/components/PortalLayout";
import { usePortalCases, useClientMessages } from "@/portal/hooks/usePortal";
import { Button } from "@/components/ui/button";
import { Send } from "lucide-react";

export const Route = createFileRoute("/portal/_app/messages")({
  component: PortalMessages,
});

function PortalMessages() {
  const { t, i18n } = useTranslation();
  const cases = usePortalCases();
  const [activeCase, setActiveCase] = useState<string | null>(null);
  const messages = useClientMessages(activeCase);
  const [text, setText] = useState("");

  const send = () => {
    if (!text.trim()) return;
    messages.sendMessage.mutate(text);
    setText("");
  };

  return (
    <PortalLayout title={t("portal.messages.title")}>
      <div className="flex h-[calc(100vh-9rem)] flex-col">
        <div className="-mx-1 flex gap-2 overflow-x-auto border-b bg-white px-4 py-2">
          <button
            onClick={() => setActiveCase(null)}
            className={`whitespace-nowrap rounded-full px-3 py-1 text-sm ${activeCase === null ? "bg-[#1B3A6B] text-white" : "bg-slate-100"}`}
          >
            {t("portal.messages.general")}
          </button>
          {cases.data?.map((c: any) => (
            <button
              key={c.id}
              onClick={() => setActiveCase(c.id)}
              className={`whitespace-nowrap rounded-full px-3 py-1 text-sm ${activeCase === c.id ? "bg-[#1B3A6B] text-white" : "bg-slate-100"}`}
            >
              {c.title}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto p-4">
          {messages.data?.map((m: any) => (
            <div key={m.id} className={`flex ${m.sender === "client" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                  m.sender === "client" ? "bg-[#C9A84C]/30" : "border border-[#1B3A6B]/20 bg-white"
                }`}
              >
                <div>{m.message}</div>
                <div className="mt-1 text-[10px] text-slate-500">
                  {new Date(m.created_at).toLocaleTimeString(i18n.language, { hour: "2-digit", minute: "2-digit" })}
                  {m.sender === "client" && (m.is_read ? " ✓✓" : " ✓")}
                </div>
              </div>
            </div>
          ))}
          {(messages.data?.length ?? 0) === 0 && (
            <div className="py-12 text-center text-sm text-slate-500">{t("portal.messages.empty")}</div>
          )}
        </div>

        <div className="flex items-end gap-2 border-t bg-white p-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t("portal.messages.placeholder")}
            rows={1}
            className="min-h-12 max-h-32 flex-1 resize-none rounded-2xl border px-3 py-2 text-sm"
          />
          <Button onClick={send} disabled={!text.trim()} className="h-12 w-12 rounded-full bg-[#1B3A6B] p-0 text-white">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </PortalLayout>
  );
}