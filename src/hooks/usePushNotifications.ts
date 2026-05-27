import { useCallback, useEffect, useState } from "react";

type Perm = "default" | "granted" | "denied" | "unsupported";

export function usePushNotifications() {
  const [permission, setPermission] = useState<Perm>("default");
  const isSupported = typeof window !== "undefined" && "Notification" in window;

  useEffect(() => {
    if (!isSupported) {
      setPermission("unsupported");
      return;
    }
    setPermission(Notification.permission as Perm);
  }, [isSupported]);

  const requestPermission = useCallback(async () => {
    if (!isSupported) return false;
    const result = await Notification.requestPermission();
    setPermission(result as Perm);
    return result === "granted";
  }, [isSupported]);

  const sendPush = useCallback(
    (
      title: string,
      options: NotificationOptions & { url?: string } = {},
    ) => {
      if (!isSupported || Notification.permission !== "granted") return;
      try {
        const { url, ...rest } = options;
        const n = new Notification(title, {
          icon: "/icon-192.png",
          badge: "/badge-72.png",
          ...rest,
        });
        n.onclick = () => {
          window.focus();
          if (url) window.location.href = url;
          n.close();
        };
      } catch {
        // ignore
      }
    },
    [isSupported],
  );

  return { permission, requestPermission, sendPush, isSupported };
}
