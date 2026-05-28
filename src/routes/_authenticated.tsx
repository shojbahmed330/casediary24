import { createFileRoute, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { SplashScreen } from "@/components/pwa/SplashScreen";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login" });
  }, [loading, user, navigate]);

  // First-login: redirect to onboarding wizard
  useEffect(() => {
    if (!loading && user && !user.onboarding_completed && pathname !== "/onboarding") {
      navigate({ to: "/onboarding" });
    }
  }, [loading, user, pathname, navigate]);

  if (loading || !user) return <SplashScreen />;

  // Onboarding wizard renders bare (no AppLayout chrome)
  if (!user.onboarding_completed) return <Outlet />;

  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
}