import { useTranslation } from "react-i18next";
import type { AIMode } from "@/lib/ai-gateway.server";

const MODES: Array<{
  key: AIMode;
  emoji: string;
  title: string;
  desc: string;
}> = [
  { key: "qa", emoji: "🔍", title: "ai.modes.qa", desc: "ai.modes.qaDesc" },
  { key: "drafting", emoji: "✍️", title: "ai.modes.drafting", desc: "ai.modes.draftingDesc" },
  { key: "case_analysis", emoji: "⚖️", title: "ai.modes.caseAnalysis", desc: "ai.modes.caseAnalysisDesc" },
  { key: "doc_summary", emoji: "📄", title: "ai.modes.summary", desc: "ai.modes.summaryDesc" },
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
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-2xl mx-auto p-4 space-y-6">
        {/* Hero: single primary CTA */}
        <div className="text-center pt-6 pb-2">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-3xl ring-1 ring-primary/20 mb-3">
            ⚖️
          </div>
          <h2 className="text-xl font-semibold text-foreground">
            {t("ai.modes.selectMode")}
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            {t("ai.modes.tapToStart", { defaultValue: "Tap a suggestion or pick a mode below." })}
          </p>
        </div>

        {/* Quick prompts — primary path */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground px-1">
            {t("ai.quickPrompts.title")}
          </h3>
          <div className="flex flex-col gap-2">
            {QUICK_PROMPT_KEYS.slice(0, 4).map((k) => {
              const label = t(k);
              return (
                <button
                  key={k}
                  onClick={() => onQuickPrompt(label)}
                  className="w-full text-left min-h-[52px] px-4 py-3 rounded-2xl bg-card border border-border hover:border-primary hover:bg-secondary/50 active:scale-[0.99] transition text-sm"
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Modes — compact secondary row */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground px-1">
            {t("ai.modes.selectMode")}
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {MODES.map((m) => (
              <button
                key={m.key}
                onClick={() => onSelect(m.key)}
                className="bg-card border border-border rounded-xl px-3 py-2.5 text-left hover:border-primary active:scale-[0.99] transition flex items-center gap-2.5 min-h-[52px]"
              >
                <span className="text-xl shrink-0">{m.emoji}</span>
                <span className="font-medium text-sm truncate">{t(m.title)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}