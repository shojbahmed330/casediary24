/** Register the production service worker, but only on real deployments
 *  (never inside the Lovable preview iframe). */
export function registerProductionSW() {
  if (typeof window === "undefined") return;
  if (!("serviceWorker" in navigator)) return;

  const inIframe = (() => { try { return window.self !== window.top; } catch { return true; } })();
  const host = window.location.hostname;
  const isPreview =
    host.includes("id-preview--") ||
    host.includes("lovableproject.com") ||
    host.endsWith("lovable.app") && host.includes("-dev");

  if (inIframe || isPreview || import.meta.env.DEV) {
    navigator.serviceWorker.getRegistrations?.().then((rs) => rs.forEach((r) => r.unregister()));
    return;
  }

  navigator.serviceWorker.register("/sw.js").catch(() => { /* ignore */ });
}