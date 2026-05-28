import { useCallback, useEffect, useState } from "react";
const DISMISS_KEY = "cd_install_dismissed_at";
const IOS_DISMISS_KEY = "cd_ios_install_dismissed_at";
const NEVER_KEY = "cd_install_never_show";
const DISMISS_DAYS = 7;
type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
function isIframe(): boolean { if (typeof window === "undefined") return false; try { return window.self !== window.top; } catch { return true; } }
function dismissedRecently(key: string): boolean {
  if (typeof localStorage === "undefined") return false;
  if (localStorage.getItem(NEVER_KEY)) return true;
  const at = localStorage.getItem(key);
  if (!at) return false;
  return (Date.now() - new Date(at).getTime()) / (1000 * 60 * 60 * 24) < DISMISS_DAYS;
}
export function usePWAInstall() {
  const [prompt, setPrompt] = useState<BIPEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || isIframe()) return;
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true;
    if (standalone) { setIsInstalled(true); return; }
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
    setIsIOS(ios);
    if (ios) { if (!dismissedRecently(IOS_DISMISS_KEY)) setIsInstallable(true); return; }
    const handler = (e: Event) => { e.preventDefault(); setPrompt(e as BIPEvent); if (!dismissedRecently(DISMISS_KEY)) setIsInstallable(true); };
    const onInstalled = () => { setIsInstalled(true); setIsInstallable(false); };
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", handler); window.removeEventListener("appinstalled", onInstalled); };
  }, []);
  const install = useCallback(async (): Promise<boolean> => {
    if (!prompt) return false;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === "accepted") { setIsInstalled(true); setIsInstallable(false); return true; }
    return false;
  }, [prompt]);
  const dismiss = useCallback((forever = false) => {
    setIsInstallable(false);
    try { localStorage.setItem(isIOS ? IOS_DISMISS_KEY : DISMISS_KEY, new Date().toISOString()); if (forever) localStorage.setItem(NEVER_KEY, "1"); } catch { /* ignore */ }
  }, [isIOS]);
  return { isInstallable, isInstalled, isIOS, install, dismiss, canPrompt: !!prompt };
}