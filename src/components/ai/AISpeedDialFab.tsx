import { useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Sparkles, Mic, Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

/** Mobile floating speed dial offering Voice note + AI shortcuts. */
export function AISpeedDialFab() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // Hide on the AI assistant page itself and on the portal routes.
  if (pathname.startsWith("/ai-assistant") || pathname.startsWith("/portal")) return null;

  const go = (to: string) => {
    setOpen(false);
    navigate({ to });
  };

  return (
    <div
      className="md:hidden fixed right-4 z-40"
      style={{ bottom: "calc(80px + env(safe-area-inset-bottom))" }}
    >
      {open && (
        <div className="flex flex-col items-end gap-2 mb-3 animate-in fade-in slide-in-from-bottom-2">
          <button
            onClick={() => go("/ai-assistant")}
            className="h-11 min-w-[44px] px-4 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center gap-2 text-sm font-medium"
          >
            <Sparkles className="h-4 w-4 text-accent" />
            {t("ai.fab.askAi")}
          </button>
          <button
            onClick={() => go("/dashboard?voice=1")}
            className="h-11 min-w-[44px] px-4 rounded-full bg-card border border-border text-foreground shadow-lg flex items-center gap-2 text-sm font-medium"
          >
            <Mic className="h-4 w-4 text-accent" />
            {t("ai.fab.voiceNote")}
          </button>
        </div>
      )}
      <button
        aria-label={t("ai.fab.openMenu")}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-xl flex items-center justify-center transition-transform",
          open && "rotate-45",
        )}
      >
        {open ? <X className="h-6 w-6" /> : <Plus className="h-6 w-6" />}
      </button>
    </div>
  );
}