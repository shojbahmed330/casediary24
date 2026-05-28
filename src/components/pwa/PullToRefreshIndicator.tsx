import { useTranslation } from "react-i18next";
import { RotateCw } from "lucide-react";

interface Props { pull: number; threshold: number; refreshing: boolean; }

export function PullToRefreshIndicator({ pull, threshold, refreshing }: Props) {
  const { t } = useTranslation();
  if (pull <= 0 && !refreshing) return null;
  const ready = pull >= threshold;
  const rotate = Math.min(360, (pull / threshold) * 360);
  return (
    <div
      className="pointer-events-none flex items-center justify-center gap-2 text-xs text-muted-foreground transition-[height]"
      style={{ height: Math.max(pull, refreshing ? threshold : 0) }}
      role="status"
      aria-live="polite"
    >
      <RotateCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} style={refreshing ? undefined : { transform: `rotate(${rotate}deg)` }} />
      <span>{refreshing ? t("pwa.pullRefresh.refreshing") : ready ? t("pwa.pullRefresh.release") : t("pwa.pullRefresh.pull")}</span>
    </div>
  );
}