import { useTranslation } from "react-i18next";
import { Download, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { usePWAInstall } from "@/hooks/usePWAInstall";

/** Install card shown on Settings page. Hidden when already installed. */
export function InstallCTACard() {
  const { t } = useTranslation();
  const { isInstalled, isInstallable, isIOS, canPrompt, install } = usePWAInstall();

  if (isInstalled) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 mb-4">
        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
        <span className="text-sm text-foreground">{t("pwa.install.alreadyInstalled")}</span>
      </div>
    );
  }
  if (!isInstallable && !isIOS) return null;

  const onClick = async () => {
    if (isIOS) { toast.info(t("pwa.install.iosTitle")); return; }
    const ok = await install();
    if (ok) toast.success(t("pwa.install.success"));
  };

  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 rounded-2xl border border-border bg-card p-4 mb-4 min-h-[64px] text-left active:scale-[0.99] transition"
    >
      <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "#1B3A6B", color: "#C9A84C" }}>
        <Download className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground">{t("pwa.install.fromSettings")}</p>
        <p className="text-xs text-muted-foreground line-clamp-1">{t("pwa.install.subtitle")}</p>
      </div>
      <span className="text-xs font-semibold text-primary">{t("pwa.install.button")}</span>
    </button>
  );
}