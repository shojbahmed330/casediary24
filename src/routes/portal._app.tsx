import { createFileRoute, Outlet } from "@tanstack/react-router";
import { PortalGuard } from "@/portal/components/PortalGuard";

export const Route = createFileRoute("/portal/_app")({
  component: () => (
    <PortalGuard>
      <Outlet />
    </PortalGuard>
  ),
});