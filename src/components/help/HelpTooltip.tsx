import { useState, useRef, useEffect } from "react";
import { HelpCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

/**
 * Inline help icon with a popover tooltip. Use next to form labels or
 * section headers to explain what something means without leaving the page.
 *
 *   <label>Bar Council ID <HelpTooltip text="Your unique BD Bar number." /></label>
 */
export function HelpTooltip({ text, side = "top" }: { text: string; side?: "top" | "bottom" | "left" | "right" }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const pos =
    side === "top" ? "bottom-full left-1/2 -translate-x-1/2 mb-2" :
    side === "bottom" ? "top-full left-1/2 -translate-x-1/2 mt-2" :
    side === "left" ? "right-full top-1/2 -translate-y-1/2 mr-2" :
    "left-full top-1/2 -translate-y-1/2 ml-2";

  return (
    <span ref={ref} className="relative inline-flex items-center align-middle">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        aria-label={t("common.aria.help")}
        className="ml-1 text-muted-foreground hover:text-primary transition-colors"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className={`absolute z-50 w-56 px-3 py-2 rounded-lg bg-foreground text-background text-xs leading-snug shadow-lg ${pos}`}
        >
          {text}
        </span>
      )}
    </span>
  );
}