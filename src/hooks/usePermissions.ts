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

const has = (role: UserRole | undefined, roles: UserRole[]) =>
  !!role && roles.includes(role);

export function usePermissions(): Permissions {
  const { user } = useAuth();
  const role = user?.role;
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