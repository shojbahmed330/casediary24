import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUp } from "lucide-react";

export function ScrollToTop() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  if (!visible) return null;
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label={t("common.scrollTop")}
      className="cd-slide-up fixed right-4 z-30 w-11 h-11 rounded-full bg-card border border-border shadow-lg flex items-center justify-center text-primary hover:scale-105 transition"
      style={{ bottom: "calc(150px + env(safe-area-inset-bottom))" }}
    >
      <ArrowUp className="w-5 h-5" />
    </button>
  );
}