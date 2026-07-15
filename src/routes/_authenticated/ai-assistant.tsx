import { useEffect, useRef, useState } from "react";
import { createFileRoute, useSearch, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Send, Scale, FileText, AlertTriangle, History, Plus, ArrowLeft, Paperclip, X, Loader2, Mic, MicOff } from "lucide-react";
import i18n from "@/i18n";
import { ModeSelector } from "@/components/ai/ModeSelector";
import { MessageBubble } from "@/components/ai/MessageBubble";
import { SaveDraftSheet } from "@/components/ai/SaveDraftSheet";
import { ConversationHistorySheet } from "@/components/ai/ConversationHistorySheet";
import { useAIChat, useDailyUsage, useConversation } from "@/hooks/useAI";
import type { AIMode } from "@/lib/ai-gateway.server";
import { Button } from "@/components/ui/button";
import { ACCEPTED_DOC_TYPES, type ExtractedDoc } from "@/lib/extractDocumentText.types";
import { toast } from "sonner";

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
  const [attachments, setAttachments] = useState<ExtractedDoc[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recRef = useRef<any>(null);
  const voiceBaseRef = useRef<string>("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  // AI7: keep composer focused on mount, after send, after stream finish, after thread switch
  useEffect(() => {
    if (!mode) return;
    if (chat.status === "ready" || chat.status === "error") {
      textareaRef.current?.focus();
    }
  }, [mode, chat.status, selectedId]);

  // AI2: textarea auto-resize
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 160) + "px";
  }, [input]);

  const isStreaming = chat.status === "submitted" || chat.status === "streaming";
  const limitReached = usage.data?.isLimitReached ?? false;

  const LANG_MAP: Record<string, string> = {
    bn: "bn-BD", en: "en-US", hi: "hi-IN", es: "es-ES", fa: "fa-IR", de: "de-DE",
  };
  const speechLang = LANG_MAP[i18n.language] ?? "en-US";
  const speechSupported = typeof window !== "undefined" &&
    !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  const toggleVoice = () => {
    if (!speechSupported) {
      setVoiceError(t("voice.notSupported"));
      return;
    }
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = speechLang;
    rec.continuous = true;
    rec.interimResults = true;
    voiceBaseRef.current = input ? input + (input.endsWith(" ") ? "" : " ") : "";
    rec.onresult = (e: any) => {
      let full = "";
      for (let i = 0; i < e.results.length; i++) full += e.results[i][0].transcript;
      setInput(voiceBaseRef.current + full);
    };
    rec.onerror = (e: any) => { setVoiceError(e.error ?? "voice error"); setListening(false); };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setVoiceError(null);
    try { rec.start(); setListening(true); } catch { /* already started */ }
  };

  useEffect(() => () => { try { recRef.current?.stop(); } catch { /* ignore */ } }, []);

  const submit = () => {
    const text = input.trim();
    if ((!text && attachments.length === 0) || isStreaming || limitReached) return;
    const promptText = text || (attachments.length ? t("ai.attach.defaultPrompt", { defaultValue: "Please review the attached document(s)." }) : "");
    chat.send(promptText, attachments.map((a) => ({ name: a.name, text: a.text })));
    setInput("");
    setAttachments([]);
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setExtracting(true);
    try {
      const results: ExtractedDoc[] = [];
      for (const f of Array.from(files)) {
        if (f.size > 15 * 1024 * 1024) {
          toast.error(t("ai.attach.tooLarge", { defaultValue: `${f.name} is too large (max 15 MB)` }));
          continue;
        }
        try {
          const { extractDocumentText } = await import("@/lib/extractDocumentText");
          const doc = await extractDocumentText(f);
          results.push(doc);
        } catch (e: any) {
          toast.error(e?.message ?? t("ai.attach.readFailed", { defaultValue: "Failed to read file" }));
        }
      }
      if (results.length) setAttachments((prev) => [...prev, ...results]);
    } finally {
      setExtracting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (!mode && chat.messages.length === 0) {
    return (
      <div className="flex flex-col h-[calc(100vh-8rem)]">
        <div className="sticky top-0 z-10 flex items-center justify-between p-3 border-b border-border bg-background/95 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setHistoryOpen(true)}
              aria-label={t("ai.history.title")}
              className="h-11 w-11 -ml-2 inline-flex items-center justify-center rounded-full hover:bg-secondary active:scale-95 transition"
            >
              <History className="h-5 w-5 text-muted-foreground" />
            </button>
            <h1 className="text-base font-semibold flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
                <Scale className="h-3.5 w-3.5" />
              </span>
              {t("ai.page.title")}
            </h1>
          </div>
          <Link to="/ai-assistant/drafts" className="inline-flex items-center gap-1 h-9 px-3 rounded-full bg-card border border-border text-xs font-medium text-primary hover:bg-secondary active:scale-95 transition">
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
      <div className="sticky top-0 z-10 flex items-center justify-between p-2.5 border-b border-border bg-background/95 backdrop-blur-sm">
        <button
          onClick={() => { setMode(null); setSelectedId(null); }}
          aria-label={t("common.back", { defaultValue: "Back" })}
          className="h-11 inline-flex items-center gap-1 pl-2 pr-3 rounded-full hover:bg-secondary active:scale-95 transition text-sm text-muted-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="font-medium">{t("ai.page.title")}</span>
        </button>
        <div className="flex items-center gap-1">
          {usage.data && (
            <span className="hidden sm:inline-flex items-center h-7 px-2.5 rounded-full bg-muted text-[11px] text-muted-foreground tabular-nums">
              {t("ai.stats.todayMessages", { count: usage.data.todayCount })}
            </span>
          )}
          <button
            onClick={() => setHistoryOpen(true)}
            aria-label={t("ai.history.title")}
            className="h-11 w-11 inline-flex items-center justify-center rounded-full hover:bg-secondary active:scale-95 transition"
          >
            <History className="h-5 w-5 text-muted-foreground" />
          </button>
          <button
            onClick={() => { setSelectedId(null); setMode(null); }}
            aria-label={t("ai.history.newChat")}
            className="h-11 w-11 inline-flex items-center justify-center rounded-full hover:bg-secondary active:scale-95 transition"
          >
            <Plus className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>
      </div>

      {search.context && (
        <div className="bg-accent/15 px-3 py-1.5 text-xs text-foreground border-b border-accent/30 truncate">
          ⚖️ {search.context.slice(0, 100)}
        </div>
      )}

      {limitReached && (
        <div className="bg-destructive/10 text-destructive px-3 py-2 text-xs flex items-center gap-2 border-b border-destructive/30">
          <AlertTriangle className="h-4 w-4" />
          <span className="flex-1">{t("ai.stats.limitReached")}</span>
        </div>
      )}

      <div ref={scrollRef} className="flex-1 overflow-y-auto pb-2">
        {chat.messages.map((m) => (
          <MessageBubble
            key={m.id}
            message={m}
            onSaveDraft={mode === "drafting" ? (text) => setSaveContent(text) : undefined}
            onRegenerate={m.role === "assistant" ? () => chat.regenerate() : undefined}
          />
        ))}
        {chat.status === "submitted" && (
          // AI3: shimmer "Thinking…" indicator
          <div className="flex gap-2.5 px-3 py-3 items-center">
            <div className="w-8 h-8 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center ring-1 ring-primary/20">
              <Scale className="h-4 w-4 animate-pulse" aria-hidden />
            </div>
            <span className="text-sm font-medium bg-gradient-to-r from-muted-foreground via-foreground to-muted-foreground bg-[length:200%_100%] bg-clip-text text-transparent animate-[shimmer_1.6s_linear_infinite]">
              {t("ai.status.thinking")}
            </span>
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

      {attachments.length > 0 && (
        <div className="border-t border-border bg-card/95 backdrop-blur-sm px-2 pt-2 flex flex-wrap gap-1.5">
          {attachments.map((a, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1.5 h-7 pl-2 pr-1 rounded-full bg-primary/10 text-primary text-xs max-w-[200px]"
              title={`${a.name} (${Math.round(a.text.length / 1000)}k chars${a.truncated ? ", truncated" : ""})`}
            >
              <FileText className="h-3 w-3 shrink-0" />
              <span className="truncate">{a.name}</span>
              <button
                type="button"
                onClick={() => setAttachments((prev) => prev.filter((_, j) => j !== i))}
                className="h-5 w-5 inline-flex items-center justify-center rounded-full hover:bg-primary/20"
                aria-label={t("common.aria.remove")}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div
        className="border-t border-border bg-card/95 backdrop-blur-sm p-2 flex items-end gap-2"
        style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_DOC_TYPES}
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isStreaming || limitReached || extracting}
          aria-label={t("ai.attach.button", { defaultValue: "Attach document" })}
          className="h-11 w-11 rounded-full inline-flex items-center justify-center shrink-0 self-end border border-border bg-background hover:bg-secondary active:scale-95 transition disabled:opacity-50"
        >
          {extracting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4 text-muted-foreground" />}
        </button>
        {speechSupported && (
          <button
            type="button"
            onClick={toggleVoice}
            disabled={isStreaming || limitReached}
            aria-label={t(listening ? "voice.listening" : "voice.startVoice")}
            title={t(listening ? "voice.listening" : "voice.startVoice")}
            className={`h-11 w-11 rounded-full inline-flex items-center justify-center shrink-0 self-end border transition disabled:opacity-50 ${
              listening
                ? "border-destructive bg-destructive text-white animate-pulse"
                : "border-border bg-background hover:bg-secondary active:scale-95"
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4 text-muted-foreground" />}
          </button>
        )}
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          rows={1}
          autoFocus
          placeholder={t(`ai.input.${mode ?? "general"}Placeholder`, t("ai.input.placeholder"))}
          disabled={isStreaming || limitReached}
          className="flex-1 resize-none rounded-2xl border border-border bg-background px-4 py-3 text-sm min-h-[44px] max-h-40 leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-60"
        />
        <Button
          onClick={submit}
          disabled={(!input.trim() && attachments.length === 0) || isStreaming || limitReached}
          aria-label={t("ai.actions.send", { defaultValue: "Send" })}
          className="h-11 w-11 rounded-full p-0 shrink-0 self-end"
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
