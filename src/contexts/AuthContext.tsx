import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "@/lib/supabase";

interface AuthUser {
  id: string;
  email: string;
  full_name?: string;
  role?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginDemo: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEMO_KEY = "casediary_demo_user";

/**
 * AuthProvider — wraps the app and exposes Supabase auth state.
 * If Supabase is not yet connected, supports a "demo" login that
 * lets users preview the authenticated shell.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        if (mounted && data.session?.user) {
          setUser({
            id: data.session.user.id,
            email: data.session.user.email ?? "",
          });
        }
        supabase.auth.onAuthStateChange((_event, session) => {
          if (session?.user) {
            setUser({ id: session.user.id, email: session.user.email ?? "" });
          } else if (!localStorage.getItem(DEMO_KEY)) {
            setUser(null);
          }
        });
      }
      if (typeof window !== "undefined") {
        const demo = localStorage.getItem(DEMO_KEY);
        if (demo && mounted) {
          setUser(JSON.parse(demo));
        }
      }
      if (mounted) setLoading(false);
    };

    init();
    return () => {
      mounted = false;
    };
  }, []);

  const login = async (email: string, password: string) => {
    if (!supabase) throw new Error("Supabase not configured");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const loginDemo = () => {
    const demoUser: AuthUser = {
      id: "demo-user",
      email: "demo@casediary.app",
      full_name: "ডেমো ব্যবহারকারী",
      role: "owner",
    };
    localStorage.setItem(DEMO_KEY, JSON.stringify(demoUser));
    setUser(demoUser);
  };

  const logout = async () => {
    localStorage.removeItem(DEMO_KEY);
    if (supabase) await supabase.auth.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, loginDemo, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}