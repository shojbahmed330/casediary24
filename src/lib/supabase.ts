import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase client — wired to the user's own Supabase project.
 * The anon (publishable) key is safe to ship in client code; RLS
 * policies on the database enforce row-level access.
 */
const SUPABASE_URL = "https://jkvsclmllkxpzpcvmhyt.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImprdnNjbG1sbGt4cHpwY3ZtaHl0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk3ODM4ODUsImV4cCI6MjA5NTM1OTg4NX0.TJ759h92-X1zarBdpvwpMEhPLz2nE7M8TXiE0cevpBE";

export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export const isSupabaseConfigured = true;