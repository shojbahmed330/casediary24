import { createFileRoute, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { SplashScreen } from "@/components/pwa/SplashScreen";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async ({ location }) => {
    if (!supabase) return;
    const result = await Promise.race([
      supabase.auth.getSession().catch(() => null),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000)),
    ]);
    const data = result?.data;
    if (!data?.session) {
      throw redirect({ to: "/login", search: { redirect: location.href } });
    }
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // First-login: redirect to onboarding wizard
  useEffect(() => {
    if (!loading && user && !user.onboarding_completed && pathname !== "/onboarding") {
      navigate({ to: "/onboarding", replace: true });
    }
  }, [loading, user, pathname, navigate]);

  if (loading) return <SplashScreen />;
  if (!user) return null;

  // Onboarding wizard renders bare (no AppLayout chrome)
  if (!user.onboarding_completed) return <Outlet />;

  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
}