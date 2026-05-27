import { createFileRoute, Outlet } from "@tanstack/react-router";
import { PortalAuthProvider } from "@/portal/PortalAuthContext";

export const Route = createFileRoute("/portal")({
  component: PortalShell,
});

function PortalShell() {
  return (
    <PortalAuthProvider>
      <Outlet />
    </PortalAuthProvider>
  );
}