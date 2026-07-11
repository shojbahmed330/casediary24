import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { quickAddItems, type QuickAddItem } from "./navItems";

/** Fallback labels — used when the i18n key is not present in a locale yet.
 * Phase 6 will move these into the locale JSON files. */
const FALLBACK: Record<string, { label: string; desc: string }> = {
  "nav.quickAdd.case":     { label: "নতুন মামলা",     desc: "মামলা ফাইল করুন" },
  "nav.quickAdd.client":   { label: "নতুন মক্কেল",    desc: "ক্লায়েন্ট যুক্ত করুন" },
  "nav.quickAdd.hearing":  { label: "নতুন তারিখ",     desc: "শুনানি নির্ধারণ" },
  "nav.quickAdd.task":     { label: "নতুন কাজ",       desc: "টাস্ক জোড় করুন" },
  "nav.quickAdd.document": { label: "নথি আপলোড",     desc: "PDF / ছবি / Word" },
  "nav.quickAdd.invoice":  { label: "নতুন বিল",       desc: "ইনভয়েস তৈরি" },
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
          <div className="grid grid-cols-2 gap-3">
            {quickAddItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.labelKey}
                  to={item.path}
                  onClick={onClose}
                  className="flex items-start gap-3 p-4 rounded-2xl bg-card border border-border hover:border-primary/40 active:scale-[.98] transition-all min-h-[80px]"
                >
                  <div className={`shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${TINT[item.tint]}`}>
                    <Icon className="h-6 w-6" strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold text-foreground leading-tight">{label(item.labelKey)}</p>
                    <p className="text-[12px] text-text-secondary mt-1 leading-snug">{desc(item.descKey)}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}