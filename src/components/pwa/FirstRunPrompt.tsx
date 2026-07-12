import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Bell, Download, X } from "lucide-react";
import { Button } from "@/components/cd/Button";
import { usePushSubscription } from "@/hooks/usePushSubscription";

const KEY = "casediary_first_run_seen_v1";

/** One-time banner shown after first successful login on a real deployment.
 *  Offers Install + Enable Notifications in a single dismissible card. */
export function FirstRunPrompt() {
  const { t } = useTranslation();
  const [show, setShow] = useState(false);
  const [installEvt, setInstallEvt] = useState<any>(null);
  const { permission, subscribe, busy, isSupported } = usePushSubscription();

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.localStorage.getItem(KEY) === "1") return;
    // Skip in preview iframes / dev — the SW is unregistered there.
    const inIframe = (() => { try { return window.self !== window.top; } catch { return true; } })();
    const host = window.location.hostname;
    const isPreview =
      host.includes("id-preview--") ||
      host.includes("lovableproject.com") ||
      (host.endsWith("lovable.app") && host.includes("-dev"));
    if (inIframe || isPreview || import.meta.env.DEV) return;

    const onInstall = (e: any) => { e.preventDefault(); setInstallEvt(e); };
    window.addEventListener("beforeinstallprompt", onInstall);
    // Defer to next tick so we don't flash during initial paint
    const tm = window.setTimeout(() => setShow(true), 1500);
    return () => {
      window.removeEventListener("beforeinstallprompt", onInstall);
      window.clearTimeout(tm);
    };
  }, []);

  const dismiss = () => {
    if (typeof window !== "undefined") window.localStorage.setItem(KEY, "1");
    setShow(false);
  };

  const install = async () => {
    if (!installEvt) return dismiss();
    try { await installEvt.prompt(); } catch { /* ignore */ }
    dismiss();
  };

  const enableNotif = async () => {
    await subscribe();
    dismiss();
  };

  if (!show) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-md rounded-2xl bg-card border border-border shadow-lg p-4">
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground">
            {t("pwa.firstRun.title", { defaultValue: "Get the best experience" })}
          </p>
          <p className="text-xs text-text-secondary mt-1">
            {t("pwa.firstRun.desc", { defaultValue: "Install the app and turn on notifications so you never miss a hearing." })}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {installEvt && (
              <Button onClick={install} className="!h-9 !px-3">
                <Download className="h-3.5 w-3.5" />
                {t("pwa.firstRun.install", { defaultValue: "Install" })}
              </Button>
            )}
            {isSupported && permission !== "granted" && (
              <Button variant="ghost" onClick={enableNotif} loading={busy} className="!h-9 !px-3">
                <Bell className="h-3.5 w-3.5" />
                {t("pwa.firstRun.enableNotif", { defaultValue: "Enable notifications" })}
              </Button>
            )}
            <Button variant="ghost" onClick={dismiss} className="!h-9 !px-3 ml-auto">
              {t("common.later", { defaultValue: "Later" })}
            </Button>
          </div>
        </div>
        <button onClick={dismiss} className="p-1 -mt-1 -mr-1 text-text-secondary hover:text-foreground" aria-label={t("common.aria.close")}>
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}