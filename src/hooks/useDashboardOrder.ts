import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

const LS_KEY = "casediary_dashboard_order";

/**
 * Persist dashboard widget order to user_profiles.dashboard_widget_order.
 * Falls back to localStorage when offline / migration not applied yet.
 */
export function useDashboardOrder(defaultOrder: readonly string[]) {
  const { user } = useAuth();
  const [order, setOrder] = useState<string[]>(defaultOrder as string[]);
  const [hydrated, setHydrated] = useState(false);

  // 1. hydrate from LS instantly, then from DB
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(LS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as string[];
          setOrder(mergeWithDefaults(parsed, defaultOrder));
        }
      } catch { /* ignore */ }
    }
    setHydrated(true);
  }, [defaultOrder]);

  useEffect(() => {
    if (!user?.id || user.id === "demo-user" || !supabase) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase!
        .from("user_profiles")
        .select("dashboard_widget_order")
        .eq("id", user.id)
        .maybeSingle();
      if (cancelled || error || !data) return;
      const remote = (data as any).dashboard_widget_order as string[] | null;
      if (remote && remote.length) {
        setOrder(mergeWithDefaults(remote, defaultOrder));
      }
    })();
    return () => { cancelled = true; };
  }, [user?.id, defaultOrder]);

  const persist = useCallback((next: string[]) => {
    setOrder(next);
    try { window.localStorage.setItem(LS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    if (user?.id && user.id !== "demo-user" && supabase) {
      supabase.from("user_profiles")
        .update({ dashboard_widget_order: next })
        .eq("id", user.id)
        .then(({ error }) => {
          if (error && import.meta.env.DEV) {
            // Column may not exist if migration not applied — silently rely on LS.
            console.warn("[dashboard-order] DB persist failed:", error.message);
          }
        });
    }
  }, [user?.id]);

  const reset = useCallback(() => {
    persist([...defaultOrder]);
    try { window.localStorage.removeItem(LS_KEY); } catch { /* ignore */ }
  }, [defaultOrder, persist]);

  return { order, setOrder: persist, reset, hydrated };
}

function mergeWithDefaults(stored: string[], defaults: readonly string[]): string[] {
  const valid = stored.filter((k) => defaults.includes(k));
  const missing = defaults.filter((k) => !valid.includes(k));
  return [...valid, ...missing];
}