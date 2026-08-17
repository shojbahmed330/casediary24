import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Phone, Mail, MessageCircle, AlertTriangle } from "lucide-react";
import { MemberAvatar } from "./MemberAvatar";
import { PerformanceCards } from "./PerformanceCards";
import { MemberPicker } from "./MemberPicker";
import { MemberPermissionsEditor } from "./MemberPermissionsEditor";
import { usePermissions } from "@/hooks/usePermissions";
import { useDeactivateMember, useRemoveMember, useUpdateMemberRole, type MemberRow } from "@/hooks/useTeam";
import { type UserRole } from "@/contexts/AuthContext";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

const ROLES: UserRole[] = ["senior_lawyer", "junior_lawyer", "clerk", "intern"];

export function MemberDetailSheet({
  open,
  onOpenChange,
  member,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  member: MemberRow | null;
}) {
  const { t } = useTranslation();
  const { canChangeRoles, canManageTeam } = usePermissions();
  const updateRole = useUpdateMemberRole();
  const deactivate = useDeactivateMember();
  const remove = useRemoveMember();
  const [showDeactivate, setShowDeactivate] = useState(false);
  const [showRemove, setShowRemove] = useState(false);
  const [reassignTo, setReassignTo] = useState<string | null>(null);
  const [editingRole, setEditingRole] = useState(false);
  const [newRole, setNewRole] = useState<UserRole | null>(null);

  if (!member) return null;

  const handleRoleSave = async () => {
    if (!newRole) return;
    try {
      await updateRole.mutateAsync({ userId: member.id, role: newRole });
      toast.success(t("team.feedback.roleChanged"));
      setEditingRole(false);
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="max-h-[92vh] overflow-y-auto p-0">
          <div className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground p-5">
            <div className="flex items-center gap-3">
              <MemberAvatar name={member.full_name} url={member.avatar_url} size={64} />
              <div className="min-w-0">
                <h3 className="text-lg font-bold truncate">{member.full_name}</h3>
                <span className="inline-block bg-white/20 rounded-full px-2 py-0.5 text-xs mt-1">
                  {t(`team.role.${member.role}`)}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 mt-3 text-sm">
              {member.phone && (
                <a href={`tel:${member.phone}`} className="bg-white/20 rounded-md p-2"><Phone className="h-4 w-4" /></a>
              )}
              {member.phone && (
                <a href={`https://wa.me/${member.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="bg-white/20 rounded-md p-2"><MessageCircle className="h-4 w-4" /></a>
              )}
              <span className="ml-auto text-xs opacity-80">{new Date(member.created_at).toLocaleDateString()}</span>
            </div>
          </div>

          <div className="p-4 space-y-5">
            <section>
              <h4 className="text-sm font-semibold mb-2">{t("team.performance.title")}</h4>
              <PerformanceCards userId={member.id} />
            </section>

            {canChangeRoles && member.role !== "owner" && (
              <section className="space-y-2">
                <h4 className="text-sm font-semibold">{t("team.member.changeRole")}</h4>
                {!editingRole ? (
                  <Button variant="outline" onClick={() => { setEditingRole(true); setNewRole(member.role); }}>
                    {t("team.member.changeRole")}
                  </Button>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      {ROLES.map((r) => (
                        <button
                          key={r}
                          onClick={() => setNewRole(r)}
                          className={cn(
                            "rounded-lg border p-3 text-left min-h-[56px]",
                            newRole === r ? "border-primary bg-primary/5" : "border-border",
                          )}
                        >
                          <div className="font-medium text-sm">{t(`team.role.${r}`)}</div>
                        </button>
                      ))}
                    </div>
                    <div className="rounded-md bg-amber-50 dark:bg-amber-900/20 border border-amber-300 p-2 text-xs flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                      <span>{t("team.confirm.roleChangeWarn")}</span>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="ghost" className="flex-1" onClick={() => setEditingRole(false)}>{t("common.cancel", "Cancel")}</Button>
                      <Button className="flex-1" onClick={handleRoleSave} disabled={updateRole.isPending}>{t("team.confirm.confirm")}</Button>
                    </div>
                  </div>
                )}
              </section>
            )}

            {canManageTeam && member.role !== "owner" && (
              <section className="space-y-2">
                <h4 className="text-sm font-semibold">
                  {t("team.permissions.title", { defaultValue: "Permissions" })}
                </h4>
                <MemberPermissionsEditor member={member} />
              </section>
            )}

            {canManageTeam && member.role !== "owner" && (
              <section className="grid grid-cols-2 gap-2">
                <Button variant="outline" className="text-red-600 border-red-300 min-h-[44px]" onClick={() => setShowDeactivate(true)}>
                  {member.is_active ? t("team.member.deactivate") : t("team.member.reactivate")}
                </Button>
                <Button variant="destructive" className="min-h-[44px]" onClick={() => setShowRemove(true)}>
                  {t("team.member.remove")}
                </Button>
              </section>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={showDeactivate} onOpenChange={setShowDeactivate}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("team.confirm.deactivateTitle", { name: member.full_name })}</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <ul className="list-disc pl-5 text-sm space-y-1 mt-2">
                <li>{t("team.confirm.deactivate1")}</li>
                <li>{t("team.confirm.deactivate2")}</li>
                <li>{t("team.confirm.deactivate3")}</li>
              </ul>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel", "Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={async () => {
                try {
                  await deactivate.mutateAsync({ userId: member.id, active: !member.is_active });
                  toast.success(member.is_active ? t("team.feedback.deactivated") : t("team.feedback.reactivated"));
                  setShowDeactivate(false);
                  onOpenChange(false);
                } catch (e: any) { toast.error(e.message); }
              }}
            >
              {member.is_active ? t("team.member.deactivate") : t("team.member.reactivate")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showRemove} onOpenChange={setShowRemove}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("team.confirm.removeTitle", { name: member.full_name })}</AlertDialogTitle>
            <AlertDialogDescription>{t("team.confirm.removeWarn")}</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("team.confirm.removeReassign")}</label>
            <MemberPicker value={reassignTo} onChange={(v) => setReassignTo(v as string)} excludeIds={[member.id]} />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel", "Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={async () => {
                try {
                  await remove.mutateAsync({ userId: member.id, reassignTo: reassignTo ?? undefined });
                  toast.success(t("team.feedback.removed"));
                  setShowRemove(false);
                  onOpenChange(false);
                } catch (e: any) { toast.error(e.message); }
              }}
            >
              {t("team.member.remove")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}