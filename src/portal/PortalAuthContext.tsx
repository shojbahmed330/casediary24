import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";

export interface PortalClient {
  clientId: string;
  clientName: string;
  firmId: string;
  firmName: string;
  sessionToken: string;
  assignedLawyerId: string | null;
}

interface Ctx {
  client: PortalClient | null;
  isLoading: boolean;
  setClient: (c: PortalClient | null) => void;
  logout: () => void;
  refresh: () => Promise<void>;
}

const PortalAuthContext = createContext<Ctx | undefined>(undefined);
const STORAGE_KEY = "casediary_portal_session";

export function PortalAuthProvider({ children }: { children: ReactNode }) {
  const [client, setClientState] = useState<PortalClient | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const setClient = useCallback((c: PortalClient | null) => {
    setClientState(c);
    if (typeof window === "undefined") return;
    if (c) localStorage.setItem(STORAGE_KEY, JSON.stringify(c));
    else localStorage.removeItem(STORAGE_KEY);
  }, []);

  const validate = useCallback(async (token: string): Promise<PortalClient | null> => {
    const { data, error } = await supabase.rpc("validate_portal_session", { p_session_token: token });
    if (error || !data || !(data as any).valid) return null;
    const d = data as any;
    return {
      clientId: d.client_id,
      clientName: d.client_name,
      firmId: d.firm_id,
      firmName: d.firm_name,
      sessionToken: token,
      assignedLawyerId: d.assigned_lawyer_id ?? null,
    };
  }, []);

  const refresh = useCallback(async () => {
    if (typeof window === "undefined") return;
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      setClient(null);
      return;
    }
    try {
      const parsed = JSON.parse(stored) as PortalClient;
      const fresh = await validate(parsed.sessionToken);
      setClient(fresh);
    } catch {
      setClient(null);
    }
  }, [setClient, validate]);

  useEffect(() => {
    (async () => {
      await refresh();
      setIsLoading(false);
    })();
  }, [refresh]);

  const logout = useCallback(() => setClient(null), [setClient]);

  return (
    <PortalAuthContext.Provider value={{ client, isLoading, setClient, logout, refresh }}>
      {children}
    </PortalAuthContext.Provider>
  );
}

export function usePortalAuth() {
  const ctx = useContext(PortalAuthContext);
  if (!ctx) throw new Error("usePortalAuth must be used within PortalAuthProvider");
  return ctx;
}