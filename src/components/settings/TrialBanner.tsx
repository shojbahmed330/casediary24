import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, Clock, X, Crown } from "lucide-react";
import { useSubscription } from "@/hooks/useSettings";

const DISMISS_KEY = "casediary_trial_banner_dismissed";

function bnNum(n: number) {
  const map = ["০","১","২","৩","৪","৫","৬","৭","৮","৯"];
  return String(n).replace(/\d/g, (d) => map[+d]);
}

export function TrialBanner() {
  const { t } = useTranslation();
  const { subscription, trialDaysLeft, isLoading } = useSubscription();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(DISMISS_KEY);
    if (saved === new Date().toDateString()) setDismissed(true);
  }, []);

  if (isLoading || !subscription || subscription.plan !== "trial") return null;

  const days = trialDaysLeft;

  // Expired — full-page overlay
  if (days <= 0) {
    return (
      <div className="fixed inset-0 z-[100] bg-background/95 backdrop-blur flex items-center justify-center p-6">
        <div className="max-w-sm w-full bg-card rounded-2xl p-6 shadow-2xl text-center">
          <div className="w-14 h-14 rounded-full bg-red-100 text-red-700 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-semibold mb-2">{t("settings.trial.expiredTitle")}</h2>
          <p className="text-sm text-text-secondary mb-5">{t("settings.trial.expiredDesc")}</p>
          <div className="space-y-2">
            <Link to="/settings/subscription" className="block w-full h-11 rounded-full bg-[#C9A84C] text-white font-medium leading-[44px]">
              {t("settings.trial.upgrade")}
            </Link>
            <Link to="/settings/export" className="block w-full h-11 rounded-full border border-border text-foreground font-medium leading-[44px]">
              {t("settings.trial.exportData")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Banner state
  const tone =
    days <= 2 ? { bg: "bg-red-50 border-red-200 text-red-800", icon: AlertTriangle }
    : days <= 7 ? { bg: "bg-amber-50 border-amber-200 text-amber-900", icon: AlertTriangle }
    : { bg: "bg-[#FAF6E8] border-[#C9A84C]/40 text-[#5a4a1c]", icon: Clock };

  const canDismiss = days > 7;
  if (canDismiss && dismissed) return null;

  const Icon = tone.icon;

  return (
    <div className={`border-b ${tone.bg} print:hidden`}>
      <div className="max-w-screen-2xl mx-auto px-4 py-2.5 flex items-center gap-3">
        <Icon className="w-4 h-4 shrink-0" />
        <p className="text-xs flex-1 leading-snug">
          {days <= 2
            ? t("settings.trial.urgent", { days: bnNum(days) })
            : days <= 7
            ? t("settings.trial.soon", { days: bnNum(days) })
            : t("settings.trial.normal", { days: bnNum(days) })}
        </p>
        <Link
          to="/settings/subscription"
          className="shrink-0 h-8 px-3 rounded-full bg-foreground text-background text-xs font-medium inline-flex items-center gap-1"
        >
          <Crown className="w-3 h-3" />
          {t("settings.trial.upgrade")}
        </Link>
        {canDismiss && (
          <button
            onClick={() => {
              localStorage.setItem(DISMISS_KEY, new Date().toDateString());
              setDismissed(true);
            }}
            className="shrink-0 w-7 h-7 -m-1 flex items-center justify-center text-foreground/60 hover:text-foreground"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}