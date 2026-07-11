import { useEffect, useState, type ReactNode } from "react";
import { Lightbulb, X } from "lucide-react";

/**
 * Inline coaching tip shown once per user (localStorage-dismissed).
 * Use on top of key pages to introduce features to first-time users
 * without blocking them like a modal tour would.
 *
 * `id` MUST be unique per tip so dismissals are isolated.
 */
export function FirstRunTip({
  id,
  title,
  body,
  action,
  tone = "info",
}: {
  id: string;
  title: string;
  body?: string;
  action?: ReactNode;
  tone?: "info" | "accent";
}) {
  const storageKey = `casediary:tip-dismissed:${id}`;
  const [visible, setVisible] = useState(false);

  // Read from localStorage AFTER mount to avoid SSR/hydration mismatch.
  useEffect(() => {
    try {
      if (typeof window === "undefined") return;
      if (!localStorage.getItem(storageKey)) setVisible(true);
    } catch {
      /* localStorage blocked (private mode) — just skip the tip */
    }
  }, [storageKey]);

  if (!visible) return null;

  const dismiss = () => {
    setVisible(false);
    try {
      if (typeof window !== "undefined") localStorage.setItem(storageKey, "1");
    } catch { /* noop */ }
  };

  const toneClasses =
    tone === "accent"
      ? "bg-accent/10 border-accent/30 text-foreground"
      : "bg-primary/5 border-primary/20 text-foreground";

  return (
    <div
      role="note"
      className={`mb-3 flex items-start gap-3 rounded-xl border p-3 ${toneClasses}`}
    >
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent/15 text-accent">
        <Lightbulb className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-tight">{title}</p>
        {body && (
          <p className="mt-0.5 text-[13px] leading-normal text-text-secondary">{body}</p>
        )}
        {action && <div className="mt-2">{action}</div>}
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label="dismiss"
        className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-text-secondary hover:bg-primary/10 hover:text-foreground"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}