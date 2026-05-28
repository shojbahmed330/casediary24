import { useTranslation } from "react-i18next";
import { Share, Plus, Smartphone, X } from "lucide-react";
import { usePWAInstall } from "@/hooks/usePWAInstall";

/** Bottom sheet shown on iOS Safari (no beforeinstallprompt). */
export function IOSInstallSheet() {
  const { t } = useTranslation();
  const { isInstallable, isIOS, dismiss } = usePWAInstall();
  if (!isInstallable || !isIOS) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end" role="dialog" aria-label={t("pwa.install.iosTitle")}>
      <div className="absolute inset-0 bg-black/40" onClick={() => dismiss(false)} />
      <div
        className="cd-slide-up relative w-full rounded-t-3xl bg-card text-foreground p-5"
        style={{ paddingBottom: "calc(20px + env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-muted" />
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: "#1B3A6B", color: "#C9A84C" }}>
            <Smartphone className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h2 className="text-base font-semibold">{t("pwa.install.iosTitle")}</h2>
            <p className="text-xs text-muted-foreground">{t("pwa.install.subtitle")}</p>
          </div>
          <button onClick={() => dismiss(false)} aria-label={t("pwa.install.dismiss")} className="h-11 w-11 -m-2 flex items-center justify-center text-muted-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>
        <ol className="space-y-3 mb-4">
          <li className="flex items-start gap-3 text-sm">
            <span className="w-7 h-7 rounded-full bg-muted text-foreground font-semibold flex items-center justify-center shrink-0">1</span>
            <span className="flex-1 flex items-center gap-2">{t("pwa.install.step1")}<Share className="w-4 h-4 text-primary shrink-0" /></span>
          </li>
          <li className="flex items-start gap-3 text-sm">
            <span className="w-7 h-7 rounded-full bg-muted text-foreground font-semibold flex items-center justify-center shrink-0">2</span>
            <span className="flex-1 flex items-center gap-2">{t("pwa.install.step2")}<Plus className="w-4 h-4 text-primary shrink-0" /></span>
          </li>
          <li className="flex items-start gap-3 text-sm">
            <span className="w-7 h-7 rounded-full bg-muted text-foreground font-semibold flex items-center justify-center shrink-0">3</span>
            <span className="flex-1">{t("pwa.install.step3")}</span>
          </li>
        </ol>
        <ul className="space-y-1.5 mb-5 text-xs text-muted-foreground">
          <li>• {t("pwa.install.benefit1")}</li>
          <li>• {t("pwa.install.benefit2")}</li>
          <li>• {t("pwa.install.benefit3")}</li>
        </ul>
        <div className="flex gap-2">
          <button onClick={() => dismiss(true)} className="flex-1 min-h-[44px] rounded-xl border border-border text-sm font-medium">
            {t("pwa.install.neverShow")}
          </button>
          <button onClick={() => dismiss(false)} className="flex-1 min-h-[44px] rounded-xl text-sm font-semibold text-white" style={{ background: "#1B3A6B" }}>
            {t("pwa.install.understood")}
          </button>
        </div>
      </div>
    </div>
  );
}