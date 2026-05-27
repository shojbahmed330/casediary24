import { useTranslation } from "react-i18next";
import { X, Star, Trash2, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { useConversations } from "@/hooks/useAI";
import { relativeTime } from "@/utils/formatLocale";

interface Props {
  open: boolean;
  onClose: () => void;
  onSelect: (id: string) => void;
  activeId: string | null;
}

export function ConversationHistorySheet({ open, onClose, onSelect, activeId }: Props) {
  const { t } = useTranslation();
  const { conversations, isLoading, deleteConversation, starConversation } = useConversations();

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/40" onClick={onClose} />
      <aside
        className="fixed left-0 top-0 bottom-0 w-[85vw] max-w-sm bg-card z-50 flex flex-col"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="flex items-center justify-between p-3 border-b">
          <h2 className="text-base font-semibold">{t("ai.history.title")}</h2>
          <button onClick={onClose} className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="p-4 text-sm text-text-secondary">…</div>
          ) : conversations.length === 0 ? (
            <div className="p-6 text-center text-sm text-text-secondary flex flex-col items-center gap-2">
              <MessageSquare className="h-6 w-6 opacity-50" />
              {t("ai.history.empty")}
            </div>
          ) : (
            <ul className="divide-y">
              {conversations.map((c) => (
                <li
                  key={c.id}
                  className={`flex items-center gap-2 px-3 py-3 ${activeId === c.id ? "bg-accent/10" : ""}`}
                >
                  <button
                    onClick={() => { onSelect(c.id); onClose(); }}
                    className="flex-1 text-left min-w-0"
                  >
                    <p className="text-sm font-medium truncate">
                      {c.title || t("ai.history.newChat")}
                    </p>
                    <p className="text-xs text-text-secondary">
                      {String(t(`ai.modes.${c.mode === "case_analysis" ? "caseAnalysis" : c.mode === "doc_summary" ? "summary" : c.mode}`, { defaultValue: c.mode }))}
                      {" · "}
                      {relativeTime(c.updated_at)}
                    </p>
                  </button>
                  <button
                    onClick={() => starConversation({ id: c.id, starred: !c.is_starred })}
                    className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center"
                    aria-label="star"
                  >
                    <Star className={`h-4 w-4 ${c.is_starred ? "fill-accent text-accent" : "text-muted-foreground"}`} />
                  </button>
                  <button
                    onClick={() => {
                      deleteConversation(c.id);
                      toast.success(t("ai.history.deleted"));
                    }}
                    className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-destructive"
                    aria-label="delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </>
  );
}