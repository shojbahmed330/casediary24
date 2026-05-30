import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PortalLayout } from "@/portal/components/PortalLayout";
import { usePortalInvoices } from "@/portal/hooks/usePortal";
import { usePortalAuth } from "@/portal/PortalAuthContext";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { formatLocaleCurrency, formatLocaleNumber } from "@/utils/formatLocale";
import { useTranslation as _ut } from "react-i18next";

export const Route = createFileRoute("/portal/_app/invoices")({
  component: PortalInvoices,
});

function statusBadge(status: string) {
  switch (status) {
    case "paid": return { text: "✅", cls: "bg-emerald-100 text-emerald-700" };
    case "overdue": return { text: "⚠️", cls: "bg-red-100 text-red-700" };
    case "partial": return { text: "🔵", cls: "bg-blue-100 text-blue-700" };
    default: return { text: "⏳", cls: "bg-amber-100 text-amber-700" };
  }
}

function PortalInvoices() {
  const { t } = useTranslation();
  const { client } = usePortalAuth();
  const { data, isLoading } = usePortalInvoices();

  const copy = (txt: string) => {
    navigator.clipboard.writeText(txt);
    toast.success(t("portal.invoices.copied"));
  };

  return (
    <PortalLayout title={t("portal.invoices.title")}>
      <div className="space-y-4 p-4">
        {(data?.totalOutstanding ?? 0) > 0 && (
          <div className="rounded-2xl bg-red-50 p-4 text-red-700">
            <div className="text-sm">{t("portal.invoices.totalDue")}</div>
            <div className="text-2xl font-bold">{formatLocaleCurrency(data!.totalOutstanding)}</div>
          </div>
        )}
        {isLoading && <div className="text-sm text-slate-500">{t("common.loading")}</div>}
        {data?.invoices.map((inv: any) => {
          const sb = statusBadge(inv.status);
          return (
            <div key={inv.id} className="rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="text-sm font-medium">#{inv.invoice_number ?? inv.id.slice(0, 8)}</div>
                <span className={`rounded-full px-2 py-0.5 text-xs ${sb.cls}`}>{sb.text} {t(`portal.invoices.status.${inv.status}`)}</span>
              </div>
              <div className="mt-2 text-2xl font-bold">{formatLocaleCurrency(Number(inv.amount ?? 0))}</div>
              {inv.status !== "paid" && (
                <>
                  <div className="mt-1 text-sm text-red-600">{t("portal.invoices.balance", { amount: formatLocaleNumber(Number(inv.balance_due ?? inv.amount ?? 0)) })}</div>
                  <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm">
                    <div className="mb-2 font-semibold">{t("portal.invoices.payNow")}</div>
                    {inv.bkash_number && (
                      <button onClick={() => copy(inv.bkash_number)} className="block w-full text-left">
                        📱 bKash: {inv.bkash_number}
                      </button>
                    )}
                  </div>
                  {client?.assignedLawyerId && (
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(
                        t("portal.invoices.waMessage", {
                          number: inv.invoice_number ?? "",
                          amount: formatLocaleNumber(Number(inv.amount ?? 0)),
                          client: client.clientName,
                        }),
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 block"
                    >
                      <Button className="h-12 w-full bg-emerald-500 text-white">
                        💬 {t("portal.invoices.notifyLawyer")}
                      </Button>
                    </a>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </PortalLayout>
  );
}