import { logActivity } from "@/utils/logActivity";

interface User { id?: string; firm_id?: string | null }

/** Lightweight analytics: writes events into activity_log (skipped in dev). */
export function trackEvent(user: User | null | undefined, eventName: string, metadata: Record<string, unknown> = {}) {
  if (import.meta.env.DEV) return;
  if (!user?.id || !user.firm_id) return;
  void logActivity({
    firmId: user.firm_id,
    userId: user.id,
    actionType: `analytics_${eventName}`,
    metadata: {
      ...metadata,
      timestamp: new Date().toISOString(),
      userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
      path: typeof window !== "undefined" ? window.location.pathname : "",
    },
  }).catch(() => { /* swallow analytics errors */ });
}