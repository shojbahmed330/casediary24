import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

/** Returns whether the current user has the super_admin role. */
export function useSuperAdmin() {
  const { user } = useAuth();
  const q = useQuery({
    queryKey: ["super-admin", user?.id],
    enabled: !!user?.id && user.id !== "demo-user",
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user!.id)
        .eq("role", "super_admin")
        .maybeSingle();
      if (error) return false;
      return !!data;
    },
  });
  return { isSuperAdmin: !!q.data, isLoading: q.isLoading };
}