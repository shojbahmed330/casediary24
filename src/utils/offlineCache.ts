export const CACHE_KEYS = {
  TODAY_HEARINGS: "cd_cache_today_hearings",
  UPCOMING_HEARINGS: "cd_cache_upcoming_hearings",
  ACTIVE_CASES: "cd_cache_active_cases",
  MY_TASKS: "cd_cache_my_tasks",
  RECENT_CLIENTS: "cd_cache_recent_clients",
} as const;
type Entry<T> = { data: T; cachedAt: string; version: number };
export function setCachedData<T>(key: string, data: T): void {
  if (typeof localStorage === "undefined") return;
  try { localStorage.setItem(key, JSON.stringify({ data, cachedAt: new Date().toISOString(), version: 1 } satisfies Entry<T>)); } catch { /* ignore */ }
}
export function getCachedData<T>(key: string, maxAgeMinutes = 60): { data: T; cachedAt: string } | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const entry = JSON.parse(raw) as Entry<T>;
    const ageMin = (Date.now() - new Date(entry.cachedAt).getTime()) / 60000;
    if (ageMin > maxAgeMinutes) return null;
    return { data: entry.data, cachedAt: entry.cachedAt };
  } catch { return null; }
}