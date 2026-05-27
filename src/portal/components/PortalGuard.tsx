import { useEffect, type ReactNode } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { usePortalAuth } from "../PortalAuthContext";

export function PortalGuard({ children }: { children: ReactNode }) {
  const { client, isLoading } = usePortalAuth();
  const navigate = useNavigate();
  const { location } = useRouterState();

  useEffect(() => {
    if (!isLoading && !client) {
      navigate({ to: "/portal/login", search: { redirect: location.pathname } as any });
    }
  }, [client, isLoading, navigate, location.pathname]);

  if (isLoading || !client) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#1B3A6B] text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="text-5xl">⚖️</div>
          <div className="text-lg font-semibold">CaseDiary</div>
          <div className="h-1 w-32 overflow-hidden rounded-full bg-white/20">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-[#C9A84C]" />
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}