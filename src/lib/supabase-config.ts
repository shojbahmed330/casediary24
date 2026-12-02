// Central Supabase project configuration.
// The publishable/anon key is safe to ship in client code; RLS enforces access.
export const SUPABASE_URL = "https://grthuxfkdnrxtebryyvo.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_VNhF-HKJUZZoqDWD0xAfeQ_VQWLV09v";

// Public URL of the deployed app. Set APP_URL (server) or VITE_APP_URL (build)
// on the host; the onrender.com fallback is replaced once Render assigns it.
export const APP_URL =
  (typeof process !== "undefined" && process.env?.APP_URL) ||
  ((import.meta as { env?: Record<string, string | undefined> }).env?.VITE_APP_URL) ||
  "https://casediary.onrender.com";
