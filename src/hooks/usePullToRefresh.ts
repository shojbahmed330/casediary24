import { useEffect, useRef, useState } from "react";
import { haptics } from "@/utils/haptics";

const THRESHOLD = 70;
const MAX = 120;

export function usePullToRefresh(onRefresh: () => Promise<unknown> | unknown) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef<number | null>(null);
  const triggered = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ts = (e: TouchEvent) => {
      if (window.scrollY > 0 || refreshing) return;
      startY.current = e.touches[0].clientY;
      triggered.current = false;
    };
    const tm = (e: TouchEvent) => {
      if (startY.current == null || refreshing) return;
      const dy = e.touches[0].clientY - startY.current;
      if (dy <= 0) { setPull(0); return; }
      const damped = Math.min(MAX, dy * 0.5);
      setPull(damped);
      if (damped >= THRESHOLD && !triggered.current) {
        triggered.current = true;
        haptics.light();
      }
    };
    const te = async () => {
      const shouldRefresh = pull >= THRESHOLD;
      startY.current = null;
      if (shouldRefresh) {
        setRefreshing(true);
        setPull(THRESHOLD);
        try { await onRefresh(); } finally {
          setRefreshing(false);
          setPull(0);
        }
      } else {
        setPull(0);
      }
    };
    el.addEventListener("touchstart", ts, { passive: true });
    el.addEventListener("touchmove", tm, { passive: true });
    el.addEventListener("touchend", te, { passive: true });
    return () => {
      el.removeEventListener("touchstart", ts);
      el.removeEventListener("touchmove", tm);
      el.removeEventListener("touchend", te);
    };
  }, [onRefresh, pull, refreshing]);

  return { ref, pull, refreshing, threshold: THRESHOLD };
}