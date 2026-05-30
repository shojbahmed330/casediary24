import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import { SuperAdminLayout } from "@/components/superadmin/SuperAdminLayout";
import { SplashScreen } from "@/components/pwa/SplashScreen";

export const Route = createFileRoute("/_authenticated/superadmin")({
  component: SuperAdminGuard,
});

function SuperAdminGuard() {
  const { isSuperAdmin, isLoading } = useSuperAdmin();
  const navigate = useNavigate();
  useEffect(() => {
    if (!isLoading && !isSuperAdmin) navigate({ to: "/dashboard" });
  }, [isLoading, isSuperAdmin, navigate]);
  if (isLoading || !isSuperAdmin) return <SplashScreen />;
  return <SuperAdminLayout />;
}