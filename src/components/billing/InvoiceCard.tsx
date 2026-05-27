import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Calendar, User } from "lucide-react";
import type { InvoiceRow } from "@/hooks/useBilling";
import { InvoiceStatusBadge } from "./InvoiceStatusBadge";
import { formatLocaleCurrency, formatLocaleDate, daysUntil } from "@/utils/formatLocale";

export function InvoiceCard({ invoice }: { invoice: InvoiceRow }) {
  const { t } = useTranslation();
  const balance = Number(invoice.amount) - Number(invoice.paid_amount ?? 0);
  const overdueDays = invoice.due_date ? -daysUntil(invoice.due_date) : 0;
  const isOverdue = invoice.status === "overdue" || (invoice.status !== "paid" && overdueDays > 0);

  return (
    <Link
      to="/billing/$invoiceId"
      params={{ invoiceId: invoice.id }}
      className="block rounded-xl bg-card shadow-[var(--shadow-card)] p-4 active:scale-[0.98] transition-transform"
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold truncate">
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
          <p className="text-lg font-bold text-foreground">
            {formatLocaleCurrency(Number(invoice.amount))}
          </p>
          {balance > 0 && invoice.status !== "draft" && (
            <p className="text-[11px] text-muted-foreground">
              {t("billing.invoice.balance")}: {formatLocaleCurrency(balance)}
            </p>
          )}
        </div>
        <div className={`text-right text-[11px] ${isOverdue ? "text-destructive font-medium" : "text-muted-foreground"}`}>
          {invoice.due_date && (
            <p className="flex items-center gap-1 justify-end">
              <Calendar className="h-3 w-3" /> {formatLocaleDate(invoice.due_date)}
            </p>
          )}
          {isOverdue && overdueDays > 0 && (
            <p className="mt-0.5">{t("billing.due.overdueBy", { count: overdueDays })}</p>
          )}
        </div>
      </div>
    </Link>
  );
}