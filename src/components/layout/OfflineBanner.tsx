import { useTranslation } from "react-i18next";
import { WifiOff, Wifi, RotateCw } from "lucide-react";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

export function OfflineBanner() {
  const { t } = useTranslation();
  const { isOnline, justReconnected } = useOnlineStatus();
  if (isOnline && !justReconnected) return null;
  if (!isOnline) {
    return (
      <div role="status" className="cd-slide-down sticky top-0 z-40 flex items-center gap-2 min-h-[44px] px-4 bg-amber-100 text-amber-900 border-b border-amber-300 text-sm">
        <WifiOff className="w-4 h-4 shrink-0" />
        <span className="flex-1">{t("pwa.offline.message")}</span>
        <button onClick={() => window.location.reload()} className="h-9 w-9 rounded-full flex items-center justify-center hover:bg-amber-200" aria-label={t("pwa.offline.retry")}>
          <RotateCw className="w-4 h-4" />
        </button>
      </div>
    );
  }
  return (
    <div role="status" className="cd-slide-down sticky top-0 z-40 flex items-center gap-2 min-h-[44px] px-4 bg-emerald-100 text-emerald-900 border-b border-emerald-300 text-sm">
      <Wifi className="w-4 h-4 shrink-0" /><span>{t("pwa.offline.backOnline")}</span>
    </div>
  );
}