import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

/** Registers the production SW + persists a basic subscription record so
 *  the server can later deliver pushes (FCM or web-push VAPID). */
export function usePushSubscription() {
  const { user } = useAuth();
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(
    typeof window === "undefined" || !("Notification" in window) ? "unsupported" : Notification.permission,
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    setPermission(Notification.permission);
  }, []);

  const subscribe = useCallback(async () => {
    if (!user?.id || !user.firm_id) return false;
    if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) return false;
    setBusy(true);
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== "granted") return false;

      const reg = await navigator.serviceWorker.ready.catch(() => null);
      let endpoint: string | null = null;
      let p256dh: string | null = null;
      let auth: string | null = null;

      // Prefer firm-scoped VAPID key set in Settings → Notifications.
      // Falls back to the server-provided key, then to the build-time env var.
      const stored = typeof window !== "undefined" ? window.localStorage.getItem("vapid_public_key") ?? "" : "";
      let vapid = stored || (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined) || "";
      if (!vapid) {
        try {
          const res = await fetch("/api/vapid-public-key");
          if (res.ok) {
            const j = (await res.json()) as { publicKey?: string };
            if (j.publicKey) {
              vapid = j.publicKey;
              try { window.localStorage.setItem("vapid_public_key", vapid); } catch { /* ignore */ }
            }
          }
        } catch { /* ignore */ }
      }
      if (reg && vapid) {
        try {
          const sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(vapid),
          });
          const json = sub.toJSON();
          endpoint = json.endpoint ?? null;
          p256dh = json.keys?.p256dh ?? null;
          auth = json.keys?.auth ?? null;
        } catch { /* fallback: store device-only record */ }
      }

      await supabase.from("push_subscriptions").upsert({
        user_id: user.id,
        firm_id: user.firm_id,
        endpoint: endpoint ?? `local-${user.id}-${Date.now()}`,
        p256dh,
        auth,
        user_agent: navigator.userAgent,
      }, { onConflict: "endpoint" });

      return true;
    } finally {
      setBusy(false);
    }
  }, [user]);

  const unsubscribe = useCallback(async () => {
    if (!("serviceWorker" in navigator)) return;
    const reg = await navigator.serviceWorker.ready.catch(() => null);
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await sub.unsubscribe();
      await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
    }
  }, []);

  return { permission, busy, subscribe, unsubscribe, isSupported: permission !== "unsupported" };
}

function urlBase64ToUint8Array(base64: string): BufferSource {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  const buffer = new ArrayBuffer(raw.length);
  const out = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}