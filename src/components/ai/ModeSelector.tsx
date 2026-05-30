import { useTranslation } from "react-i18next";
import type { AIMode } from "@/lib/ai-gateway.server";

const MODES: Array<{
  key: AIMode;
  emoji: string;
  bg: string;
  title: string;
  desc: string;
}> = [
  { key: "qa", emoji: "🔍", bg: "bg-blue-500", title: "ai.modes.qa", desc: "ai.modes.qaDesc" },
  { key: "drafting", emoji: "✍️", bg: "bg-primary", title: "ai.modes.drafting", desc: "ai.modes.draftingDesc" },
  { key: "case_analysis", emoji: "⚖️", bg: "bg-accent", title: "ai.modes.caseAnalysis", desc: "ai.modes.caseAnalysisDesc" },
  { key: "doc_summary", emoji: "📄", bg: "bg-purple-500", title: "ai.modes.summary", desc: "ai.modes.summaryDesc" },
];

const QUICK_PROMPT_KEYS = [
  "ai.quickPrompts.p1",
  "ai.quickPrompts.p2",
  "ai.quickPrompts.p3",
  "ai.quickPrompts.p4",
  "ai.quickPrompts.p5",
  "ai.quickPrompts.p6",
];

interface Props {
  onSelect: (mode: AIMode) => void;
  onQuickPrompt: (prompt: string) => void;
}

export function ModeSelector({ onSelect, onQuickPrompt }: Props) {
  const { t } = useTranslation();
  return (
    <div className="space-y-6 p-4">
      <h2 className="text-lg font-semibold text-center text-foreground">
        {t("ai.modes.selectMode")}
      </h2>
      <div className="grid grid-cols-2 gap-3 max-w-2xl mx-auto">
        {MODES.map((m) => (
          <button
            key={m.key}
            onClick={() => onSelect(m.key)}
            className="bg-card border border-border rounded-2xl p-4 text-left hover:border-primary transition min-h-[140px] flex flex-col gap-2"
          >
            <div className={`w-12 h-12 rounded-full ${m.bg} text-white text-2xl flex items-center justify-center`}>
              {m.emoji}
            </div>
            <div className="font-semibold text-sm">{t(m.title)}</div>
            <div className="text-xs text-text-secondary">{t(m.desc)}</div>
          </button>
        ))}
      </div>
      <div className="space-y-2 max-w-2xl mx-auto">
        <h3 className="text-sm font-semibold text-text-secondary">{t("ai.quickPrompts.title")}</h3>
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4">
          {QUICK_PROMPT_KEYS.map((k) => {
            const label = t(k);
            return (
              <button
                key={k}
                onClick={() => onQuickPrompt(label)}
                className="shrink-0 min-h-[44px] px-4 py-2 rounded-full bg-muted text-sm hover:bg-accent/20"
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}