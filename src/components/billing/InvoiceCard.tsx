import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Calendar, User, Clock } from "lucide-react";
import type { InvoiceRow } from "@/hooks/useBilling";
import { InvoiceStatusBadge } from "./InvoiceStatusBadge";
import { formatLocaleCurrency, formatLocaleDate, daysUntil } from "@/utils/formatLocale";

// B4: status-driven left bar (color-blind friendly width)
const STATUS_BAR: Record<string, string> = {
  draft: "bg-muted-foreground/40",
  unpaid: "bg-amber-500",
  partial: "bg-blue-500",
  paid: "bg-emerald-500",
  overdue: "bg-red-500",
  cancelled: "bg-muted-foreground/40",
};

export function InvoiceCard({ invoice }: { invoice: InvoiceRow }) {
  const { t } = useTranslation();
  const balance = Number(invoice.amount) - Number(invoice.paid_amount ?? 0);
  const daysLeft = invoice.due_date ? daysUntil(invoice.due_date) : null;
  const overdueDays = daysLeft != null ? -daysLeft : 0;
  const isOverdue = invoice.status === "overdue" || (invoice.status !== "paid" && overdueDays > 0);
  const isUpcoming = !isOverdue && invoice.status !== "paid" && invoice.status !== "draft" && daysLeft != null && daysLeft <= 7;

  return (
    <Link
      to="/billing/$invoiceId"
      params={{ invoiceId: invoice.id }}
      className="relative block rounded-xl bg-card border border-border shadow-[var(--shadow-card)] pl-5 pr-4 py-4 min-h-[88px] active:scale-[0.98] hover:shadow-md transition overflow-hidden"
    >
      <span className={`absolute left-0 top-0 bottom-0 w-1.5 ${STATUS_BAR[invoice.status] ?? STATUS_BAR.draft}`} aria-hidden />
      {isOverdue && (
        <span className="absolute top-0 right-0 w-0 h-0 border-t-[22px] border-l-[22px] border-t-red-500 border-l-transparent" aria-hidden />
      )}
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold truncate text-foreground">
            {invoice.invoice_number ?? "—"}
          </p>
          <p className="text-xs text-muted-foreground truncate flex items-center gap-1 mt-0.5">
            <User className="h-3 w-3" /> {invoice.client?.full_name ?? "—"}
          </p>
        </div>
        <InvoiceStatusBadge status={invoice.status} />
      </div>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xl font-bold text-foreground tabular-nums">
            {formatLocaleCurrency(Number(invoice.amount))}
          </p>
          {balance > 0 && invoice.status !== "draft" && (
            <p className="text-[11px] text-muted-foreground tabular-nums">
              {t("billing.invoice.balance")}: {formatLocaleCurrency(balance)}
            </p>
          )}
        </div>
        <div className="text-right text-[11px] space-y-1">
          {invoice.due_date && (
            <p className="flex items-center gap-1 justify-end text-muted-foreground">
              <Calendar className="h-3 w-3" /> {formatLocaleDate(invoice.due_date)}
            </p>
          )}
          {isOverdue && overdueDays > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/15 text-red-600 dark:text-red-400 font-semibold">
              <Clock className="h-3 w-3" />
              {t("billing.due.overdueBy", { count: overdueDays })}
            </span>
          )}
          {isUpcoming && daysLeft != null && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold">
              <Clock className="h-3 w-3" />
              {daysLeft === 0
                ? t("billing.due.endsToday")
                : t("cases.hearing.daysLeft", { count: daysLeft, defaultValue: "{{count}}d left" })}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}