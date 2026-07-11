import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { quickAddItems, type QuickAddItem } from "./navItems";

/** Fallback labels — used when the i18n key is not present in a locale yet.
 * Phase 6 will move these into the locale JSON files. */
const FALLBACK: Record<string, { label: string; desc: string }> = {
  "nav.quickAdd.case":     { label: "নতুন মামলা",   desc: "মামলার তথ্য লিখুন" },
  "nav.quickAdd.hearing":  { label: "শুনানির তারিখ", desc: "কোর্টের তারিখ যোগ" },
  "nav.quickAdd.client":   { label: "নতুন মক্কেল",  desc: "নাম ও ফোন দিন" },
  "nav.quickAdd.task":     { label: "কাজের নোট",    desc: "মনে রাখার কাজ" },
  "nav.quickAdd.document": { label: "নথি রাখুন",   desc: "PDF, ছবি, Word" },
  "nav.quickAdd.invoice":  { label: "বিল তৈরি",     desc: "মক্কেলের বিল" },
};

const TINT: Record<QuickAddItem["tint"], string> = {
  primary: "bg-primary-soft text-primary",
  accent:  "bg-accent-soft text-accent-foreground",
  success: "bg-success-soft text-success",
  info:    "bg-info-soft text-info",
  warning: "bg-warning-soft text-warning",
  danger:  "bg-destructive-soft text-destructive",
};

export function QuickAddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  if (!open) return null;

  const label = (key: string) => t(key, FALLBACK[key]?.label ?? key);
  const desc  = (key: string) => t(key, FALLBACK[key]?.desc ?? "");

  return (
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-black/50 animate-in fade-in" onClick={onClose} />
      <div
        className="absolute bottom-0 left-0 right-0 bg-card rounded-t-[24px] shadow-[var(--shadow-modal)] animate-in slide-in-from-bottom max-h-[85vh] flex flex-col"
        style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}
      >
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>
        <div className="flex items-center justify-between px-5 pb-3 pt-2">
          <div>
            <h3 className="text-[18px] font-bold text-foreground leading-tight">
              {t("nav.quickAdd.title", "নতুন কিছু যোগ করুন")}
            </h3>
            <p className="text-[13px] text-text-secondary mt-0.5">
              {t("nav.quickAdd.subtitle", "যা যোগ করতে চান তা বেছে নিন")}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label={t("common.aria.close", "বন্ধ করুন")}
            className="icon-btn text-text-secondary hover:bg-secondary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 pb-4 overflow-y-auto">
          {(() => {
            const primary = quickAddItems.slice(0, 3);
            const secondary = quickAddItems.slice(3);
            return (
              <>
                <div className="space-y-2">
                  {primary.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.labelKey}
                        to={item.path}
                        onClick={onClose}
                        className="flex items-center gap-3 p-3.5 rounded-2xl bg-card border border-border hover:border-primary/40 active:scale-[.98] transition-all"
                      >
                        <div className={`shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${TINT[item.tint]}`}>
                          <Icon className="h-6 w-6" strokeWidth={2.2} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] font-semibold text-foreground leading-tight">{label(item.labelKey)}</p>
                          <p className="text-[12px] text-text-secondary mt-0.5 leading-snug">{desc(item.descKey)}</p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
                <p className="text-[11px] font-medium text-text-secondary uppercase tracking-wide mt-5 mb-2 px-1">
                  {t("nav.quickAdd.moreLabel", "আরও")}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {secondary.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.labelKey}
                        to={item.path}
                        onClick={onClose}
                        className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl bg-card border border-border hover:border-primary/40 active:scale-[.98] transition-all min-h-[84px]"
                      >
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${TINT[item.tint]}`}>
                          <Icon className="h-5 w-5" strokeWidth={2.2} />
                        </div>
                        <p className="text-[12px] font-medium text-foreground text-center leading-tight">{label(item.labelKey)}</p>
                      </Link>
                    );
                  })}
                </div>
              </>
            );
          })()}
        </div>
      </div>
    </div>
  );
}