import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase client.
 * Reads VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY from env vars.
 * If env vars are missing (project not yet connected), exports `null`
 * so the app can still render in preview mode.
 */
const url = (import.meta as any).env?.VITE_SUPABASE_URL as string | undefined;
const anonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey) : null;

export const isSupabaseConfigured = Boolean(supabase);