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

/** Explicit per-member permission grants/revocations (RBAC overrides). */
export type PermissionOverrideMap = Record<string, boolean>;

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  firm_id: string | null;
  firm_name: string | null;
  avatar_url: string | null;
  onboarding_completed: boolean;
  permission_overrides?: PermissionOverrideMap | null;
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
const AUTH_QUERY_TIMEOUT_MS = 10000;
const RECONCILE_FLAG_PREFIX = "casediary_firm_reconciled_";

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
    permission_overrides: null,
  };
}

function requireSupabase() {
  if (!supabase) {
    throw new Error(i18n.t("auth.supabaseMissing"));
  }
  return supabase;
}

type FetchProfileResult =
  | { status: "ok"; profile: AuthUser }
  | { status: "missing" }
  | { status: "error" };

async function fetchProfile(userId: string): Promise<FetchProfileResult> {
  if (!supabase) return { status: "error" };
  const BASE_COLS =
    "id, full_name, role, avatar_url, onboarding_completed, firm_id, firm_profiles(name)";
  const select = (cols: string) =>
    supabase!.from("user_profiles").select(cols).eq("id", userId).maybeSingle();

  // permission_overrides only exists after the Phase 3 migration is applied;
  // fall back gracefully so the app keeps working before that.
  let { data, error } = (await select(
    `${BASE_COLS.replace(", firm_profiles(name)", "")}, permission_overrides, firm_profiles(name)`,
  )) as { data: any; error: any };
  if (error && (error as any).code === "42703") {
    ({ data, error } = (await select(BASE_COLS)) as { data: any; error: any });
  }
  if (error) {
    if ((error as any).code === "PGRST116") return { status: "missing" };
    return { status: "error" };
  }
  if (!data) return { status: "missing" };
  const { data: authData } = await supabase.auth.getUser();
  return {
    status: "ok",
    profile: {
      id: data.id,
      email: authData.user?.email ?? "",
      full_name: data.full_name,
      role: data.role as UserRole,
      firm_id: data.firm_id,
      firm_name: (data as any).firm_profiles?.name ?? null,
      avatar_url: data.avatar_url,
      onboarding_completed: !!data.onboarding_completed,
      permission_overrides:
        ((data as any).permission_overrides as PermissionOverrideMap | null) ?? null,
    },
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
    // Never overwrite an existing firm_id. Re-check first.
    const { data: existing } = await supabase
      .from("user_profiles")
      .select("firm_id, firm_profiles(name)")
      .eq("id", userId)
      .maybeSingle();
    if (existing?.firm_id) {
      return {
        firm_id: existing.firm_id,
        firm_name: (existing as any).firm_profiles?.name ?? "",
      };
    }
    const defaultFirmName = (fullName?.trim() || email?.split("@")[0] || "My") + "'s Firm";
    // RPC bypasses RLS safely; direct insert+select would fail the firm SELECT
    // policy because the user is not linked to the new firm yet.
    const { data: newFirmId, error: fErr } = await supabase.rpc("create_firm", {
      p_name: defaultFirmName,
    });
    if (fErr || !newFirmId) return null;
    const firmId = newFirmId as string;
    if (existing) {
      await supabase
        .from("user_profiles")
        .update({ firm_id: firmId })
        .eq("id", userId);
    } else {
      await supabase.from("user_profiles").upsert({
        id: userId,
        firm_id: firmId,
        full_name: fullName || email?.split("@")[0] || "",
        email,
        role: "owner",
      }, { onConflict: "id" });
    }
    return { firm_id: firmId, firm_name: defaultFirmName };
  } catch {
    return null;
  }
}

/**
 * Recovery helper: prior versions of hydrateFromSession would auto-create
 * a new firm whenever a profile fetch timed out, silently moving the user
 * to an empty firm and stranding their real cases. This detects that
 * pattern (user has cases in a DIFFERENT firm, current firm is empty) and
 * re-assigns them back. Runs once per user; guarded by localStorage.
 */
async function reconcileFirmOwnership(
  userId: string,
  currentFirmId: string | null,
): Promise<{ firm_id: string; firm_name: string } | null> {
  if (!supabase || !currentFirmId) return null;
  try {
    const flagKey = RECONCILE_FLAG_PREFIX + userId;
    if (typeof window !== "undefined" && localStorage.getItem(flagKey)) return null;

    const { data: orphanCases } = await supabase
      .from("cases")
      .select("firm_id")
      .eq("assigned_lawyer_id", userId)
      .neq("firm_id", currentFirmId);

    const markDone = () => {
      if (typeof window !== "undefined") localStorage.setItem(flagKey, "1");
    };

    if (!orphanCases || orphanCases.length === 0) {
      markDone();
      return null;
    }

    const counts = new Map<string, number>();
    for (const c of orphanCases) {
      if (!c.firm_id) continue;
      counts.set(c.firm_id, (counts.get(c.firm_id) ?? 0) + 1);
    }
    let bestFirm: string | null = null;
    let bestCount = 0;
    for (const [fid, n] of counts) {
      if (n > bestCount) { bestFirm = fid; bestCount = n; }
    }
    if (!bestFirm) { markDone(); return null; }

    const { count: currentCaseCount } = await supabase
      .from("cases")
      .select("id", { count: "exact", head: true })
      .eq("firm_id", currentFirmId);

    if ((currentCaseCount ?? 0) > 0) { markDone(); return null; }

    const { error: upErr } = await supabase
      .from("user_profiles")
      .update({ firm_id: bestFirm })
      .eq("id", userId);
    if (upErr) return null;

    // Best-effort delete of the empty firm.
    await supabase.from("firm_profiles").delete().eq("id", currentFirmId);

    const { data: firmRow } = await supabase
      .from("firm_profiles")
      .select("name")
      .eq("id", bestFirm)
      .maybeSingle();

    markDone();
    if (import.meta.env.DEV) {
      console.info("[AuthContext] Reconciled firm ownership:", {
        userId, from: currentFirmId, to: bestFirm, recoveredCases: bestCount,
      });
    }
    return { firm_id: bestFirm, firm_name: firmRow?.name ?? "" };
  } catch (e) {
    if (import.meta.env.DEV) console.warn("[AuthContext] reconcile failed:", e);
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
    // Only seed a session-fallback user when we don't already have one.
    // Never DOWNGRADE an existing hydrated user (with firm_id) back to the
    // session fallback — this is what caused the "empty firm" bug on token refresh.
    const fallbackUser = userFromSession(s);
    setUser((current) => (current && current.id === s.user.id ? current : fallbackUser));

    const result = await withTimeout(fetchProfile(s.user.id));
    // Network error / timeout → leave existing user state alone.
    if (!result || result.status === "error") return;

    if (result.status === "missing") {
      const fullName = (s.user.user_metadata?.full_name as string) ?? "";
      const provisioned = await withTimeout(
        ensureFirmForUser(s.user.id, s.user.email ?? "", fullName),
      );
      if (provisioned) {
        const refreshed = await withTimeout(fetchProfile(s.user.id));
        if (refreshed && refreshed.status === "ok") {
          setUser(refreshed.profile);
          return;
        }
        setUser({
          id: s.user.id,
          email: s.user.email ?? "",
          full_name: fullName,
          role: "owner",
          firm_id: provisioned.firm_id,
          firm_name: provisioned.firm_name,
          avatar_url: null,
          onboarding_completed: false,
        });
      }
      return;
    }

    // status === "ok" — profile loaded successfully.
    setUser(result.profile);

    // Background: recover from the old firm-corruption bug if applicable.
    if (result.profile.firm_id) {
      void reconcileFirmOwnership(s.user.id, result.profile.firm_id).then((rec) => {
        if (rec) {
          setUser((prev) =>
            prev ? { ...prev, firm_id: rec.firm_id, firm_name: rec.firm_name } : prev,
          );
        }
      });
    }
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
          const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
            setSession(s);
            // Only re-hydrate profile on identity transitions. TOKEN_REFRESHED
            // and INITIAL_SESSION fire on tab focus / hourly refresh and used
            // to trigger the profile refetch that corrupted firm_id whenever
            // the request timed out.
            if (
              event !== "SIGNED_IN" &&
              event !== "SIGNED_OUT" &&
              event !== "USER_UPDATED"
            ) {
              return;
            }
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
      options: { redirectTo: `${window.location.origin}/auth/callback` },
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

    if (!signUp.session) {
      throw new Error(
        "Email confirmation is enabled. Confirm your email, then log in. " +
          "For instant signup, disable email confirmation in Supabase Auth settings.",
      );
    }

    let firmId: string | null = null;
    if (d.invite_code) {
      // RPC is used instead of a permissive firm_profiles SELECT policy.
      const { data: firmRows, error: fErr } = await sb.rpc("get_firm_by_invite_code", {
        p_code: d.invite_code.toUpperCase(),
      });
      const firm = Array.isArray(firmRows) ? firmRows[0] : firmRows;
      if (fErr || !firm) throw new Error(i18n.t("auth.invalidInvite"));
      firmId = firm.id;
    } else if (d.firm_name) {
      const { data: newFirmId, error: fErr } = await sb.rpc("create_firm", {
        p_name: d.firm_name,
        p_primary_court: d.primary_court ?? null,
        p_office_address: d.office_address ?? null,
        p_office_phone: d.office_phone ?? null,
        p_practice_areas: d.practice_areas ?? [],
      });
      if (fErr || !newFirmId) throw fErr ?? new Error("Could not create firm");
      firmId = newFirmId as string;
    }

    // The signup trigger already creates a minimal user_profiles row, so upsert
    // (not insert) is required here.
    const { error: pErr } = await sb.from("user_profiles").upsert({
      id: userId,
      firm_id: firmId,
      full_name: d.full_name,
      email: d.email,
      phone: d.phone,
      role: d.role,
      avatar_url: d.avatar_url ?? null,
      bar_council_id: d.bar_council_id,
      years_experience: d.years_experience,
      notification_sms: d.notification_sms ?? true,
      notification_app: d.notification_app ?? true,
      notification_task: d.notification_task ?? true,
      notification_payment: d.notification_payment ?? true,
      onboarding_completed: false,
    }, { onConflict: "id" });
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