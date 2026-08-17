import { useAuth, type UserRole } from "@/contexts/AuthContext";

export interface Permissions {
  canManageCases: boolean;
  canViewBilling: boolean;
  canManageBilling: boolean;
  canDeleteDocuments: boolean;
  canManageTeam: boolean;
  canViewReports: boolean;
  canManageClients: boolean;
  canInviteMembers: boolean;
  canChangeRoles: boolean;
  canViewAllCases: boolean;
  canAssignTasks: boolean;
}

export type PermissionKey = keyof Permissions;

/** Stable ordered list — used by the RBAC editor UI. */
export const PERMISSION_KEYS: PermissionKey[] = [
  "canManageCases",
  "canManageClients",
  "canViewAllCases",
  "canAssignTasks",
  "canViewBilling",
  "canManageBilling",
  "canDeleteDocuments",
  "canViewReports",
  "canManageTeam",
  "canInviteMembers",
  "canChangeRoles",
];

const has = (role: UserRole | undefined, roles: UserRole[]) =>
  !!role && roles.includes(role);

/** Role defaults. Overrides stored on user_profiles.permission_overrides win. */
export function permissionsForRole(role: UserRole | undefined): Permissions {
  return {
    canManageCases: has(role, ["owner", "senior_lawyer", "junior_lawyer"]),
    canViewBilling: has(role, ["owner", "senior_lawyer", "junior_lawyer"]),
    canManageBilling: has(role, ["owner", "senior_lawyer", "junior_lawyer"]),
    canDeleteDocuments: role === "owner",
    canManageTeam: has(role, ["owner", "senior_lawyer"]),
    canViewReports: has(role, ["owner", "senior_lawyer", "junior_lawyer"]),
    canManageClients: has(role, ["owner", "senior_lawyer", "junior_lawyer"]),
    canInviteMembers: has(role, ["owner", "senior_lawyer"]),
    canChangeRoles: role === "owner",
    canViewAllCases: has(role, ["owner", "senior_lawyer"]),
    canAssignTasks: has(role, ["owner", "senior_lawyer", "junior_lawyer"]),
  };
}

export type PermissionOverrides = Partial<Record<PermissionKey, boolean>>;

/** Merge role defaults with explicit per-member overrides. */
export function resolvePermissions(
  role: UserRole | undefined,
  overrides?: PermissionOverrides | null,
): Permissions {
  const base = permissionsForRole(role);
  if (!overrides) return base;
  // Owners always keep full control so a firm can never lock itself out.
  if (role === "owner") return base;
  const merged = { ...base };
  for (const key of PERMISSION_KEYS) {
    const v = overrides[key];
    if (typeof v === "boolean") merged[key] = v;
  }
  return merged;
}

export function usePermissions(): Permissions {
  const { user } = useAuth();
  return resolvePermissions(user?.role, user?.permission_overrides);
}
