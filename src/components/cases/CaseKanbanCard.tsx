import { Link } from "@tanstack/react-router";
import { User, Calendar } from "lucide-react";
import { Avatar } from "@/components/cd/Avatar";
import { PRIORITY_BORDER } from "./CaseStatusBadge";
import type { CasePriority } from "@/hooks/useCases";
import { formatLocaleDate } from "@/utils/formatLocale";

export function CaseKanbanCard({ c }: { c: any }) {
  const priority = (c.priority ?? "normal") as NonNullable<CasePriority>;
  return (
    <Link
      to="/cases/$caseId"
      params={{ caseId: c.id }}
      className={`block bg-card rounded-lg border border-border border-l-[3px] ${PRIORITY_BORDER[priority]} p-2.5 shadow-sm hover:shadow-md transition`}
    >
      <p className="font-semibold text-sm text-foreground line-clamp-2">{c.case_title}</p>
      {c.clients?.full_name && (
        <p className="flex items-center gap-1 text-[11px] text-text-secondary mt-1 truncate">
          <User className="h-3 w-3" />
          {c.clients.full_name}
        </p>
      )}
      {c.next_hearing_date && (
        <p className="inline-flex items-center gap-1 text-[10px] text-accent-foreground bg-accent/15 px-1.5 rounded mt-1">
          <Calendar className="h-3 w-3" />
          {formatLocaleDate(c.next_hearing_date)}
        </p>
      )}
      {c.user_profiles && (
        <div className="flex justify-end mt-1">
          <Avatar name={c.user_profiles.full_name} src={c.user_profiles.avatar_url} size="xs" />
        </div>
      )}
    </Link>
  );
}