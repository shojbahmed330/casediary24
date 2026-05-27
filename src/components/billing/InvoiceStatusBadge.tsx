import { useTranslation } from "react-i18next";
import type { InvoiceStatus } from "@/hooks/useBilling";

const STYLES: Record<InvoiceStatus, string> = {
  draft: "bg-muted text-text-secondary",
  unpaid: "bg-warning/15 text-warning",
  partial: "bg-blue-100 text-blue-700",
  paid: "bg-success/15 text-success",
  overdue: "bg-destructive/15 text-destructive",
  cancelled: "bg-muted text-muted-foreground line-through",
};

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  const { t } = useTranslation();
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STYLES[status]}`}>
      {t(`billing.status.${status}`)}
    </span>
  );
}