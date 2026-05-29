import { useTranslation } from "react-i18next";
import type { InvoiceStatus } from "@/hooks/useBilling";

const STYLES: Record<InvoiceStatus, string> = {
  draft:     "bg-muted text-muted-foreground",
  unpaid:    "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  partial:   "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  paid:      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  overdue:   "bg-red-500/15 text-red-600 dark:text-red-400",
  cancelled: "bg-muted text-muted-foreground line-through",
};

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  const { t } = useTranslation();
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold ${STYLES[status]}`}>
      {t(`billing.status.${status}`)}
    </span>
  );
}