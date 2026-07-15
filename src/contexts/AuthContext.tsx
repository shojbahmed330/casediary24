import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import i18n from "@/i18n";

export type UserRole = "owner" | "senior_lawyer" | "junior_lawyer" | "clerk" | "intern";

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  firm_id: string | null;
  firm_name: string | null;
  avatar_url: string | null;
  onboarding_completed: boolean;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  // firm (when creating)
  firm_name?: string;
  primary_court?: string;
  bar_council_id?: string;
  office_address?: string;
  office_phone?: string;
  practice_areas?: string[];
  // OR join existing firm
  invite_code?: string;
  // profile completion
  years_experience?: string;
  notification_sms?: boolean;
  notification_app?: boolean;
  notification_task?: boolean;
  notification_payment?: boolean;
  avatar_url?: string | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  session: Session | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  loginDemo: () => void;
  register: (data: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateProfile: (data: Partial<AuthUser> & Record<string, unknown>) => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const DEMO_KEY = "casediary_demo_user";
const AUTH_QUERY_TIMEOUT_MS = 5000;

function withTimeout<T>(promise: PromiseLike<T>, ms = AUTH_QUERY_TIMEOUT_MS): Promise<T | null> {
  return Promise.race<T | null>([
    Promise.resolve(promise).catch(() => null),
    new Promise<null>((resolve) => window.setTimeout(() => resolve(null), ms)),
  ]);
}

function userFromSession(s: Session): AuthUser {
  return {
    id: s.user.id,
    email: s.user.email ?? "",
    full_name: (s.user.user_metadata?.full_name as string) ?? s.user.email?.split("@")[0] ?? "",
    role: "owner",
    firm_id: null,
    firm_name: null,
    avatar_url: null,
    onboarding_completed: true,
  };
}

function requireSupabase() {
  if (!supabase) {
    throw new Error(i18n.t("auth.supabaseMissing"));
  }
  return supabase;
}

async function fetchProfile(userId: string): Promise<AuthUser | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("user_profiles")
    .select(
      "id, full_name, role, avatar_url, onboarding_completed, firm_id, firm_profiles(name)",
    )
    .eq("id", userId)
    .maybeSingle();
  if (error || !data) return null;
  const { data: authData } = await supabase.auth.getUser();
  return {
    id: data.id,
    email: authData.user?.email ?? "",
    full_name: data.full_name,
    role: data.role as UserRole,
    firm_id: data.firm_id,
    firm_name: (data as any).firm_profiles?.name ?? null,
    avatar_url: data.avatar_url,
    onboarding_completed: !!data.onboarding_completed,
  };
}

/**
 * Ensures the authenticated user has a firm_id. If their user_profile row
 * is missing or has no firm_id (e.g. Google OAuth signup, or a profile that
 * skipped onboarding), auto-create a default firm and link it. This prevents
 * the "No firm" error on the first Save action.
 */
async function ensureFirmForUser(
  userId: string,
  email: string,
  fullName: string,
): Promise<{ firm_id: string; firm_name: string } | null> {
  if (!supabase) return null;
  try {
    const defaultFirmName = (fullName?.trim() || email?.split("@")[0] || "My") + "'s Firm";
    const { data: firm, error: fErr } = await supabase
      .from("firm_profiles")
      .insert({ name: defaultFirmName })
      .select("id, name")
      .single();
    if (fErr || !firm) return null;
    // Upsert profile with the new firm_id (covers both missing-profile and missing-firm_id cases)
    await supabase.from("user_profiles").upsert(
      {
        id: userId,
        firm_id: firm.id,
        full_name: fullName || email?.split("@")[0] || "",
        role: "owner",
      },
      { onConflict: "id" },
    );
    return { firm_id: firm.id, firm_name: firm.name };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const hydrateFromSession = useCallback(async (s: Session | null) => {
    if (!s?.user) {
      // fallback to demo if present
      const demo = typeof window !== "undefined" ? localStorage.getItem(DEMO_KEY) : null;
      setUser(demo ? JSON.parse(demo) : null);
      return;
    }
    // Set a session-backed user immediately so route changes never get stuck
    // behind a slow profile/role request. The detailed profile replaces it below.
    const fallbackUser = userFromSession(s);
    setUser((current) => (current?.id === s.user.id ? current : fallbackUser));

    let profile = await withTimeout(fetchProfile(s.user.id));
    // Auto-provision a firm if the profile exists but has no firm_id,
    // OR if there is no profile row at all (e.g. Google OAuth signup).
    if (!profile || !profile.firm_id) {
      const fullName =
        profile?.full_name ||
        ((s.user.user_metadata?.full_name as string) ?? "");
      const provisioned = await withTimeout(ensureFirmForUser(
        s.user.id,
        s.user.email ?? "",
        fullName,
      ));
      if (provisioned) {
        const refreshed = await withTimeout(fetchProfile(s.user.id));
        profile = refreshed ?? {
          id: s.user.id,
          email: s.user.email ?? "",
          full_name: fullName,
          role: "owner",
          firm_id: provisioned.firm_id,
          firm_name: provisioned.firm_name,
          avatar_url: null,
          onboarding_completed: false,
        };
      }
    }
    setUser(
      profile ?? fallbackUser,
    );
  }, []);

  useEffect(() => {
    let unsub: (() => void) | undefined;
    let cancelled = false;
    // Safety: never let the splash hang forever if a network call stalls.
    const safetyTimer = setTimeout(() => {
      if (!cancelled) setLoading(false);
    }, 8000);
    (async () => {
      try {
        if (supabase) {
          const { data } = await supabase.auth.getSession();
          setSession(data.session);
          try {
            await hydrateFromSession(data.session);
          } catch (e) {
            if (import.meta.env.DEV) console.error("hydrateFromSession failed:", e);
          }
          const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
            setSession(s);
            // defer to avoid running async work inside callback
            setTimeout(() => hydrateFromSession(s).catch(() => {}), 0);
          });
          unsub = () => sub.subscription.unsubscribe();
        } else if (typeof window !== "undefined") {
          const demo = localStorage.getItem(DEMO_KEY);
          if (demo) setUser(JSON.parse(demo));
        }
      } finally {
        clearTimeout(safetyTimer);
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      clearTimeout(safetyTimer);
      unsub?.();
    };
  }, [hydrateFromSession]);

  const login = async (email: string, password: string) => {
    const sb = requireSupabase();
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const loginWithGoogle = async () => {
    const sb = requireSupabase();
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/dashboard` },
    });
    if (error) throw error;
  };

  const loginDemo = () => {
    const demoUser: AuthUser = {
      id: "demo-user",
      email: "demo@casediary.app",
      full_name: i18n.t("auth.demoUser"),
      role: "owner",
      firm_id: "demo-firm",
      firm_name: i18n.t("auth.demoFirm"),
      avatar_url: null,
      onboarding_completed: true,
    };
    localStorage.setItem(DEMO_KEY, JSON.stringify(demoUser));
    setUser(demoUser);
  };

  const register = async (d: RegisterPayload) => {
    const sb = requireSupabase();
    const { data: signUp, error: signErr } = await sb.auth.signUp({
      email: d.email,
      password: d.password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: { full_name: d.full_name, phone: d.phone },
      },
    });
    if (signErr) throw signErr;
    const userId = signUp.user?.id;
    if (!userId) return;

    let firmId: string | null = null;
    if (d.invite_code) {
      const { data: firm, error: fErr } = await sb
        .from("firm_profiles")
        .select("id")
        .eq("invite_code", d.invite_code.toUpperCase())
        .maybeSingle();
      if (fErr || !firm) throw new Error(i18n.t("auth.invalidInvite"));
      firmId = firm.id;
    } else if (d.firm_name) {
      const { data: firm, error: fErr } = await sb
        .from("firm_profiles")
        .insert({
          name: d.firm_name,
          primary_court: d.primary_court,
          address: d.office_address,
          phone: d.office_phone,
          practice_areas: d.practice_areas,
        })
        .select("id")
        .single();
      if (fErr) throw fErr;
      firmId = firm.id;
    }

    const { error: pErr } = await sb.from("user_profiles").insert({
      id: userId,
      firm_id: firmId,
      full_name: d.full_name,
      phone: d.phone,
      role: d.role,
      avatar_url: d.avatar_url ?? null,
      bar_council_id: d.bar_council_id,
      years_experience: d.years_experience,
      practice_areas: d.practice_areas,
      notification_sms: d.notification_sms ?? true,
      notification_app: d.notification_app ?? true,
      notification_task: d.notification_task ?? true,
      notification_payment: d.notification_payment ?? true,
      onboarding_completed: false,
    });
    if (pErr) throw pErr;
  };

  const logout = async () => {
    localStorage.removeItem(DEMO_KEY);
    if (supabase) await supabase.auth.signOut();
    setUser(null);
    setSession(null);
  };

  const resetPassword = async (email: string) => {
    const sb = requireSupabase();
    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  };

  const updateProfile = async (data: Partial<AuthUser> & Record<string, unknown>) => {
    if (!user) return;
    if (user.id === "demo-user") {
      const next = { ...user, ...data } as AuthUser;
      localStorage.setItem(DEMO_KEY, JSON.stringify(next));
      setUser(next);
      return;
    }
    const sb = requireSupabase();
    const { error } = await sb.from("user_profiles").update(data).eq("id", user.id);
    if (error) throw error;
    const result = await fetchProfile(user.id);
    if (result.status === "ok") setUser(result.profile);
  };

  const refresh = async () => {
    if (!supabase || !session?.user) return;
    const result = await fetchProfile(session.user.id);
    if (result.status === "ok") setUser(result.profile);
  };

  return (
    <AuthContext.Provider
      value={{
        user, session, loading,
        login, loginWithGoogle, loginDemo, register, logout,
        resetPassword, updateProfile, refresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export { isSupabaseConfigured };