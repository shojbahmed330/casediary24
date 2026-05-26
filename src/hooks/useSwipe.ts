import { useEffect, useRef } from "react";

/**
 * Lightweight horizontal swipe detector for touch + pointer devices.
 * Returns a ref to attach to the swipeable element.
 */
export function useSwipe<T extends HTMLElement>(opts: {
  onLeft?: () => void;
  onRight?: () => void;
  threshold?: number;
  enabled?: boolean;
}) {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || opts.enabled === false) return;
    const threshold = opts.threshold ?? 50;
    let startX = 0;
    let startY = 0;
    let tracking = false;

    const onStart = (e: TouchEvent) => {
      tracking = true;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    };
    const onEnd = (e: TouchEvent) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (Math.abs(dx) < threshold) return;
      if (Math.abs(dy) > Math.abs(dx)) return; // vertical scroll wins
      if (dx < 0) opts.onLeft?.();
      else opts.onRight?.();
    };

    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchend", onEnd);
    };
  }, [opts]);
  return ref;
}