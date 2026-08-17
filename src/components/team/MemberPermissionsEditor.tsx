import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  PERMISSION_KEYS,
  permissionsForRole,
  type PermissionKey,
} from "@/hooks/usePermissions";
import { useUpdateMemberPermissions, type MemberRow } from "@/hooks/useTeam";

/** Owner-only editor for per-member permission overrides (RBAC). */
export function MemberPermissionsEditor({ member }: { member: MemberRow }) {
  const { t } = useTranslation();
  const update = useUpdateMemberPermissions();
  const base = useMemo(() => permissionsForRole(member.role), [member.role]);
  const [draft, setDraft] = useState<Record<string, boolean>>(
    () => ({ ...(member.permission_overrides ?? {}) }),
  );

  const effective = (key: PermissionKey) =>
    typeof draft[key] === "boolean" ? draft[key] : base[key];

  const toggle = (key: PermissionKey, value: boolean) =>
    setDraft((prev) => {
      const next = { ...prev };
      if (value === base[key]) delete next[key];
      else next[key] = value;
      return next;
    });

  const save = async () => {
    try {
      await update.mutateAsync({ userId: member.id, overrides: draft });
      toast.success(t("team.permissions.saved", { defaultValue: "Permissions updated" }));
    } catch (e: any) {
      toast.error(e?.message ?? String(e));
    }
  };

  const overrideCount = Object.keys(draft).length;

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        {t("team.permissions.hint", {
          defaultValue:
            "Role defaults apply automatically. Toggle any item to grant or revoke it for this member only.",
        })}
      </p>
      <ul className="divide-y divide-border rounded-lg border border-border">
        {PERMISSION_KEYS.map((key) => (
          <li key={key} className="flex items-center justify-between gap-3 p-3 min-h-[52px]">
            <span className="text-sm">
              {t(`team.permissions.keys.${key}`, { defaultValue: key })}
              {typeof draft[key] === "boolean" && (
                <span className="ml-2 text-[10px] uppercase text-primary">
                  {t("team.permissions.custom", { defaultValue: "custom" })}
                </span>
              )}
            </span>
            <Switch
              checked={effective(key)}
              onCheckedChange={(v) => toggle(key, v)}
              aria-label={t(`team.permissions.keys.${key}`, { defaultValue: key })}
            />
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        {overrideCount > 0 && (
          <Button variant="ghost" className="flex-1 min-h-[44px]" onClick={() => setDraft({})}>
            {t("team.permissions.reset", { defaultValue: "Reset to role defaults" })}
          </Button>
        )}
        <Button className="flex-1 min-h-[44px]" onClick={save} disabled={update.isPending}>
          {t("common.save", { defaultValue: "Save" })}
        </Button>
      </div>
    </div>
  );
}
