import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { UIMessage } from "ai";
import { Copy, Save, RotateCcw, Volume2, Scale } from "lucide-react";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { showSuccessToast } from "@/utils/showToast";

const TTS_LOCALES: Record<string, string> = {
  bn: "bn-BD", en: "en-US", hi: "hi-IN", es: "es-ES", fa: "fa-IR", de: "de-DE",
};

function highlightCitations(text: string) {
  return text.replace(
    /(ধারা\s*\d+[A-Za-zক-হ\u0980-\u09FF]*|Section\s+\d+)/g,
    "`$1`",
  );
}

interface Props {
  message: UIMessage;
  onSaveDraft?: (text: string) => void;
  onRegenerate?: () => void;
}

export function MessageBubble({ message, onSaveDraft, onRegenerate }: Props) {
  const { t } = useTranslation();
  const text = message.parts
    .map((p) => (p.type === "text" ? p.text : ""))
    .join("");

  const isUser = message.role === "user";

  const speak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = TTS_LOCALES[(i18n.language || "en").split("-")[0]] ?? "en-US";
    window.speechSynthesis.speak(u);
  };

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    showSuccessToast(t("ai.feedback.copied", { defaultValue: "Copied" }));
  };

  if (isUser) {
    return (
      <div className="flex justify-end px-3 py-2">
        {/* AI5: high-contrast user bubble per chat-agent contract */}
        <div className="max-w-[85%] bg-primary text-primary-foreground rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm whitespace-pre-wrap shadow-sm">
          {text}
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-2.5 px-3 py-3">
      {/* AI11: domain icon avatar instead of emoji */}
      <div className="w-8 h-8 shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center ring-1 ring-primary/20">
        <Scale className="h-4 w-4" aria-hidden />
      </div>
      <div className="flex-1 max-w-[88%]">
        {/* AI4: assistant text on page surface, no bubble */}
        <div className="text-sm text-foreground prose prose-sm dark:prose-invert max-w-none leading-relaxed prose-p:my-2 prose-pre:bg-muted prose-pre:text-foreground prose-code:text-primary prose-code:bg-primary/10 prose-code:px-1 prose-code:rounded prose-code:before:content-none prose-code:after:content-none">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {highlightCitations(text)}
          </ReactMarkdown>
        </div>
        <div className="flex gap-0.5 mt-1.5 -ml-2 text-muted-foreground">
          <button onClick={copy} aria-label={t("ai.actions.copy")} className="h-9 w-9 inline-flex items-center justify-center rounded-full hover:bg-secondary hover:text-foreground active:scale-95 transition"><Copy className="h-3.5 w-3.5" /></button>
          {onSaveDraft && (
            <button onClick={() => onSaveDraft(text)} aria-label={t("ai.actions.saveDraft")} className="h-9 w-9 inline-flex items-center justify-center rounded-full hover:bg-secondary hover:text-foreground active:scale-95 transition"><Save className="h-3.5 w-3.5" /></button>
          )}
          <button onClick={speak} aria-label={t("ai.actions.readAloud")} className="h-9 w-9 inline-flex items-center justify-center rounded-full hover:bg-secondary hover:text-foreground active:scale-95 transition"><Volume2 className="h-3.5 w-3.5" /></button>
          {onRegenerate && (
            <button onClick={onRegenerate} aria-label={t("ai.actions.regenerate")} className="h-9 w-9 inline-flex items-center justify-center rounded-full hover:bg-secondary hover:text-foreground active:scale-95 transition"><RotateCcw className="h-3.5 w-3.5" /></button>
          )}
        </div>
      </div>
    </div>
  );
}