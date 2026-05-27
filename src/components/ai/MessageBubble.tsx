import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { UIMessage } from "ai";
import { Copy, Save, RotateCcw, Volume2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { showSuccessToast } from "@/utils/showToast";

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
    u.lang = "bn-BD";
    window.speechSynthesis.speak(u);
  };

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    showSuccessToast(t("ai.feedback.copied", "কপি হয়েছে"));
  };

  if (isUser) {
    return (
      <div className="flex justify-end px-3 py-2">
        <div className="max-w-[85%] bg-accent/15 text-foreground rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm whitespace-pre-wrap">
          {text}
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-2 px-3 py-2">
      <div className="w-7 h-7 shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm">
        ⚖️
      </div>
      <div className="flex-1 max-w-[85%]">
        <div className="bg-card border-l-[3px] border-l-primary border border-border rounded-xl rounded-tl-sm px-4 py-3 text-sm prose prose-sm max-w-none">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {highlightCitations(text)}
          </ReactMarkdown>
        </div>
        <div className="flex gap-1 mt-1.5 text-text-secondary">
          <button onClick={copy} aria-label={t("ai.actions.copy")} className="p-2 hover:text-foreground"><Copy className="h-3.5 w-3.5" /></button>
          {onSaveDraft && (
            <button onClick={() => onSaveDraft(text)} aria-label={t("ai.actions.saveDraft")} className="p-2 hover:text-foreground"><Save className="h-3.5 w-3.5" /></button>
          )}
          <button onClick={speak} aria-label={t("ai.actions.readAloud")} className="p-2 hover:text-foreground"><Volume2 className="h-3.5 w-3.5" /></button>
          {onRegenerate && (
            <button onClick={onRegenerate} aria-label={t("ai.actions.regenerate")} className="p-2 hover:text-foreground"><RotateCcw className="h-3.5 w-3.5" /></button>
          )}
        </div>
      </div>
    </div>
  );
}