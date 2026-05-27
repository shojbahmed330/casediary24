import type { ReactNode } from "react";
import { usePermissions, type Permissions } from "@/hooks/usePermissions";

export function PermissionGate({
  permission,
  fallback = null,
  children,
}: {
  permission: keyof Permissions;
  fallback?: ReactNode;
  children: ReactNode;
}) {
  const perms = usePermissions();
  if (!perms[permission]) return <>{fallback}</>;
  return <>{children}</>;
}