import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import { SuperAdminLayout } from "@/components/superadmin/SuperAdminLayout";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";

export const Route = createFileRoute("/_authenticated/superadmin")({
  component: SuperAdminGuard,
});

function SuperAdminGuard() {
  const { isSuperAdmin, isLoading } = useSuperAdmin();
  const navigate = useNavigate();
  useEffect(() => {
    if (!isLoading && !isSuperAdmin) navigate({ to: "/dashboard" });
  }, [isLoading, isSuperAdmin, navigate]);
  if (isLoading) return <div className="flex min-h-[50vh] items-center justify-center"><LoadingSpinner /></div>;
  if (!isSuperAdmin) return null;
  return <SuperAdminLayout />;
}