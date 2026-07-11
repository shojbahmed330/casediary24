import { Link } from "@tanstack/react-router";
import { LogOut, X, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Avatar } from "@/components/cd/Avatar";
import { useAuth } from "@/contexts/AuthContext";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { moreGroups } from "./navItems";

/** Bangla fallbacks (Phase 6 will migrate these into locale JSON). */
const FALLBACK: Record<string, string> = {
  "nav.groups.daily":     "দৈনিক কাজ",
  "nav.groups.finance":   "মামলা ও বিলিং",
  "nav.groups.tools":     "সরঞ্জাম",
  "nav.desc.calendar":    "শুনানি ও তারিখ",
  "nav.desc.tasks":       "টাস্ক তালিকা",
  "nav.desc.documents":   "নথি ও ফাইল",
  "nav.desc.billing":     "ইনভয়েস ও পেমেন্ট",
  "nav.desc.reports":     "রিপোর্ট ও বিশ্লেষণ",
  "nav.desc.ai":          "AI সহকারী",
  "nav.desc.team":        "টিম ও অনুমতি",
  "nav.desc.settings":    "সেটিংস",
};
const label = (t: (k: string, d: string) => string, key: string) =>
  t(key, FALLBACK[key] ?? key) as unknown as string;

export function MoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const { isSuperAdmin } = useSuperAdmin();

  if (!open) return null;

  return (
    <div className="md:hidden fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/50 animate-in fade-in" onClick={onClose} />
      <div
        className="absolute bottom-0 left-0 right-0 bg-card rounded-t-[24px] shadow-[var(--shadow-modal)] animate-in slide-in-from-bottom max-h-[85vh] flex flex-col"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>
        <div className="flex items-center justify-between px-5 pb-3 pt-2">
          <h3 className="text-[18px] font-bold text-foreground">{t("nav.more")}</h3>
          <div className="flex items-center gap-1">
            <LanguageSwitcher compact />
            <button
              onClick={onClose}
              aria-label={t("common.aria.close")}
              className="icon-btn text-text-secondary hover:bg-secondary"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-5">
          {moreGroups.map((group) => (
            <section key={group.labelKey}>
              <h4 className="px-2 pb-2 text-[12px] font-semibold uppercase tracking-wider text-text-secondary">
                {label(t, group.labelKey)}
              </h4>
              <div className="rounded-2xl border border-border overflow-hidden divide-y divide-border">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={onClose}
                      className="flex items-center gap-3 px-4 py-3 min-h-[64px] hover:bg-secondary active:bg-secondary transition-colors"
                    >
                      <div className="shrink-0 w-11 h-11 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
                        <Icon className="h-5 w-5" strokeWidth={2.2} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold text-foreground leading-tight">
                          {t(item.labelKey)}
                        </p>
                        {item.descKey && (
                          <p className="text-[12px] text-text-secondary mt-0.5 leading-snug">
                            {label(t, item.descKey)}
                          </p>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}

          {isSuperAdmin && (
            <section>
              <h4 className="px-2 pb-2 text-[12px] font-semibold uppercase tracking-wider text-destructive">
                {t("superadmin.title", "Super Admin")}
              </h4>
              <Link
                to="/superadmin"
                onClick={onClose}
                className="flex items-center gap-3 px-4 py-3 min-h-[64px] rounded-2xl bg-destructive-soft border border-destructive/20 hover:opacity-90"
              >
                <div className="shrink-0 w-11 h-11 rounded-xl bg-destructive/15 text-destructive flex items-center justify-center">
                  <ShieldCheck className="h-5 w-5" strokeWidth={2.4} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-bold text-destructive leading-tight">
                    {t("superadmin.title", "Super Admin")}
                  </p>
                  <p className="text-[12px] text-destructive/80 mt-0.5">
                    {t("superadmin.desc", "প্ল্যাটফর্ম নিয়ন্ত্রণ প্যানেল")}
                  </p>
                </div>
              </Link>
            </section>
          )}

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-secondary">
            <Avatar name={user?.full_name ?? user?.email ?? "User"} size="md" />
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-semibold truncate">{user?.full_name ?? t("nav.dashboard")}</p>
              <p className="text-[12px] text-text-secondary truncate">{user?.role ?? "lawyer"}</p>
            </div>
            <button
              onClick={() => { logout(); onClose(); }}
              className="flex items-center gap-1.5 px-3 min-h-[44px] rounded-lg text-[14px] font-semibold text-destructive hover:bg-destructive/10"
            >
              <LogOut className="h-4 w-4" />
              <span>{t("nav.logout")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}