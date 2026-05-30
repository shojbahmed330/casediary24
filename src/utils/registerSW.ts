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
    const clearPreviewWorker = async () => {
      const hadController = !!navigator.serviceWorker.controller;
      const registrations = await navigator.serviceWorker.getRegistrations?.();
      await Promise.all((registrations ?? []).map((r) => r.unregister()));
      if ("caches" in window) {
        const names = await caches.keys();
        await Promise.all(names.filter((name) => name.startsWith("cd-")).map((name) => caches.delete(name)));
      }
      const reloadKey = "casediary_preview_sw_cleared";
      if (hadController && sessionStorage.getItem(reloadKey) !== "1") {
        sessionStorage.setItem(reloadKey, "1");
        window.location.reload();
      }
    };
    clearPreviewWorker().catch(() => { /* ignore */ });
    return;
  }

  navigator.serviceWorker.register("/sw.js").catch(() => { /* ignore */ });
}