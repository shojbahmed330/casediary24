import { useTranslation } from "react-i18next";
import { Briefcase, CheckSquare, Calendar, Mail, Phone, MoreVertical, Star } from "lucide-react";
import { MemberAvatar } from "./MemberAvatar";
import type { MemberRow } from "@/hooks/useTeam";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePermissions } from "@/hooks/usePermissions";
import { cn } from "@/lib/utils";

function loadColor(n: number, thresholds: [number, number]) {
  if (n >= thresholds[1]) return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300";
  if (n >= thresholds[0]) return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300";
  return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300";
}

export function MemberCard({
  member,
  online,
  onTap,
  onChangeRole,
  onDeactivate,
  onRemove,
}: {
  member: MemberRow;
  online?: boolean;
  onTap?: () => void;
  onChangeRole?: () => void;
  onDeactivate?: () => void;
  onRemove?: () => void;
}) {
  const { t } = useTranslation();
  const { canManageTeam } = usePermissions();
  const cases = member.active_cases ?? 0;
  const tasks = member.pending_tasks ?? 0;
  const hearings = member.upcoming_hearings ?? 0;

  return (
    <div
      role="button"
      onClick={onTap}
      className="w-full text-left bg-card border border-border rounded-xl p-3 flex gap-3 hover:bg-accent/30 transition-colors min-h-[88px] active:scale-[0.99]"
    >
      <MemberAvatar name={member.full_name} url={member.avatar_url} size={48} online={online} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-foreground truncate">{member.full_name}</span>
          {member.role === "owner" && <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />}
        </div>
        <div className="text-xs text-text-secondary">{t(`team.role.${member.role}`)}</div>
        {(member.phone || (member as any).email) && (
          <div className="flex items-center gap-3 mt-1 text-xs text-text-secondary">
            {member.phone && (
              <a
                href={`tel:${member.phone}`}
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-1 hover:text-primary min-h-[24px]"
              >
                <Phone className="h-3 w-3" />
                {member.phone}
              </a>
            )}
            {(member as any).email && (
              <a
                href={`mailto:${(member as any).email}`}
                onClick={(e) => e.stopPropagation()}
                className="hover:text-primary"
              >
                <Mail className="h-3 w-3" />
              </a>
            )}
          </div>
        )}
        <div className="flex flex-wrap gap-1.5 mt-2">
          <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium", loadColor(cases, [6, 10]))}>
            <Briefcase className="h-3 w-3" /> {cases}
          </span>
          <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium", loadColor(tasks, [10, 20]))}>
            <CheckSquare className="h-3 w-3" /> {tasks}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
            <Calendar className="h-3 w-3" /> {hearings}
          </span>
        </div>
      </div>
      {canManageTeam && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              onClick={(e) => e.stopPropagation()}
              className="h-11 w-11 rounded-md hover:bg-accent inline-flex items-center justify-center text-text-secondary"
              aria-label="actions"
            >
              <MoreVertical className="h-5 w-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {member.role !== "owner" && (
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onChangeRole?.(); }}>
                {t("team.member.changeRole")}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onTap?.(); }}>
              {t("team.member.viewProfile")}
            </DropdownMenuItem>
            {member.role !== "owner" && (
              <>
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onDeactivate?.(); }}>
                  {t("team.member.deactivate")}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={(e) => { e.stopPropagation(); onRemove?.(); }}
                  className="text-red-600"
                >
                  {t("team.member.remove")}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}