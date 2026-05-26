import { Link } from "@tanstack/react-router";
import { Calendar, User, Mic, MoreVertical } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Avatar } from "@/components/cd/Avatar";
import { CaseStatusBadge, PRIORITY_BORDER, PriorityChip } from "./CaseStatusBadge";
import type { CasePriority } from "@/hooks/useCases";
import { formatLocaleDate, relativeTime, daysUntil } from "@/utils/formatLocale";

export function CaseCard({ c, onMore }: { c: any; onMore?: (c: any) => void }) {
  const { t } = useTranslation();
  const next = c.next_hearing_date || c.court_dates?.[0]?.hearing_date;
  const days = next ? daysUntil(next) : null;
  const lawyer = c.user_profiles;
  const client = c.clients;
  const priority = (c.priority ?? "normal") as NonNullable<CasePriority>;
  return (
    <Link
      to="/cases/$caseId"
      params={{ caseId: c.id }}
      className={`block bg-card rounded-xl border border-border border-l-[3px] ${PRIORITY_BORDER[priority]} shadow-[var(--shadow-card)] p-3 active:scale-[0.99] transition`}
    >
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-[15px] text-foreground truncate">{c.case_title}</p>
          <p className="text-xs text-text-secondary truncate mt-0.5">
            {c.case_number ? `${t("cases.caseNo")}: ${c.case_number}` : t("cases.noNumber")}
            {c.court_name ? ` • ${c.court_name}` : ""}
          </p>
        </div>
        <CaseStatusBadge status={c.status} />
      </div>

      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center gap-1.5 text-xs text-foreground min-w-0">
          <User className="h-3.5 w-3.5 text-text-secondary shrink-0" />
          <span className="truncate">{client?.full_name ?? t("cases.noClient")}</span>
        </div>
        {lawyer && (
          <div className="flex items-center gap-1.5">
            <Avatar name={lawyer.full_name} src={lawyer.avatar_url} size="sm" />
            <span className="text-[11px] text-text-secondary truncate max-w-[80px]">{lawyer.full_name?.split(" ")[0]}</span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/60">
        <div className="flex items-center gap-2 min-w-0">
          <Calendar className="h-3.5 w-3.5 text-accent shrink-0" />
          {next ? (
            <span className={`text-xs ${days !== null && days <= 0 ? "text-destructive font-semibold" : days !== null && days <= 3 ? "text-destructive" : "text-foreground"}`}>
              {days === 0 ? t("cases.today") : formatLocaleDate(next)}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">{t("cases.noDate")}</span>
          )}
          <PriorityChip priority={priority} />
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[11px] text-muted-foreground">{relativeTime(c.updated_at ?? c.created_at)}</span>
          {onMore && (
            <button
              onClick={(e) => { e.preventDefault(); onMore(c); }}
              className="p-1.5 rounded-md hover:bg-secondary"
              aria-label="more"
            >
              <MoreVertical className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </Link>
  );
}

export function CaseCardSkeleton() {
  return <div className="h-[110px] rounded-xl bg-muted/40 animate-pulse" />;
}

export { Mic };