import { useTranslation } from "react-i18next";
import { Download, X } from "lucide-react";
import { usePWAInstall } from "@/hooks/usePWAInstall";
import { toast } from "sonner";

/** Floating install prompt for Android/Chrome. Hidden on iOS (uses sheet). */
export function InstallBanner() {
  const { t } = useTranslation();
  const { isInstallable, isIOS, install, dismiss, canPrompt } = usePWAInstall();
  if (!isInstallable || isIOS || !canPrompt) return null;
  const onInstall = async () => {
    const ok = await install();
    if (ok) toast.success(t("pwa.install.success"));
  };
  return (
    <div
      role="dialog"
      aria-label={t("pwa.install.title")}
      className="cd-slide-up fixed left-3 right-3 z-50 rounded-2xl border border-border bg-card shadow-lg p-3 md:left-auto md:right-6 md:max-w-sm"
      style={{ bottom: "calc(80px + env(safe-area-inset-bottom))" }}
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#1B3A6B", color: "#C9A84C" }}>
          <Download className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-foreground truncate">{t("pwa.install.title")}</p>
          <p className="text-xs text-muted-foreground line-clamp-2">{t("pwa.install.subtitle")}</p>
        </div>
        <button
          onClick={() => dismiss(false)}
          aria-label={t("pwa.install.dismiss")}
          className="h-11 w-11 -m-2 flex items-center justify-center text-muted-foreground hover:text-foreground"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="mt-3 flex gap-2">
        <button
          onClick={() => dismiss(false)}
          className="flex-1 min-h-[44px] rounded-xl border border-border text-sm font-medium text-foreground active:scale-[0.98] transition"
        >
          {t("pwa.install.dismiss")}
        </button>
        <button
          onClick={onInstall}
          className="flex-1 min-h-[44px] rounded-xl text-sm font-semibold text-white active:scale-[0.98] transition"
          style={{ background: "#1B3A6B" }}
        >
          {t("pwa.install.button")}
        </button>
      </div>
    </div>
  );
}