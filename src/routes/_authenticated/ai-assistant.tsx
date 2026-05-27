import { useEffect, useRef, useState } from "react";
import { createFileRoute, useSearch, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Send, Sparkles, FileText, AlertTriangle, History, Plus } from "lucide-react";
import i18n from "@/i18n";
import { ModeSelector } from "@/components/ai/ModeSelector";
import { MessageBubble } from "@/components/ai/MessageBubble";
import { SaveDraftSheet } from "@/components/ai/SaveDraftSheet";
import { ConversationHistorySheet } from "@/components/ai/ConversationHistorySheet";
import { useAIChat, useDailyUsage, useConversation } from "@/hooks/useAI";
import type { AIMode } from "@/lib/ai-gateway.server";
import { Button } from "@/components/ui/button";

type Search = { mode?: AIMode; caseId?: string; context?: string };

export const Route = createFileRoute("/_authenticated/ai-assistant")({
  head: () => ({ meta: [{ title: i18n.t("pages.ai.metaTitle") }] }),
  validateSearch: (s: Record<string, unknown>): Search => ({
    mode: s.mode as AIMode | undefined,
    caseId: s.caseId as string | undefined,
    context: s.context as string | undefined,
  }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  const search = useSearch({ from: "/_authenticated/ai-assistant" });
  const [mode, setMode] = useState<AIMode | null>(search.mode ?? null);
  const [input, setInput] = useState("");
  const [saveContent, setSaveContent] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const usage = useDailyUsage();
  const loaded = useConversation(selectedId);
  const chat = useAIChat({
    conversationId: selectedId,
    mode: mode ?? "general",
    contextCaseId: search.caseId ?? null,
    contextText: search.context,
    initialMessages: loaded.data?.messages ?? undefined,
  });

  useEffect(() => {
    if (loaded.data?.mode) setMode(loaded.data.mode);
  }, [loaded.data?.mode]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [chat.messages, chat.status]);

  const isStreaming = chat.status === "submitted" || chat.status === "streaming";
  const limitReached = usage.data?.isLimitReached ?? false;

  const submit = () => {
    const text = input.trim();
    if (!text || isStreaming || limitReached) return;
    chat.send(text);
    setInput("");
  };

  if (!mode && chat.messages.length === 0) {
    return (
      <div className="flex flex-col h-[calc(100vh-8rem)]">
        <div className="flex items-center justify-between p-3 border-b">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setHistoryOpen(true)}
              aria-label={t("ai.history.title")}
              className="p-2 -ml-2 min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              <History className="h-5 w-5 text-text-secondary" />
            </button>
            <h1 className="text-base font-semibold flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent" />
              {t("ai.page.title")}
            </h1>
          </div>
          <Link to="/ai-assistant/drafts" className="text-xs text-primary flex items-center gap-1">
            <FileText className="h-3.5 w-3.5" />
            {t("ai.page.drafts")}
          </Link>
        </div>
        <ModeSelector
          onSelect={(m) => setMode(m)}
          onQuickPrompt={(p) => {
            setMode("qa");
            setTimeout(() => chat.send(p), 50);
          }}
        />
        <ConversationHistorySheet
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          onSelect={(id) => setSelectedId(id)}
          activeId={selectedId}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      <div className="flex items-center justify-between p-3 border-b">
        <button
          onClick={() => { setMode(null); setSelectedId(null); }}
          className="text-sm text-text-secondary flex items-center gap-1"
        >
          ← {t("ai.page.title")}
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setHistoryOpen(true)}
            aria-label={t("ai.history.title")}
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            <History className="h-5 w-5 text-text-secondary" />
          </button>
          <button
            onClick={() => { setSelectedId(null); setMode(null); }}
            aria-label={t("ai.history.newChat")}
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            <Plus className="h-5 w-5 text-text-secondary" />
          </button>
          <span className="text-xs text-text-secondary">
            {usage.data ? t("ai.stats.todayMessages", { count: usage.data.todayCount }) : ""}
          </span>
        </div>
      </div>

      {search.context && (
        <div className="bg-accent/15 px-3 py-1.5 text-xs text-foreground border-b border-accent/30">
          ⚖️ {search.context.slice(0, 100)}
        </div>
      )}

      {limitReached && (
        <div className="bg-destructive/10 text-destructive px-3 py-2 text-xs flex items-center gap-2">
          <AlertTriangle className="h-4 w-4" />
          {t("ai.stats.limitReached")}
        </div>
      )}

      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        {chat.messages.map((m) => (
          <MessageBubble
            key={m.id}
            message={m}
            onSaveDraft={mode === "drafting" ? (text) => setSaveContent(text) : undefined}
            onRegenerate={m.role === "assistant" ? () => chat.regenerate() : undefined}
          />
        ))}
        {chat.status === "submitted" && (
          <div className="px-3 py-3 text-sm text-text-secondary flex items-center gap-1">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-bounce" />
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0.15s" }} />
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0.3s" }} />
            <span className="ml-2">{t("ai.status.thinking")}</span>
          </div>
        )}
        {chat.error && (
          <div className="m-3 p-3 rounded-lg border border-destructive/40 bg-destructive/5 text-sm text-destructive">
            {t("ai.errors.failed")}
            <Button size="sm" variant="outline" className="ml-2" onClick={() => chat.regenerate()}>
              {t("common.actions.retry", "Retry")}
            </Button>
          </div>
        )}
      </div>

      <div className="border-t bg-card p-2 flex items-end gap-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          rows={1}
          placeholder={t(`ai.input.${mode ?? "general"}Placeholder`, t("ai.input.placeholder"))}
          disabled={isStreaming || limitReached}
          className="flex-1 resize-none rounded-2xl border bg-background px-4 py-3 text-sm min-h-[44px] max-h-32"
        />
        <Button
          onClick={submit}
          disabled={!input.trim() || isStreaming || limitReached}
          className="h-11 w-11 rounded-full p-0 shrink-0"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>

      <SaveDraftSheet
        open={!!saveContent}
        onClose={() => setSaveContent(null)}
        content={saveContent ?? ""}
        conversationId={chat.activeId}
        caseId={search.caseId}
      />
      <ConversationHistorySheet
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        onSelect={(id) => setSelectedId(id)}
        activeId={selectedId}
      />
    </div>
  );
}
