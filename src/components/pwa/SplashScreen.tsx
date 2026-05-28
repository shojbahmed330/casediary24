import { useTranslation } from "react-i18next";
import { Scale } from "lucide-react";

/** Full-screen splash with logo + tagline. Shown during auth bootstrap. */
export function SplashScreen() {
  const { t } = useTranslation();
  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center"
      style={{ background: "#1B3A6B", paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
      role="status"
      aria-live="polite"
    >
      <div className="cd-splash-logo w-24 h-24 rounded-3xl flex items-center justify-center mb-6" style={{ background: "#C9A84C" }}>
        <Scale className="w-12 h-12" style={{ color: "#1B3A6B" }} />
      </div>
      <h1 className="cd-splash-text text-2xl font-bold text-white mb-1">{t("common.appName")}</h1>
      <p className="cd-splash-text text-sm" style={{ color: "#C9A84C", opacity: 0.9 }}>{t("common.tagline")}</p>
      <div className="cd-splash-text mt-8 flex items-center gap-2 text-white/60 text-xs">
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-white/60 animate-pulse" />
        {t("pwa.splash.loading")}
      </div>
    </div>
  );
}