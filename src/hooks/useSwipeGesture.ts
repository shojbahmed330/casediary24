import { useEffect, useRef } from "react";

type Opts = {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  threshold?: number;
};

/** Lightweight swipe detector. Attach to any HTMLElement ref. */
export function useSwipeGesture<T extends HTMLElement>(opts: Opts) {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const threshold = opts.threshold ?? 50;
    let sx = 0, sy = 0, t = 0;
    const ts = (e: TouchEvent) => {
      const tch = e.touches[0];
      sx = tch.clientX; sy = tch.clientY; t = Date.now();
    };
    const te = (e: TouchEvent) => {
      const tch = e.changedTouches[0];
      const dx = tch.clientX - sx;
      const dy = tch.clientY - sy;
      if (Date.now() - t > 600) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > threshold) opts.onSwipeRight?.();
        else if (dx < -threshold) opts.onSwipeLeft?.();
      } else {
        if (dy > threshold) opts.onSwipeDown?.();
        else if (dy < -threshold) opts.onSwipeUp?.();
      }
    };
    el.addEventListener("touchstart", ts, { passive: true });
    el.addEventListener("touchend", te, { passive: true });
    return () => {
      el.removeEventListener("touchstart", ts);
      el.removeEventListener("touchend", te);
    };
  }, [opts]);
  return ref;
}