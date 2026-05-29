import { useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Sparkles, Mic, Plus, X, UserPlus, CalendarPlus, CheckSquare, FileText, Scale } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { haptics } from "@/utils/haptics";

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
    haptics.light?.();
    navigate({ to });
  };

  const actions: Array<{ key: string; icon: React.ComponentType<{ className?: string }>; to: string; tint: string }> = [
    { key: "askAi",     icon: Sparkles,     to: "/ai-assistant",       tint: "bg-primary text-primary-foreground" },
    { key: "voiceNote", icon: Mic,          to: "/dashboard?voice=1",  tint: "bg-card border border-border" },
    { key: "case",      icon: Scale,        to: "/cases",              tint: "bg-card border border-border" },
    { key: "client",    icon: UserPlus,     to: "/clients",            tint: "bg-card border border-border" },
    { key: "hearing",   icon: CalendarPlus, to: "/calendar",           tint: "bg-card border border-border" },
    { key: "task",      icon: CheckSquare,  to: "/tasks",              tint: "bg-card border border-border" },
    { key: "invoice",   icon: FileText,     to: "/billing",            tint: "bg-card border border-border" },
  ];

  return (
    <div
      className="md:hidden fixed right-4 z-40"
      style={{ bottom: "calc(80px + env(safe-area-inset-bottom))" }}
    >
      {open && (
        <>
          {/* Backdrop dismiss */}
          <button
            aria-hidden
            onClick={() => setOpen(false)}
            className="fixed inset-0 -z-10 bg-black/30 backdrop-blur-[2px] animate-in fade-in"
          />
          <div className="flex flex-col items-end gap-2 mb-3 animate-in fade-in slide-in-from-bottom-2">
            {actions.map(({ key, icon: Icon, to, tint }) => (
              <button
                key={key}
                onClick={() => go(to)}
                className={cn(
                  "h-11 min-w-[44px] px-4 rounded-full shadow-lg flex items-center gap-2 text-sm font-medium",
                  tint,
                )}
              >
                <Icon className="h-4 w-4 text-accent" />
                {t(`ai.fab.${key}`, { defaultValue: key })}
              </button>
            ))}
          </div>
        </>
      )}
      <button
        aria-label={t("ai.fab.openMenu")}
        onClick={() => { haptics.light?.(); setOpen((v) => !v); }}
        className={cn(
          "relative h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-xl flex items-center justify-center transition-transform active:scale-90",
          "before:content-[''] before:absolute before:inset-0 before:rounded-full before:bg-primary-foreground/30 before:opacity-0 before:scale-50 active:before:opacity-100 active:before:scale-110 before:transition-all before:duration-300",
          open && "rotate-45",
        )}
      >
        {open ? <X className="h-6 w-6" /> : <Plus className="h-6 w-6" />}
      </button>
    </div>
  );
}