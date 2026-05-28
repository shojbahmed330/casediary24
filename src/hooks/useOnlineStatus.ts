import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

export function useOnlineStatus() {
  const qc = useQueryClient();
  const [isOnline, setIsOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  const [justReconnected, setJustReconnected] = useState(false);
  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      setJustReconnected(true);
      qc.invalidateQueries();
      window.setTimeout(() => setJustReconnected(false), 3000);
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [qc]);
  return { isOnline, justReconnected };
}